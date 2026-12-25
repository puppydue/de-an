/** Điều HTX tự khai cho từng loại rau: để thêm được mấy ngày trên luống, giao trong mấy giờ, và số ngày hái chỉnh theo sổ cũ, mô hình ngày hái học từ sổ. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { CoopCrop, User } from "@/data/types";
import { addDays, diffDays, vnDate } from "@/domain/dates";
import { tryHarvest, type HarvestModel, type Trial } from "@/domain/harvest-model";
import { calibrate, readOldBook, type Calibration } from "@/domain/old-book";
import { shelfOf } from "@/domain/perish";
import { audit, fail, must, newId, requireRole, SYSTEM } from "./core";
import { reforecast, tempsOf } from "./farm";
import { flagAffectedOrders } from "./issues";
import { fetchOldWeather } from "./weather";

async function put(w: Writer, now: Date, coopId: string, cropId: string, patch: Partial<CoopCrop>) {
  const id = `${coopId}:${cropId}`, updated_at = now.toISOString();
  if (await w.get("coop_crops", id)) await w.update("coop_crops", id, { ...patch, updated_at });
  else await w.insert("coop_crops", { id, cooperative_id: coopId, crop_id: cropId, keep_days: null, deliver_hours: null, days_min: null, days_max: null, days_note: null, learned: null, ...patch, updated_at });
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
export interface CropCalibration { cropId: string; name: string; rows: number; own: boolean; note: string | null; now: { min: number; max: number }; result: Calibration | null; learned: HarvestModel | null; trial: Trial | null }
/** Gộp sổ cũ với các lứa đã xong trong hệ thống. */
export async function calibrations(r: Reader, coopId: string, now: Date): Promise<CropCalibration[]> {
  const old = await r.list("old_harvests", { cooperative_id: coopId }), done = (await r.list("crop_batches", { cooperative_id: coopId, status: "harvested" })).filter((b) => b.actual_harvest_on && diffDays(b.actual_harvest_on, b.sown_on) >= 5), own = new Map((await r.list("coop_crops")).filter((x) => x.cooperative_id === coopId).map((x) => [x.crop_id, x]));
  const today = vnDate(now), temps = await tempsOf(r, today), set = { minRows: GIA_DINH.learnMinRows, holdout: GIA_DINH.calibrateHoldout, standDay: GIA_DINH.learnStandDay, pull: GIA_DINH.learnPull, averageOver: GIA_DINH.futureTempFromLastDays };
  return (await r.list("crops")).flatMap((c) => {
    const rows = [...old.filter((x) => x.crop_id === c.id).map((x) => ({ sownOn: x.sown_on, harvestedOn: x.harvested_on })), ...done.filter((b) => b.crop_id === c.id).map((b) => ({ sownOn: b.sown_on, harvestedOn: b.actual_harvest_on! }))];
    if (!rows.length) return [];
    const x = own.get(c.id), mine = !!x?.days_min && !!x.days_max, days = mine ? { min: x!.days_min!, max: x!.days_max! } : { min: c.days_min, max: c.days_max };
    return [{ cropId: c.id, name: c.name, rows: rows.length, own: mine, note: x?.days_note ?? null, now: days, result: calibrate(rows, days, GIA_DINH.calibrateMinRows, GIA_DINH.calibrateHoldout), learned: x?.learned ?? null, trial: tryHarvest(rows, temps, c, set, today) }];
  });
}
/** HTX bấm mới đổi. Không gửi số ngày thì quay về số chung. */
export async function setDays(db: Database, user: User, i: { cropId: string; use: boolean }) {
  requireRole(user, "manager");
  const now = await db.now(), coop = user.cooperative_id!;
  return db.write(async (w) => {
    const c = await must(w.get("crops", i.cropId), "loại rau"), k = i.use ? (await calibrations(w, coop, now)).find((x) => x.cropId === c.id)?.result : null;
    if (i.use && !k) fail("Chưa đủ lứa cũ để chỉnh.");
    await put(w, now, coop, c.id, k ? { days_min: k.next.min, days_max: k.next.max, days_note: k.note, learned: null } : { days_min: null, days_max: null, days_note: null, learned: null });
    await audit(w, now, user, { entity: "coop_crop", entity_id: `${coop}:${c.id}`, cooperative_id: coop, action: k ? "Chỉnh số ngày hái theo sổ cũ" : "Bỏ số ngày hái riêng", reason: k ? `${c.name}: ${k.now.min}–${k.now.max} thành ${k.next.min}–${k.next.max} ngày. ${k.note}` : `${c.name}: dùng lại ${c.days_min}–${c.days_max} ngày` });
    await again(w, now, coop, c.id);
  });
}
async function again(w: Writer, now: Date, coop: string, cropId: string) {
  const temps = await tempsOf(w, vnDate(now));
  for (const b of await w.list("crop_batches", { cooperative_id: coop, crop_id: cropId, status: "growing" })) await reforecast(w, now, b.id, SYSTEM, temps);
  await flagAffectedOrders(w, now);
}

// ----- Máy học ngày hái -----
/** Lấy nhiệt độ của những năm có trong sổ cũ, thêm một năm trước đó để biết mùa nào lạnh, mùa nào ấm. */
export async function loadOldWeather(db: Database, user: User, get: typeof fetch = fetch) {
  requireRole(user, "manager");
  const old = await db.read(user, (r) => r.list("old_harvests", { cooperative_id: user.cooperative_id! }));
  return old.length ? fetchOldWeather(db, addDays(old.map((x) => x.sown_on).sort()[0], -365), get) : 0;
}
/** Bản xem thử: sổ mẫu (giả định) đi cùng nhiệt độ đo thật ở sân bay Đà Nẵng, nên không cần mạng. */
export async function loadSampleBook(db: Database, user: User, rows: string[], heat: { nguon: string; ngay: Record<string, number[]> }) {
  if (db.mode !== "demo") fail("Sổ mẫu chỉ có ở bản xem thử.");
  const r = await importOldBook(db, user, rows.join("\n"));
  await db.write(async (w) => { const have = new Set((await w.list("weather_daily")).map((x) => x.id)), add = Object.entries(heat.ngay).filter(([d]) => !have.has(d)).map(([id, [tmin, tmax]]) => ({ id, tmin, tmax, source: heat.nguon })); if (add.length) await w.insert("weather_daily", add); });
  return r;
}
/** HTX bấm mới dùng. Máy chủ tự học lại và chấm lại, không nhận con số từ màn hình. */
export async function adoptModel(db: Database, user: User, cropId: string) {
  requireRole(user, "manager");
  const now = await db.now(), coop = user.cooperative_id!;
  return db.write(async (w) => {
    const c = await must(w.get("crops", cropId), "loại rau"), t = (await calibrations(w, coop, now)).find((x) => x.cropId === c.id)?.trial;
    if (!t) return fail("Chưa đủ lứa cũ hoặc chưa có nhiệt độ các năm cũ để máy học.");
    if (!t.better) fail("Máy học chưa đoán tốt hơn các cách khác, nên chưa dùng được.");
    const m = t.model, score = t.scores.find((s) => s.way === "may")!;
    await put(w, now, coop, c.id, { learned: m });
    await audit(w, now, user, { entity: "coop_crop", entity_id: `${coop}:${c.id}`, cooperative_id: coop, action: "Dùng máy học ngày hái", reason: `${c.name}: học từ ${m.rows} lứa, nhiệt nền ${m.base} độ, cần cộng đủ ${m.need} độ-ngày. Khi thử đoán đúng ${score.hits}/${t.test} lứa.` });
    await again(w, now, coop, c.id);
    return m;
  });
}
