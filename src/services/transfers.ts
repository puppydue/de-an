/** Tiền đi: trả HTX khi hết hạn khiếu nại, hoàn khách. Máy lập lệnh và gửi qua payOS; chưa nối payOS thì người tải bảng chuyển theo lô. Mỗi việc một lệnh, không thể chuyển hai lần. */
import type { Database, Reader, Writer } from "@/data/db";
import type { BankTo, Transfer, User } from "@/data/types";
import { BANKS, memoOf } from "@/domain/bank";
import { tien, vnDate } from "@/domain/dates";
import { freeAt, pickOut } from "@/domain/tu-chay";
import { audit, fail, must, newId, notify, requireRole, SYSTEM, type Actor } from "./core";
import { payoutTable } from "./payments";
import { getPayos, payosBalance, PayosError, seePayout, sendPayout } from "./payos";
import { getSecrets, getSettings, saveSecrets } from "./settings";

export function readBank(i: { bin: string; account: string; name: string }): BankTo {
  const account = i.account.replace(/\s/g, ""), name = i.name.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "D").trim().toUpperCase().slice(0, 60);
  if (!BANKS.some(([b]) => b === i.bin)) fail("Hãy chọn ngân hàng.");
  if (!/^[A-Za-z0-9]{4,19}$/.test(account)) fail("Số tài khoản chưa đúng.");
  if (!name) fail("Hãy ghi tên chủ tài khoản.");
  return { bin: i.bin, account, name };
}
export async function saveCoopBank(db: Database, user: User, i: { bin: string; account: string; name: string }) {
  requireRole(user, "manager"); const now = await db.now(), b = readBank(i), id = user.cooperative_id!;
  await db.write(async (w) => {
    const old = await w.get("coop_banks", id); if (old && old.bin === b.bin && old.account === b.account && old.name === b.name) return;
    if (old) await w.update("coop_banks", id, { ...b, changed_at: now.toISOString() }); else await w.insert("coop_banks", { id, ...b, changed_at: new Date(0).toISOString() });
    await audit(w, now, user, { entity: "cooperative", entity_id: id, cooperative_id: id, action: old ? "Đổi tài khoản nhận tiền" : "Khai tài khoản nhận tiền", reason: `Số cuối ${b.account.slice(-4)}` });
    if (old) await notify(w, now, { cooperative_id: id, kind: "bank_changed", ref: now.toISOString(), title: "Tài khoản nhận tiền vừa được đổi", body: `Số mới kết thúc bằng ${b.account.slice(-4)}. Không phải bạn đổi thì gọi chợ ngay; tiền chờ 24 giờ mới chuyển vào số mới.`, link: "/htx/tien" });
  });
}
export async function saveRefundBank(db: Database, user: User, i: { bin: string; account: string; name: string }) {
  requireRole(user, "household"); const b = readBank(i);
  await db.write((w) => w.update("households", user.household_id!, { refund_bank: b, refund_account: `${BANKS.find(([x]) => x === b.bin)![1]}, ${b.account}, ${b.name}` }));
}

