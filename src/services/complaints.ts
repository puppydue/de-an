/** Khách báo vấn đề sau khi nhận rau; điều phối trả lời và ghi tiền hoàn nếu có. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import type { Complaint, User } from "@/data/types";
import { tien } from "@/domain/dates";
import { audit, fail, must, newId, notify, requireRole } from "./core";
import { addRefund } from "./issues";
import { orderTotal } from "./market";
import { savePhoto } from "./photos";

export const COMPLAINT_LABEL: Record<Complaint["kind"], string> = { damaged: "Rau dập, héo", missing: "Thiếu kg", wrong: "Giao nhầm", late: "Giao trễ", other: "Chuyện khác" };
export async function openComplaint(db: Database, user: User, i: { orderId: string; kind: string; message: string; photo: string }) {
  requireRole(user, "household");
  const now = await db.now(), message = i.message.trim().slice(0, 1000);
  if (!Object.hasOwn(COMPLAINT_LABEL, i.kind)) fail("Hãy chọn loại vấn đề.");
  if (!message) fail("Hãy kể ngắn gọn chuyện gì xảy ra.");
  return db.write(async (w) => {
    const o = await must(w.get("preorders", i.orderId), "đơn");
    if (o.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    if (o.status !== "delivered" && o.status !== "delivering") fail("Nhận rau rồi mới báo được.");
    if (o.delivered_at && now.getTime() - Date.parse(o.delivered_at) > GIA_DINH.complaintDays * 86400000) fail(`Chỉ báo được trong ${GIA_DINH.complaintDays} ngày sau khi nhận rau.`);
    if ((await w.list("complaints", { preorder_id: o.id, status: "open" })).length) fail("Đơn này đang có một góp ý chờ trả lời.");
    const id = newId("GY"), kind = i.kind as Complaint["kind"];
    await w.insert("complaints", { id, preorder_id: o.id, household_id: o.household_id, kind, message, photo_id: i.photo ? await savePhoto(w, now, user, "complaint", id, i.photo) : null, status: "open", answer: null, refund: 0, created_at: now.toISOString(), closed_at: null });
    await audit(w, now, user, { entity: "complaint", entity_id: id, action: "Khách báo vấn đề", reason: `${COMPLAINT_LABEL[kind]}, đơn ${o.id}` });
    await notify(w, now, { for_role: "coordinator", kind: "complaint", ref: id, title: `Đơn ${o.id}: ${COMPLAINT_LABEL[kind].toLowerCase()}`, body: "Khách đang chờ trả lời.", link: "/dieu-phoi/gop-y" });
    return id;
  });
}
export async function answerComplaint(db: Database, user: User, i: { id: string; answer: string; refund: number }) {
  requireRole(user, "coordinator");
  const now = await db.now(), answer = i.answer.trim().slice(0, 1000) || fail("Hãy viết câu trả lời cho khách.");
  if (!Number.isInteger(i.refund) || i.refund < 0) fail("Số tiền hoàn chưa đúng.");
  return db.write(async (w) => {
    const c = await must(w.get("complaints", i.id), "góp ý"), o = (await w.get("preorders", c.preorder_id))!;
    if (c.status !== "open") fail("Góp ý này đã trả lời rồi.");
    const room = Math.max(0, orderTotal(await w.list("preorder_items", { preorder_id: o.id })) - (await w.list("complaints", { preorder_id: o.id })).reduce((s, x) => s + x.refund, 0));
    if (i.refund > room) fail(`Đơn này chỉ hoàn thêm được tối đa ${tien(room)}.`);
    await w.update("complaints", c.id, { status: "closed", answer, refund: i.refund, closed_at: now.toISOString() });
    await addRefund(w, o.id, i.refund);
    await audit(w, now, user, { entity: "complaint", entity_id: c.id, action: "Trả lời góp ý", reason: i.refund ? `Hoàn ${tien(i.refund)} cho đơn ${o.id}` : `Đơn ${o.id}, không hoàn tiền` });
    await notify(w, now, { household_id: c.household_id, kind: "complaint_answer", ref: c.id, title: "Chợ đã trả lời góp ý của bạn", body: i.refund ? `Bạn được hoàn ${tien(i.refund)}.` : answer.slice(0, 120), link: `/cho/don/${o.id}` });
  });
}
