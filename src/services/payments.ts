/** Tiền vào (ngân hàng báo, điều phối gắn tay), tiền hoàn khách, tiền trả HTX. */
import type { Database, Reader, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { findOrder, payoutOf } from "@/domain/bank";
import { tien, vnDate } from "@/domain/dates";
import { guessOrder, sameMemo } from "@/domain/tu-chay";
import { orderDue } from "./market";
import { audit, fail, must, newId, notify, requireRole, SYSTEM } from "./core";
import { receiveMoney } from "./rounds";
import { getSettings } from "./settings";

export interface BankEvent { ref: string; amount: number; memo: string; /** Mã tham chiếu của ngân hàng, để nhận ra cùng một khoản tới hai đường. */ code?: string | null }
/** Đọc gói tin SePay gửi. Tiền ra hoặc gói lạ thì trả null. */
export function readSepay(body: unknown): BankEvent | null {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== "object" || (typeof b.id !== "number" && typeof b.id !== "string") || b.id === "") return fail("Gói tin thiếu mã giao dịch.");
  if (b.transferType !== "in") return null;
  // SePay bấm "Gửi thử" thì mã là 0: chỉ để xem nối được chưa.
  if (Number(b.id) === 0) return null;
  const amount = Number(b.transferAmount);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1e9) return fail("Số tiền trong gói tin không đúng.");
  return { ref: `sepay:${String(b.id).slice(0, 80)}`, amount, memo: String(b.content ?? b.description ?? "").slice(0, 300), code: typeof b.referenceCode === "string" && b.referenceCode ? b.referenceCode.slice(0, 80) : null };
}
/** Ngân hàng báo tiền vào. Cùng một mã giao dịch gửi nhiều lần chỉ tính một lần. */
export async function receiveBank(db: Database, e: BankEvent): Promise<"duplicate" | "matched" | "unmatched" | "ignored"> {
  const now = await db.now(), t = now.toISOString();
  return db.write(async (w) => {
    if ((await w.list("payments", { bank_ref: e.ref })).length) return "duplicate" as const;
    // Webhook và máy tự hỏi dùng hai loại mã khác nhau; cùng mã tham chiếu, cùng số tiền, khác đường tới thì là một khoản.
    const duong = (x: string | null) => (x ?? "").split(":")[0]; if (e.code && (await w.list("payments", { bank_code: e.code })).some((p) => p.amount === e.amount && duong(p.bank_ref) !== duong(e.ref))) return "duplicate" as const;
    const all = await w.list("preorders"), id = newId("TT"); let order = findOrder(e.memo, all), guessed = false, gan = false;
    if (!order) { const wait = all.filter((o) => o.status === "placed"), homes = new Map((await w.list("households", { id: wait.map((o) => o.household_id) })).map((h) => [h.id, h.phone])), due = []; for (const o of wait) due.push({ id: o.id, phone: homes.get(o.household_id) ?? null, due: orderDue(o, await w.list("preorder_items", { preorder_id: o.id })) - o.paid_amount }); gan = due.some((x) => x.due === e.amount); const g = guessOrder(e.memo, e.amount, due); if (g) { order = all.find((o) => o.id === g)!; guessed = true; } }
    // Tài khoản cá nhân: tiền không dính tới đơn nào thì không ghi, để chuyện riêng không lọt vào sổ chợ.
    if (!order && !gan && (await getSettings(w)).bankPrivate) return "ignored" as const;
    await w.insert("payments", { id, preorder_id: order?.id ?? null, amount: e.amount, method: "bank", bank_ref: e.ref, bank_code: e.code ?? null, memo: e.memo, status: order ? "matched" : "unmatched", note: guessed ? "Nhận ra qua số điện thoại và số tiền" : null, created_by: SYSTEM.id, created_at: t });
    if (!order) {
      await notify(w, now, { for_role: "coordinator", kind: "unmatched", ref: id, title: `${tien(e.amount)} chưa rõ của đơn nào`, body: `Nội dung: ${e.memo || "(trống)"}. Khách tự nhận được trong đơn; không ai nhận thì gắn tay.`, link: "/dieu-phoi/tien" });
      return "unmatched" as const;
    }
    await receiveMoney(w, now, SYSTEM, order, e.amount, guessed ? "Ngân hàng báo tiền vào, nhận ra qua số điện thoại" : "Ngân hàng báo tiền vào");
    return "matched" as const;
  });
}
/** Khách chuyển mà quên ghi mã đơn: dán nội dung chuyển khoản là tự nhận được, không phải chờ chợ. Phải đúng số tiền còn thiếu và trùng nội dung. */
export async function claimPayment(db: Database, user: User, orderId: string, memo: string): Promise<boolean> {
  requireRole(user, "household"); const now = await db.now(), from = new Date(now.getTime() - 3 * 86400000).toISOString();
  return db.write(async (w) => {
    const o = await must(w.get("preorders", orderId), "đơn"); if (o.household_id !== user.household_id) fail("Đây không phải đơn của bạn."); if (o.status !== "placed") return true;
    const due = orderDue(o, await w.list("preorder_items", { preorder_id: o.id })) - o.paid_amount, hit = (await w.list("payments", { status: "unmatched" })).filter((p) => p.created_at >= from && p.amount === due && sameMemo(p.memo, memo));
    if (hit.length !== 1) return false;
    await w.update("payments", hit[0].id, { preorder_id: o.id, status: "matched", note: "Khách tự nhận bằng nội dung chuyển khoản" });
    await receiveMoney(w, now, user, o, due, "Khách nhận đúng khoản mình đã chuyển"); return true;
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
    const sent = (await w.list("transfers", { ref: `${i.roundId}:${i.coopId}` }))[0]; if (sent?.status === "sending") fail("Khoản này đang do payOS chuyển. Hãy chờ kết quả."); if (sent) await w.update("transfers", sent.id, { status: "done", done_at: now.toISOString(), error: null });
    await w.insert("payouts", { id: newId("TR"), round_id: i.roundId, cooperative_id: i.coopId, amount: x.net, fee: x.fee, note: i.note.trim().slice(0, 200) || null, created_by: user.id, created_at: now.toISOString() });
    await audit(w, now, user, { entity: "payout", entity_id: i.roundId, cooperative_id: i.coopId, action: `Trả HTX ${tien(x.net)}`, reason: `${x.round.name}, ngày ${vnDate(now)}` });
    await notify(w, now, { cooperative_id: i.coopId, kind: "payout", ref: i.roundId, title: `Chợ đã trả ${tien(x.net)}`, body: `Tiền rau ${x.round.name}.`, link: "/htx/tien" });
  });
}