const LIVE: Transfer["status"][] = ["waiting", "sending", "failed"];
export type Money = Awaited<ReturnType<typeof coopMoney>>[number];
/** Tiền của từng HTX theo đợt: bao nhiêu, trừ gì, đang ở bước nào. */
export async function coopMoney(r: Reader, now: Date, coop?: string) {
  const s = await getSettings(r), rows = await payoutTable(r, coop), list = await r.list("transfers", { kind: "coop" }), claims = await r.list("complaints"), out = [];
  for (const p of rows) {
    const orders = (await r.list("preorders", { round_id: p.round.id, status: "delivered" })), ids = new Set(orders.map((o) => o.id)), mine = claims.filter((c) => ids.has(c.preorder_id)), deducted = mine.filter((c) => c.charged_to === p.coop.id).reduce((t, c) => t + c.refund, 0);
    const open = mine.some((c) => c.status === "open" && (c.cooperative_id === p.coop.id || !c.cooperative_id)), due = freeAt(orders.flatMap((o) => o.delivered_at ?? []), s.pay.holdDays), transfer = list.find((t) => t.ref === `${p.round.id}:${p.coop.id}`) ?? null;
    const state = p.paid ? "paid" as const : transfer?.status === "sending" ? "sending" as const : transfer ? "ready" as const : open ? "claim" as const : due && due > now.toISOString() ? "hold" as const : "ready" as const;
    out.push({ ...p, deducted: p.paid ? transfer?.deducted ?? 0 : deducted, net: p.paid ? p.paid.amount : Math.max(0, p.net - deducted), due, state, transfer });
  }
  return out;
}
/** Lập lệnh cho khoản đã tới hạn. Chạy lại nhiều lần không sinh trùng. */
export async function makeTransfers(w: Writer, now: Date): Promise<number> {
  const t = now.toISOString(); let n = 0;
  for (const m of await coopMoney(w, now)) {
    if (m.state !== "ready" || m.transfer) continue;
    if (m.net <= 0) { await w.insert("payouts", { id: newId("TR"), round_id: m.round.id, cooperative_id: m.coop.id, amount: 0, fee: m.fee, note: "Trừ hết vào tiền hoàn khách", created_by: SYSTEM.id, created_at: t }); continue; }
    const b = await w.get("coop_banks", m.coop.id);
    await w.insert("transfers", { id: newId("CK"), kind: "coop", ref: `${m.round.id}:${m.coop.id}`, cooperative_id: m.coop.id, household_id: null, round_id: m.round.id, preorder_id: null, amount: m.net, fee: m.fee, deducted: m.deducted, to_bin: b?.bin ?? null, to_account: b?.account ?? null, to_name: b?.name ?? null, status: "waiting", attempts: 0, provider_id: null, error: null, created_at: t, sent_at: null, done_at: null }); n++;
    await audit(w, now, SYSTEM, { entity: "payout", entity_id: m.round.id, cooperative_id: m.coop.id, action: `Lập lệnh trả ${tien(m.net)}`, reason: `${m.round.name}: tiền rau ${tien(m.gross)}, phí sàn ${tien(m.fee)}, trừ hoàn khách ${tien(m.deducted)}` });
    if (!b) await notify(w, now, { cooperative_id: m.coop.id, kind: "need_bank", ref: m.round.id, title: `Có ${tien(m.net)} chờ chuyển cho HTX`, body: "Khai số tài khoản là tiền tự về.", link: "/htx/tien" });
  }
  const live = await w.list("transfers", { kind: "refund", status: LIVE });
  for (const o of (await w.list("preorders")).filter((x) => x.refund_due > 0 && !live.some((y) => y.preorder_id === x.id))) {
    const h = await w.get("households", o.household_id), b = h?.refund_bank;
    if (!b) { await notify(w, now, { household_id: o.household_id, kind: "need_refund_bank", ref: o.id, title: `Chợ cần trả bạn ${tien(o.refund_due)}`, body: "Khai số tài khoản để nhận, hoặc để trừ vào lần đặt sau.", link: `/cho/don/${o.id}` }); continue; }
    await w.insert("transfers", { id: newId("CK"), kind: "refund", ref: `${o.id}:${o.refunded + o.refund_due}`, cooperative_id: null, household_id: o.household_id, round_id: o.round_id, preorder_id: o.id, amount: o.refund_due, fee: 0, deducted: 0, to_bin: b.bin, to_account: b.account, to_name: b.name, status: "waiting", attempts: 0, provider_id: null, error: null, created_at: t, sent_at: null, done_at: null }); n++;
  }
  return n;
}
/** Tiền đã tới nơi: ghi sổ một lần duy nhất. */
export async function finishTransfer(w: Writer, now: Date, actor: Actor, id: string, how: string) {
  const x = await must(w.get("transfers", id), "lệnh chuyển tiền"); if (x.status === "done") return;
  await w.update("transfers", id, { status: "done", done_at: now.toISOString(), error: null });
  if (x.kind === "coop") {
    await w.insert("payouts", { id: newId("TR"), round_id: x.round_id!, cooperative_id: x.cooperative_id!, amount: x.amount, fee: x.fee, note: how, created_by: actor.id, created_at: now.toISOString() });
    await audit(w, now, actor, { entity: "payout", entity_id: x.round_id!, cooperative_id: x.cooperative_id, action: `Trả HTX ${tien(x.amount)}`, reason: how });
    await notify(w, now, { cooperative_id: x.cooperative_id!, kind: "payout", ref: x.round_id!, title: `Tiền về: ${tien(x.amount)}`, body: `Đã vào tài khoản${x.to_account ? ` số cuối ${x.to_account.slice(-4)}` : ""} của HTX.`, link: "/htx/tien" });
  } else {
    const o = (await w.get("preorders", x.preorder_id!))!, amount = Math.min(x.amount, o.refund_due);
    await w.update("preorders", o.id, { refund_due: o.refund_due - amount, refunded: o.refunded + amount });
    await audit(w, now, actor, { entity: "preorder", entity_id: o.id, action: "Đã hoàn tiền", reason: `Chuyển trả ${tien(amount)}. ${how}` });
    await notify(w, now, { household_id: o.household_id, kind: "refunded", ref: `${o.id}:${o.refunded + amount}`, link: `/cho/don/${o.id}`, title: `Đã hoàn ${tien(amount)}`, body: `Tiền hoàn của đơn ${o.id} đã vào tài khoản của bạn.` });
  }
}
const memo = (x: Transfer) => (x.kind === "coop" ? `RAUNI TRA ${memoOf(x.round_id!)}` : `RAUNI HOAN ${memoOf(x.preorder_id!)}`).slice(0, 25);
/** Mỗi phút: lập lệnh tới hạn, gửi lệnh được phép, hỏi lại lệnh đang đi. */
export async function moneyJob(db: Database): Promise<{ made: number; sent: number; done: number; failed: number }> {
  const now = await db.now(), out = { made: await db.write((w) => makeTransfers(w, now)), sent: 0, done: 0, failed: 0 }, s = await db.system(getSettings), k = await getPayos(db), demo = db.mode === "demo";
  if (!s.pay.auto || (!k && !demo)) return out;
  const end = (id: string, r: { id?: string; state: string; error: string | null }) => db.write(async (w) => {
    const x = (await w.get("transfers", id))!; if (x.status === "done") return;
    if (r.state === "done") { await finishTransfer(w, now, SYSTEM, id, demo ? "Chuyển tự động (giả lập, không có tiền thật)" : `payOS chuyển, mã ${r.id ?? x.provider_id}`); out.done++; return; }
    await w.update("transfers", id, { provider_id: r.id ?? x.provider_id, status: r.state === "failed" ? "failed" : "sending", error: r.error?.slice(0, 300) ?? null });
    if (r.state === "failed") { out.failed++; await notify(w, now, { for_role: "coordinator", kind: "transfer_failed", ref: `${id}:${x.attempts}`, title: `Chưa chuyển được ${tien(x.amount)}`, body: r.error?.slice(0, 160) ?? "", link: "/dieu-phoi/tien" }); if (x.cooperative_id) await notify(w, now, { cooperative_id: x.cooperative_id, kind: "transfer_failed", ref: `${id}:${x.attempts}`, title: "Ngân hàng chưa nhận khoản tiền rau", body: "Xem lại số tài khoản của HTX.", link: "/htx/tien" }); }
  });
  const ask = async (x: Transfer) => { try { await end(x.id, await sendPayout(k!, { ref: `${x.id}-${x.attempts}`, amount: x.amount, memo: memo(x), bin: x.to_bin!, account: x.to_account! })); } catch (e) { const u = !(e instanceof PayosError) || e.unsure; await end(x.id, { state: u ? "going" : "failed", error: (e as Error).message }); } };
  // Lệnh đang đi: có mã thì hỏi lại; chưa có mã là lần trước mất mạng, gửi lại đúng mã cũ.
  for (const x of (await db.system((r) => r.list("transfers", { status: "sending" }))).slice(0, 20)) if (demo) await end(x.id, { state: "done", error: null }); else if (!x.provider_id) await ask(x); else try { await end(x.id, await seePayout(k!, x.provider_id)); } catch { /* phút sau hỏi lại */ }
  // Người nhận khai hoặc đổi tài khoản sau khi lệnh đã lập thì lấy số mới nhất.
  const go = await db.write(async (w) => {
    const all = await w.list("transfers"), wait = all.filter((x) => x.status === "waiting"), today = vnDate(now), used = all.filter((x) => x.sent_at && vnDate(x.sent_at) === today && x.status !== "failed").reduce((t, x) => t + x.amount, 0), info = [];
    for (const x of wait) { const c = x.kind === "coop" ? await w.get("coop_banks", x.cooperative_id!) : null, b: BankTo | null = c ?? (x.household_id ? (await w.get("households", x.household_id))?.refund_bank ?? null : null); if (b && (b.account !== x.to_account || b.bin !== x.to_bin)) await w.update("transfers", x.id, { to_bin: b.bin, to_account: b.account, to_name: b.name }); info.push({ id: x.id, amount: x.amount, hasBank: !!b, bankChangedAt: c?.changed_at ?? null }); }
    const p = pickOut(info, used, now.toISOString(), s.pay);
    for (const [id, why] of Object.entries(p.wait)) await w.update("transfers", id, { error: why });
    for (const id of p.go.slice(0, 20)) await w.update("transfers", id, { status: "sending", attempts: wait.find((x) => x.id === id)!.attempts + 1, sent_at: now.toISOString(), error: null });
    return w.list("transfers", { id: p.go.slice(0, 20) });
  });
  for (const x of go) { out.sent++; if (demo) await end(x.id, { state: "done", error: null }); else await ask(x); }
  return out;
}
/** Người đã tự chuyển bằng ngân hàng: ghi lại. Lệnh đang ở chỗ payOS thì không cho, để không trả hai lần. */
export async function markSent(db: Database, user: User, ids: string[]) {
  requireRole(user, "coordinator"); const now = await db.now(); if (!ids.length) fail("Chưa chọn khoản nào.");
  return db.write(async (w) => { for (const id of ids) { const x = await must(w.get("transfers", id), "khoản này"); if (x.status === "sending") fail("Có khoản đang do payOS chuyển. Hãy chờ kết quả."); await finishTransfer(w, now, user, id, "Người của chợ chuyển qua ngân hàng"); } return ids.length; });
}
export async function retryTransfer(db: Database, user: User, id: string) {
  requireRole(user, "coordinator"); const now = await db.now();
  await db.write(async (w) => { const x = await must(w.get("transfers", id), "khoản này"); if (x.status !== "failed") fail("Khoản này không ở trạng thái lỗi."); await w.update("transfers", id, { status: "waiting", provider_id: null, sent_at: null, error: null }); await audit(w, now, user, { entity: "payout", entity_id: x.round_id ?? x.id, cooperative_id: x.cooperative_id, action: "Chuyển lại", reason: tien(x.amount) }); });
}
export async function savePayos(db: Database, user: User, i: { clientId: string; apiKey: string; checksum: string }) {
  requireRole(user, "coordinator"); const now = await db.now(), v = { clientId: i.clientId.trim(), apiKey: i.apiKey.trim(), checksum: i.checksum.trim() }, old = (await getSecrets(db)).payos, next = { clientId: v.clientId || old?.clientId || "", apiKey: v.apiKey || old?.apiKey || "", checksum: v.checksum || old?.checksum || "" };
  if (Object.values(next).some((x) => !/^[\w-]{16,200}$/.test(x))) fail("Hãy dán đủ ba khóa payOS đưa: Client ID, API Key, Checksum Key.");
  await saveSecrets(db, () => ({ payos: next })); await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "payos", action: "Lưu khóa payOS", reason: "Máy được phép chuyển tiền đi trong mức đã đặt" }));
}
export async function dropPayos(db: Database, user: User) { requireRole(user, "coordinator"); const now = await db.now(); await saveSecrets(db, () => ({ payos: null })); await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "payos", action: "Bỏ khóa payOS", reason: "Máy không chuyển tiền đi nữa" })); }
/** Chỉ hỏi số dư, không chuyển đồng nào. */
export async function testPayos(db: Database, user: User): Promise<string> { requireRole(user, "coordinator"); const k = (await getPayos(db)) ?? fail("Chưa điền khóa payOS."); try { const b = await payosBalance(k); return `Nối được. Tài khoản số cuối ${b.accountNumber.slice(-4)} còn ${tien(Number(b.balance))}.`; } catch (e) { return fail((e as Error).message); } }
