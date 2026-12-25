/** Điều HTX tự khai cho từng loại rau: để thêm được mấy ngày trên luống, giao trong mấy giờ, và số ngày hái chỉnh theo sổ cũ. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { CoopCrop, User } from "@/data/types";
import { diffDays, vnDate } from "@/domain/dates";
import { calibrate, readOldBook, type Calibration } from "@/domain/old-book";
import { shelfOf } from "@/domain/perish";
import { audit, fail, must, newId, requireRole, SYSTEM } from "./core";
import { reforecast } from "./farm";
import { flagAffectedOrders } from "./issues";

async function put(w: Writer, now: Date, coopId: string, cropId: string, patch: Partial<CoopCrop>) {
  const id = `${coopId}:${cropId}`, updated_at = now.toISOString();
  if (await w.get("coop_crops", id)) await w.update("coop_crops", id, { ...patch, updated_at });
  else await w.insert("coop_crops", { id, cooperative_id: coopId, crop_id: cropId, keep_days: null, deliver_hours: null, days_min: null, days_max: null, days_note: null, ...patch, updated_at });
}
export async function shelves(r: Reader) {
  const rows = new Map((await r.list("coop_crops")).map((x) => [x.id, x]));
  return (coopId: string, cropId: string) => shelfOf(rows.get(`${coopId}:${cropId}`), GIA_DINH);
}
export async function saveShelf(db: Database, user: User, i: { cropId: string; keepDays: number; deliverHours: number }) {
  requireRole(user, "manager");
  const now = await db.now(), coop = user.cooperative_id!;
  if (!Number.isInteger(i.keepDays) || i.keepDays < 0 || i.keepDays > 60) fail("Số ngày để thêm từ 0 tới 60.");
  if (!Number.isInteger(i.deliverHours) || i.deliverHours < 1 || i.deliverHours > 240) fail("Số giờ phải giao từ 1 tới 240.");
  return db.write(async (w) => {
    const c = await must(w.get("crops", i.cropId), "loại rau");
    await put(w, now, coop, c.id, { keep_days: i.keepDays, deliver_hours: i.deliverHours });
    await audit(w, now, user, { entity: "coop_crop", entity_id: `${coop}:${c.id}`, cooperative_id: coop, action: "Khai rau dễ hỏng", reason: `${c.name}: để thêm ${i.keepDays} ngày trên luống, giao trong ${i.deliverHours} giờ sau hái` });
  });
}

// ----- Sổ cũ -----
export async function importOldBook(db: Database, user: User, raw: string) {
  requireRole(user, "manager");
  if (raw.length > 400_000) fail("Bảng quá dài. Hãy chia ra từng năm.");
  const now = await db.now(), coop = user.cooperative_id!;
  return db.write(async (w) => {
    const book = readOldBook(raw, await w.list("crops"), vnDate(now));
    if (!book.rows.length) return { added: 0, known: 0, dropped: book.dropped };
    const key = (x: { crop_id: string; sown_on: string; harvested_on: string; kg: number | null; area_m2: number | null }) => [x.crop_id, x.sown_on, x.harvested_on, x.kg, x.area_m2].join("|"), have = new Set((await w.list("old_harvests", { cooperative_id: coop })).map(key));
    const rows = book.rows.map((r) => ({ id: newId("SC"), cooperative_id: coop, crop_id: r.cropId, sown_on: r.sownOn, harvested_on: r.harvestedOn, kg: r.kg, area_m2: r.areaM2, created_by: user.id, created_at: now.toISOString() })), fresh = rows.filter((r) => !have.has(key(r)));
    if (fresh.length) { await w.insert("old_harvests", fresh); await audit(w, now, user, { entity: "old_harvest", entity_id: coop, cooperative_id: coop, action: "Nhập sổ cũ", reason: `${fresh.length} lứa, bỏ ${book.dropped.length} dòng không dùng được` }); }
    return { added: fresh.length, known: rows.length - fresh.length, dropped: book.dropped };
  });
}
export interface CropCalibration { cropId: string; name: string; rows: number; own: boolean; note: string | null; now: { min: number; max: number }; result: Calibration | null }
/** Gộp sổ cũ với các lứa đã xong trong hệ thống. */
export async function calibrations(r: Reader, coopId: string): Promise<CropCalibration[]> {
  const old = await r.list("old_harvests", { cooperative_id: coopId }), done = (await r.list("crop_batches", { cooperative_id: coopId, status: "harvested" })).filter((b) => b.actual_harvest_on && diffDays(b.actual_harvest_on, b.sown_on) >= 5), own = new Map((await r.list("coop_crops")).filter((x) => x.cooperative_id === coopId).map((x) => [x.crop_id, x]));
  return (await r.list("crops")).flatMap((c) => {
    const rows = [...old.filter((x) => x.crop_id === c.id).map((x) => ({ sownOn: x.sown_on, harvestedOn: x.harvested_on })), ...done.filter((b) => b.crop_id === c.id).map((b) => ({ sownOn: b.sown_on, harvestedOn: b.actual_harvest_on! }))];
    if (!rows.length) return [];
    const x = own.get(c.id), set = !!x?.days_min && !!x.days_max, now = set ? { min: x.days_min!, max: x.days_max! } : { min: c.days_min, max: c.days_max };
    return [{ cropId: c.id, name: c.name, rows: rows.length, own: set, note: x?.days_note ?? null, now, result: calibrate(rows, now, GIA_DINH.calibrateMinRows, GIA_DINH.calibrateHoldout) }];
  });
}
/** HTX bấm mới đổi. Không gửi số ngày thì quay về số chung. */
export async function setDays(db: Database, user: User, i: { cropId: string; use: boolean }) {
  requireRole(user, "manager");
  const now = await db.now(), coop = user.cooperative_id!;
  return db.write(async (w) => {
    const c = await must(w.get("crops", i.cropId), "loại rau"), k = i.use ? (await calibrations(w, coop)).find((x) => x.cropId === c.id)?.result : null;
    if (i.use && !k) fail("Chưa đủ lứa cũ để chỉnh.");
    await put(w, now, coop, c.id, k ? { days_min: k.next.min, days_max: k.next.max, days_note: k.note } : { days_min: null, days_max: null, days_note: null });
    await audit(w, now, user, { entity: "coop_crop", entity_id: `${coop}:${c.id}`, cooperative_id: coop, action: k ? "Chỉnh số ngày hái theo sổ cũ" : "Bỏ số ngày hái riêng", reason: k ? `${c.name}: ${k.now.min}–${k.now.max} thành ${k.next.min}–${k.next.max} ngày. ${k.note}` : `${c.name}: dùng lại ${c.days_min}–${c.days_max} ngày` });
    for (const b of await w.list("crop_batches", { cooperative_id: coop, crop_id: c.id, status: "growing" })) await reforecast(w, now, b.id, SYSTEM);
    await flagAffectedOrders(w, now);
  });
}
