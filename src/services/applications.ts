/** HTX tự đăng ký tham gia. Điều phối gọi hỏi rồi mới duyệt; duyệt xong hệ thống tạo HTX và tài khoản quản lý. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import type { CoopApplication, User } from "@/data/types";
import { insertUser, issuePassword } from "./accounts";
import { audit, fail, must, newId, notify, requireRole } from "./core";
import { cleanPhone } from "./people";
import { savePhoto } from "./photos";
import { checkApplication, FULL_AUTO } from "@/domain/auto";

const text = (s: string, max: number, what: string) => s.trim().slice(0, max) || fail(`Hãy ghi ${what}.`);
export interface NewApplication { name: string; area: string; certificate: string; contact: string; phone: string; farmers: number; crops: string; note: string; consent: boolean; photos?: { label: string; data: string }[] }
export const APPLY_PHOTOS = { dang_ky: "Giấy đăng ký HTX", chung_nhan: "Giấy chứng nhận", vuon: "Ảnh vườn" } as const;
export async function applyCoop(db: Database, i: NewApplication) {
  const now = await db.now(), phone = cleanPhone(i.phone), name = text(i.name, 80, "tên HTX hoặc tổ hợp tác");
  if (!Number.isInteger(i.farmers) || i.farmers < 1 || i.farmers > 10000) fail("Hãy ghi số hộ đang trồng.");
  if (!i.consent) fail("Hãy đồng ý cho chợ lưu thông tin để gọi lại.");
  return db.write(async (w) => {
    const waiting = await w.list("coop_applications", { status: "new" });
    if (waiting.some((x) => x.phone === phone)) fail("Số điện thoại này đã gửi đăng ký. Chợ sẽ gọi lại sớm.");
    if (waiting.length >= 200) fail("Chợ đang nhận quá nhiều đăng ký. Hãy gọi trực tiếp giúp nhé.");
    const id = newId("DK"), photos: { label: string; id: string }[] = [];
    for (const p of (i.photos ?? []).slice(0, 3)) photos.push({ label: p.label, id: await savePhoto(w, now, { id: "khach" }, "apply", id, p.data) });
    await w.insert("coop_applications", { id, name, area: text(i.area, 200, "vùng trồng"), certificate: i.certificate.trim().slice(0, 120) || null, contact: text(i.contact, 80, "tên người liên hệ"), phone, farmers: i.farmers, crops: text(i.crops, 300, "rau đang trồng"), note: i.note.trim().slice(0, 500) || null, status: "new", answer: null, cooperative_id: null, created_at: now.toISOString(), decided_at: null, photos });
    await notify(w, now, { for_role: "coordinator", kind: "coop_apply", ref: id, title: `${name} xin tham gia chợ`, body: `${i.farmers} hộ. Hãy gọi hỏi rồi duyệt.`, link: "/dieu-phoi/quan-ly/dang-ky-htx" });
    return id;
  });
}
export async function decideCoop(db: Database, user: User, i: { id: string; ok: boolean; answer: string }): Promise<{ phone: string; password: string; name: string } | null> {
  requireRole(user, "coordinator");
  const now = await db.now();
  const made = await db.write(async (w) => {
    const a = await must(w.get("coop_applications", i.id), "đơn đăng ký");
    if (a.status !== "new") fail("Đơn này đã xử lý rồi.");
    if (!i.ok) {
      const answer = text(i.answer, 300, "lý do chưa nhận");
      await w.update("coop_applications", a.id, { status: "rejected", answer, decided_at: now.toISOString(), photos: [] });
      for (const p of a.photos) await w.remove("photos", p.id); // không nhận thì không giữ giấy tờ của người ta
      await audit(w, now, user, { entity: "coop_application", entity_id: a.id, action: "Chưa nhận HTX", reason: answer });
      return null;
    }
    if ((await w.list("accounts", { phone: a.phone })).length) fail("Số điện thoại này đã có tài khoản. Hãy tạo HTX trong mục HTX rồi cấp tài khoản bằng số khác.");
    const coop = newId("HTX");
    await w.insert("cooperatives", { id: coop, name: a.name, address: a.area, gather_point: "Chưa khai", reserve_rate: GIA_DINH.reserveRate, loss_rate: GIA_DINH.lossRate, phone: a.phone, active: true, certificate: a.certificate, photo_id: null, auto: { ...FULL_AUTO }, logo_id: null, cert: null });
    const u = await insertUser(w, now, { name: a.contact, role: "manager", cooperative_id: coop });
    await w.update("coop_applications", a.id, { status: "approved", answer: i.answer.trim().slice(0, 300) || null, cooperative_id: coop, decided_at: now.toISOString() });
    await audit(w, now, user, { entity: "cooperative", entity_id: coop, cooperative_id: coop, action: "Nhận HTX mới", reason: `${a.name}, từ đơn ${a.id}` });
    await notify(w, now, { cooperative_id: coop, kind: "coop_welcome", ref: coop, title: "Chào mừng HTX tham gia Rau Ni", body: "Việc đầu tiên: ghi điểm gom rau, thêm nông hộ và luống. Sau đó nông hộ ghi lứa đang trồng.", link: "/htx/nong-ho" });
    return { userId: u.id, phone: a.phone };
  });
  return made && db.mode === "that" ? issuePassword(db, user, made.userId, made.phone) : null;
}

/** Số điện thoại đã có tài khoản. Bảng tài khoản không vai nào đọc thẳng được, nên hỏi qua quyền hệ thống và chỉ lấy đúng số cần soát. */
export const takenPhones = (db: Database, list: { phone: string }[]) => db.system(async (r) => new Set((await r.list("accounts", { phone: list.map((x) => x.phone) })).map((a) => a.phone)));
/** Máy soát sẵn từng hồ sơ để điều phối khỏi dò tay. */
export async function applicationChecks(r: Reader, phones: Set<string>, list: CoopApplication[]) {
  const knownCrops = (await r.list("crops", { active: true })).map((c) => c.name);
  return new Map(list.map((a) => [a.id, checkApplication({ farmers: a.farmers, crops: a.crops, certificate: a.certificate, area: a.area, photoLabels: a.photos.map((p) => p.label), knownCrops, phoneTaken: phones.has(a.phone) })]));
}
