/** Tiền vào (ngân hàng báo, điều phối gắn tay), tiền hoàn khách, tiền trả HTX. */
import type { Database, Reader, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { findOrder, payoutOf } from "@/domain/bank";
import { tien, vnDate } from "@/domain/dates";
import { audit, fail, must, newId, notify, requireRole, SYSTEM } from "./core";
import { receiveMoney } from "./rounds";
import { getSettings } from "./settings";

export interface BankEvent { ref: string; amount: number; memo: string }
/** Đọc gói tin SePay gửi. Tiền ra hoặc gói lạ thì trả null. */
export function readSepay(body: unknown): BankEvent | null {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== "object" || (typeof b.id !== "number" && typeof b.id !== "string") || b.id === "") return fail("Gói tin thiếu mã giao dịch.");
  if (b.transferType !== "in") return null;
  const amount = Number(b.transferAmount);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1e9) return fail("Số tiền trong gói tin không đúng.");
  return { ref: `sepay:${String(b.id).slice(0, 80)}`, amount, memo: String(b.content ?? b.description ?? "").slice(0, 300) };
}
/** Ngân hàng báo tiền vào. Cùng một mã giao dịch gửi nhiều lần chỉ tính một lần. */
export async function receiveBank(db: Database, e: BankEvent): Promise<"duplicate" | "matched" | "unmatched"> {
  const now = await db.now(), t = now.toISOString();
  return db.write(async (w) => {
    if ((await w.list("payments", { bank_ref: e.ref })).length) return "duplicate" as const;
    const order = findOrder(e.memo, await w.list("preorders")), id = newId("TT");
    await w.insert("payments", { id, preorder_id: order?.id ?? null, amount: e.amount, method: "bank", bank_ref: e.ref, memo: e.memo, status: order ? "matched" : "unmatched", note: null, created_by: SYSTEM.id, created_at: t });
    if (!order) {
      await notify(w, now, { for_role: "coordinator", kind: "unmatched", ref: id, title: `${tien(e.amount)} chưa rõ của đơn nào`, body: `Nội dung: ${e.memo || "(trống)"}. Mở mục Tiền để gắn vào đúng đơn.`, link: "/dieu-phoi/tien" });
      return "unmatched" as const;
    }
    await receiveMoney(w, now, SYSTEM, order, e.amount, "Ngân hàng báo tiền vào");
    return "matched" as const;
  });
}
export async function assignPayment(db: Database, user: User, paymentId: string, orderId: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const p = await must(w.get("payments", paymentId), "khoản tiền"), o = await must(w.get("preorders", orderId.trim().toUpperCase()), "đơn này");
    if (p.status !== "unmatched") fail("Khoản này đã xử lý rồi.");
    await w.update("payments", p.id, { preorder_id: o.id, status: "matched", note: `${user.name} gắn tay` });
    await receiveMoney(w, now, user, o, p.amount, "Điều phối gắn khoản chuyển vào đơn");
  });
}
export async function ignorePayment(db: Database, user: User, paymentId: string, reason: string) {
  requireRole(user, "coordinator");
  const now = await db.now(), why = reason.trim().slice(0, 200) || fail("Hãy ghi lý do, ví dụ: đã chuyển trả người gửi.");
  return db.write(async (w) => {
    const p = await must(w.get("payments", paymentId), "khoản tiền");
    if (p.status !== "unmatched") fail("Khoản này đã xử lý rồi.");
    await w.update("payments", p.id, { status: "ignored", note: why });
    await audit(w, now, user, { entity: "payment", entity_id: p.id, action: `Gác khoản ${tien(p.amount)}`, reason: why });
  });
}

/** Số phải trả từng HTX ở các đợt đã giao xong. `coop` để lọc cho đúng một HTX. */
export async function payoutTable(r: Reader, coop?: string) {
  const fee = (await getSettings(r)).feePercent, out = [];
  const coops = (await r.list("cooperatives")).filter((c) => !coop || c.id === coop), paid = await r.list("payouts");
  for (const round of (await r.list("sale_rounds", { status: "done" })).reverse()) {
    const orders = new Set((await r.list("preorders", { round_id: round.id, status: "delivered" })).map((o) => o.id)), items = new Map((await r.list("preorder_items", { preorder_id: [...orders] })).map((i) => [i.id, i]));
    const allocs = (await r.list("allocations", { round_id: round.id, status: "active" })).filter((a) => orders.has(a.preorder_id));
    for (const c of coops) {
      const lines = allocs.filter((a) => a.cooperative_id === c.id).map((a) => ({ kg: a.actual_kg ?? a.kg, price: items.get(a.preorder_item_id)!.price_per_kg })), done = paid.find((p) => p.round_id === round.id && p.cooperative_id === c.id) ?? null;
      if (lines.length) out.push({ round: { id: round.id, name: round.name, deliver_on: round.deliver_on }, coop: { id: c.id, name: c.name }, ...payoutOf(lines, fee), paid: done });
    }
  }
  return out;
}
export async function recordPayout(db: Database, user: User, i: { roundId: string; coopId: string; note: string }) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w: Writer) => {
    const x = (await payoutTable(w, i.coopId)).find((p) => p.round.id === i.roundId) ?? fail("Chưa có gì phải trả cho đợt này.");
    if (x.paid) fail("Đã ghi trả tiền đợt này rồi.");
    await w.insert("payouts", { id: newId("TR"), round_id: i.roundId, cooperative_id: i.coopId, amount: x.net, fee: x.fee, note: i.note.trim().slice(0, 200) || null, created_by: user.id, created_at: now.toISOString() });
    await audit(w, now, user, { entity: "payout", entity_id: i.roundId, cooperative_id: i.coopId, action: `Trả HTX ${tien(x.net)}`, reason: `${x.round.name}, ngày ${vnDate(now)}` });
    await notify(w, now, { cooperative_id: i.coopId, kind: "payout", ref: i.roundId, title: `Chợ đã trả ${tien(x.net)}`, body: `Tiền rau ${x.round.name}.`, link: "/htx/tien" });
  });
}
export async function saveRefundAccount(db: Database, user: User, text: string) {
  requireRole(user, "household");
  const clean = text.trim().slice(0, 160);
  if (clean.length < 10) fail("Hãy ghi đủ: ngân hàng, số tài khoản, tên chủ tài khoản.");
  return db.write((w) => w.update("households", user.household_id!, { refund_account: clean }));
}
