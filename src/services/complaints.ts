/** Khiếu nại kiểu sàn: nhỏ và có ảnh thì hoàn ngay; còn lại HTX trả lời trong hạn, im lặng là hoàn; khách không chịu thì chợ xem. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Writer } from "@/data/db";
import type { Complaint, User } from "@/data/types";
import { grams, tien } from "@/domain/dates";
import { askedOf, claimVerdict, SHARES } from "@/domain/tu-chay";
import { audit, fail, must, newId, notify, requireRole, SYSTEM, type Actor } from "./core";
import { addRefund } from "./issues";
import { orderTotal } from "./market";
import { savePhoto } from "./photos";
import { getSettings } from "./settings";

export const COMPLAINT_LABEL: Record<Complaint["kind"], string> = { damaged: "Rau dập, héo", missing: "Thiếu kg", wrong: "Giao nhầm", late: "Giao trễ", other: "Chuyện khác" };
/** HTX góp nhiều kg nhất cho món bị báo là HTX trả lời. */
async function coopOf(w: Writer, orderId: string, itemId: string | null) {
  const kg = new Map<string, number>(); for (const a of await w.list("allocations", { preorder_id: orderId, status: "active" })) if (!itemId || a.preorder_item_id === itemId) kg.set(a.cooperative_id, (kg.get(a.cooperative_id) ?? 0) + grams(a.actual_kg ?? a.kg));
  return [...kg].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
}
const roomOf = async (w: Writer, orderId: string, shipFee: number, kind: Complaint["kind"]) => { const done = (await w.list("complaints", { preorder_id: orderId })); return kind === "late" ? Math.max(0, shipFee - done.filter((x) => x.kind === "late").reduce((s, x) => s + x.refund, 0)) : Math.max(0, orderTotal(await w.list("preorder_items", { preorder_id: orderId })) - done.filter((x) => x.kind !== "late").reduce((s, x) => s + x.refund, 0)); };
async function close(w: Writer, now: Date, actor: Actor, c: Complaint, refund: number, answer: string, by: string) {
  const o = (await w.get("preorders", c.preorder_id))!, room = await roomOf(w, o.id, o.ship_fee, c.kind);
  if (refund > room) fail(`Đơn này chỉ hoàn thêm được tối đa ${tien(room)}.`);
  const bearer = (await getSettings(w)).claim.bearer, charged_to = refund > 0 && bearer === "coop" && c.cooperative_id && ["damaged", "missing", "wrong"].includes(c.kind) ? c.cooperative_id : null;
  await w.update("complaints", c.id, { status: "closed", answer, refund, charged_to, decided_by: by, closed_at: now.toISOString() });
  await addRefund(w, o.id, refund);
  await audit(w, now, actor, { entity: "complaint", entity_id: c.id, cooperative_id: c.cooperative_id, action: "Trả lời góp ý", reason: `${refund ? `Hoàn ${tien(refund)} cho đơn ${o.id}${charged_to ? ", trừ vào tiền HTX" : ""}` : `Đơn ${o.id}, không hoàn tiền`}. ${by}` });
  await notify(w, now, { household_id: c.household_id, kind: "complaint_answer", ref: `${c.id}:${c.appealed ? 2 : 1}`, title: refund ? `Bạn được hoàn ${tien(refund)}` : "Có trả lời cho góp ý của bạn", body: refund ? "Tiền về tài khoản bạn đã khai, hoặc trừ vào lần đặt sau." : answer.slice(0, 120), link: `/cho/don/${o.id}` });
}
export async function openComplaint(db: Database, user: User, i: { orderId: string; kind: string; message: string; photo: string; itemId?: string; share?: number }) {
  requireRole(user, "household");
  const now = await db.now(), message = i.message.trim().slice(0, 1000);
  if (!Object.hasOwn(COMPLAINT_LABEL, i.kind)) fail("Hãy chọn loại vấn đề.");
  if (!message) fail("Hãy kể ngắn gọn chuyện gì xảy ra.");
  return db.write(async (w) => {
    const o = await must(w.get("preorders", i.orderId), "đơn"), s = await getSettings(w);
    if (o.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    if (o.status !== "delivered" && o.status !== "delivering") fail("Nhận rau rồi mới báo được.");
    if (o.delivered_at && now.getTime() - Date.parse(o.delivered_at) > GIA_DINH.complaintDays * 86400000) fail(`Chỉ báo được trong ${GIA_DINH.complaintDays} ngày sau khi nhận rau.`);
    if ((await w.list("complaints", { preorder_id: o.id, status: "open" })).length) fail("Đơn này đang có một góp ý chờ trả lời.");
    const id = newId("GY"), kind = i.kind as Complaint["kind"], items = await w.list("preorder_items", { preorder_id: o.id }), item = i.itemId ? items.find((x) => x.id === i.itemId) ?? fail("Món này không có trong đơn.") : null;
    if (i.share !== undefined && !(SHARES as readonly number[]).includes(i.share)) fail("Hãy chọn phần rau có vấn đề.");
    const asked = Math.min(await roomOf(w, o.id, o.ship_fee, kind), askedOf(kind, orderTotal(item ? [item] : items), i.share ?? 0, o.ship_fee)), coop = kind === "late" ? null : await coopOf(w, o.id, item?.id ?? null);
    const since = new Date(now.getTime() - 90 * 86400000).toISOString(), past = (await w.list("complaints", { household_id: o.household_id })).filter((c) => c.decided_by === "may" && c.refund > 0 && c.created_at > since).length, v = claimVerdict({ kind, asked, hasPhoto: !!i.photo, past }, s.claim), stage = coop && !v.now ? "coop" as const : "market" as const;
    const c: Complaint = { id, preorder_id: o.id, household_id: o.household_id, kind, message, photo_id: i.photo ? await savePhoto(w, now, user, "complaint", id, i.photo) : null, status: "open", answer: null, refund: 0, created_at: now.toISOString(), closed_at: null, item_id: item?.id ?? null, asked, stage, cooperative_id: coop, reply_by: stage === "coop" ? new Date(now.getTime() + s.claim.replyHours * 3600000).toISOString() : null, charged_to: null, decided_by: null, appealed: false };
    await w.insert("complaints", c);
    await audit(w, now, user, { entity: "complaint", entity_id: id, cooperative_id: coop, action: "Khách báo vấn đề", reason: `${COMPLAINT_LABEL[kind]}, đơn ${o.id}${asked ? `, xin hoàn ${tien(asked)}` : ""}` });
    if (v.now) await close(w, now, SYSTEM, c, asked, "Xin lỗi vì chuyện này. Chợ hoàn lại ngay phần rau có vấn đề.", "may");
    else if (stage === "coop") await notify(w, now, { cooperative_id: coop!, kind: "complaint", ref: id, title: `Khách báo: ${COMPLAINT_LABEL[kind].toLowerCase()}`, body: `Đơn ${o.id}${asked ? `, xin hoàn ${tien(asked)}` : ""}. Trả lời trong ${s.claim.replyHours} giờ, quá hạn máy tự hoàn.`, link: "/htx/gop-y" });
    if (!v.now && stage === "market") await notify(w, now, { for_role: "coordinator", kind: "complaint", ref: id, title: `Đơn ${o.id}: ${COMPLAINT_LABEL[kind].toLowerCase()}`, body: "Khách đang chờ trả lời.", link: "/dieu-phoi/gop-y" });
    return id;
  });
}
/** HTX đồng ý hoàn, hoặc không đồng ý và nói rõ vì sao. */
export async function coopAnswer(db: Database, user: User, i: { id: string; agree: boolean; answer: string }) {
  requireRole(user, "manager"); const now = await db.now(), answer = i.answer.trim().slice(0, 1000);
  if (!i.agree && !answer) fail("Hãy ghi lý do để khách hiểu.");
  return db.write(async (w) => { const c = await must(w.get("complaints", i.id), "góp ý"); if (c.cooperative_id !== user.cooperative_id) fail("Bạn không có quyền với dữ liệu này."); if (c.status !== "open" || c.stage !== "coop") fail("Góp ý này đã trả lời rồi."); await close(w, now, user, c, i.agree ? c.asked : 0, answer || "HTX xin lỗi bạn và đồng ý hoàn tiền.", "htx"); });
}
/** Khách không đồng ý với câu trả lời của HTX: chuyển chợ xem, một lần duy nhất. */
export async function appeal(db: Database, user: User, id: string) {
  requireRole(user, "household"); const now = await db.now();
  return db.write(async (w) => {
    const c = await must(w.get("complaints", id), "góp ý"); if (c.household_id !== user.household_id) fail("Đây không phải góp ý của bạn.");
    if (c.status !== "closed" || c.decided_by !== "htx" || c.refund > 0 || c.appealed) fail("Góp ý này không chuyển cho chợ được nữa.");
    if (now.getTime() - Date.parse(c.closed_at!) > GIA_DINH.appealDays * 86400000) fail(`Chỉ nhờ chợ xem lại trong ${GIA_DINH.appealDays} ngày sau khi HTX trả lời.`);
    await w.update("complaints", id, { status: "open", stage: "market", appealed: true, closed_at: null, reply_by: null });
    await audit(w, now, user, { entity: "complaint", entity_id: id, cooperative_id: c.cooperative_id, action: "Khách nhờ chợ xem lại", reason: `Đơn ${c.preorder_id}` });
    await notify(w, now, { for_role: "coordinator", kind: "complaint", ref: `${id}:2`, title: `Đơn ${c.preorder_id}: khách nhờ chợ xem lại`, body: "HTX không đồng ý hoàn, khách chưa chịu.", link: "/dieu-phoi/gop-y" });
  });
}
/** Mỗi phút: HTX im lặng quá hạn thì hoàn theo lời khách. */
export async function claimJob(db: Database): Promise<number> {
  const now = await db.now(), late = (await db.system((r) => r.list("complaints", { status: "open", stage: "coop" }))).filter((c) => c.reply_by && c.reply_by <= now.toISOString());
  for (const c of late) await db.write(async (w) => { const x = (await w.get("complaints", c.id))!; if (x.status === "open" && x.stage === "coop") await close(w, now, SYSTEM, x, x.asked, "HTX không trả lời kịp nên máy hoàn theo yêu cầu của bạn.", "qua-han"); });
  return late.length;
}
export async function answerComplaint(db: Database, user: User, i: { id: string; answer: string; refund: number }) {
  requireRole(user, "coordinator");
  const now = await db.now(), answer = i.answer.trim().slice(0, 1000) || fail("Hãy viết câu trả lời cho khách.");
  if (!Number.isInteger(i.refund) || i.refund < 0) fail("Số tiền hoàn chưa đúng.");
  return db.write(async (w) => { const c = await must(w.get("complaints", i.id), "góp ý"); if (c.status !== "open") fail("Góp ý này đã trả lời rồi."); await close(w, now, user, c, i.refund, answer, "cho"); });
}
