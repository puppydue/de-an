/** Sổ tay nông dân số và dự báo ngày hái (mục 3 và 4.1). */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import { Climate, forecastByModel } from "@/domain/harvest-model";
import type { DayTemp } from "@/domain/forecast";
import type { Contact, CropBatch, FarmLog, LogKind, User } from "@/data/types";
import { addDays, diffDays, isDate, ngay, roundKg, soKg, vnDate } from "@/domain/dates";
import { canHarvest, forecastByDays, forecastByHeat, quarantineUntil, resolveForecast } from "@/domain/forecast";
import { audit, AppError, fail, must, newId, requireOwn, requireRole, SYSTEM, type Actor } from "./core";
import { flagAffectedOrders } from "./issues";
import { savePhoto } from "./photos";
import { loadSupply } from "./supply";

export const LOG_LABEL: Record<LogKind, string> = { water: "Tưới nước", fertilize: "Bón phân", spray: "Phun thuốc", harvest: "Thu hoạch", note: "Ghi chú" };
const positive = (n: number, what: string, max = 100000) => (Number.isFinite(n) && n > 0 && n <= max ? n : fail(`${what} phải là số lớn hơn 0${max < 100000 ? ` và không quá ${max}` : ""}.`));
const text = (s: string | null | undefined, max = 300) => { const t = (s ?? "").trim().slice(0, max); return t || null; };

/** Số ngày từ gieo tới hái: HTX đã chỉnh theo sổ của mình thì dùng số đó, không thì dùng số chung. */
export async function daysOf(r: Reader, coopId: string, crop: { id: string; days_min: number; days_max: number }) {
  const x = await r.get("coop_crops", `${coopId}:${crop.id}`);
  return x?.days_min && x.days_max ? { min: x.days_min, max: x.days_max, own: true } : { min: crop.days_min, max: crop.days_max, own: false };
}
export const tempsOf = async (r: Reader, today: string): Promise<DayTemp[]> => (await r.list("weather_daily")).filter((t) => t.id <= today).map((t) => ({ date: t.id, tmin: t.tmin, tmax: t.tmax }));
/** Tính lại dự báo của một lứa và lưu lịch sử (mỗi ngày mỗi cách một dòng). */
export async function reforecast(w: Writer, now: Date, batchId: string, actor: Actor, known?: DayTemp[]): Promise<CropBatch> {
  const today = vnDate(now), b = await must(w.get("crop_batches", batchId), "lứa rau"), crop = await must(w.get("crops", b.crop_id), "loại rau");
  const sprays = await w.list("farm_logs", { batch_id: b.id, kind: "spray" });
  const temps = known ?? await tempsOf(w, today), mine = (await w.get("coop_crops", `${b.cooperative_id}:${b.crop_id}`))?.learned;
  const quarantine = quarantineUntil(sprays);
  const own = await daysOf(w, b.cooperative_id, crop), days = forecastByDays(b.sown_on, own.min, own.max), heat = forecastByHeat(b.sown_on, temps, crop, GIA_DINH.futureTempFromLastDays);
  const learned = mine ? forecastByModel(b.sown_on, new Climate(temps, GIA_DINH.futureTempFromLastDays), mine, today) : null;
  const manual = b.manual_from && b.manual_to ? { from: b.manual_from, to: b.manual_to } : null;
  const chosen = resolveForecast({ days, heat, manual, quarantine, learned, ownDays: own.own });
  const old = await w.list("forecasts", { batch_id: b.id, made_on: today });
  for (const [method, win] of [["days", days], ["gdd", heat], ["learned", learned], ["manual", manual]] as const) {
    if (!win) continue;
    const f = resolveForecast({ days: win, heat: null, manual: null, quarantine });
    const row = { harvest_from: f.from, harvest_to: f.to, quarantine_until: quarantine, is_chosen: method === chosen.method, reason: method === "manual" ? b.manual_reason : null, created_by: actor.id };
    const same = old.find((o) => o.method === method);
    if (same) await w.update("forecasts", same.id, row);
    else await w.insert("forecasts", { id: newId("DB"), batch_id: b.id, cooperative_id: b.cooperative_id, made_on: today, method, ...row, created_at: now.toISOString() });
  }
  const patch = { forecast_method: chosen.method, harvest_from: chosen.from, harvest_to: chosen.to, quarantine_until: quarantine };
  await w.update("crop_batches", b.id, patch);
  if (b.harvest_from !== chosen.from || b.harvest_to !== chosen.to)
    await audit(w, now, actor, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "Đổi ngày hái", reason: `${ngay(b.harvest_from)}–${ngay(b.harvest_to)} thành ${ngay(chosen.from)}–${ngay(chosen.to)}${quarantine === chosen.from ? " do còn trong thời gian cách ly thuốc" : ""}.` });
  return { ...b, ...patch };
}

export interface NewBatch { cropId: string; plotId: string; sownOn?: string; areaM2?: number; expectedKg?: number; variety?: string | null; guessOn?: string | null }
export async function insertBatch(w: Writer, now: Date, actor: Actor, i: NewBatch, reason: string): Promise<string> {
  const plot = await must(w.get("plots", i.plotId), "luống"), crop = await must(w.get("crops", i.cropId), "loại rau");
  if (!plot.active) fail("Luống này đã ngừng dùng.");
  if (!crop.active) fail(`${crop.name} đã ngừng bán trên chợ.`);
  const sown = i.sownOn ?? vnDate(now);
  if (!isDate(sown) || Math.abs(diffDays(sown, vnDate(now))) > 120) fail("Ngày gieo chưa đúng.");
  const area = positive(i.areaM2 ?? plot.area_m2, "Diện tích", plot.area_m2);
  const others = (await w.list("crop_batches", { plot_id: plot.id, status: "growing" })).filter((b) => b.harvest_to >= sown);
  const busy = others.reduce((s, b) => s + b.area_m2, 0);
  if (busy + area > plot.area_m2 + 1e-9) fail(`${plot.name} rộng ${plot.area_m2} m², đang trồng ${busy} m². Hãy chọn luống khác, giảm diện tích hoặc kết thúc lứa cũ.`);
  if (i.guessOn && (!isDate(i.guessOn) || i.guessOn <= sown)) fail("Ngày bạn đoán phải sau ngày gieo.");
  const expected = roundKg(positive(i.expectedKg ?? Math.round(area * crop.yield_kg_m2 * 10) / 10, "Sản lượng dự kiến", 20000));
  const own = await daysOf(w, plot.cooperative_id, crop), days = forecastByDays(sown, own.min, own.max), id = newId("LUA");
  await w.insert("crop_batches", { id, cooperative_id: plot.cooperative_id, farmer_id: plot.farmer_id, plot_id: plot.id, crop_id: crop.id, variety: text(i.variety, 80), area_m2: area, sown_on: sown, expected_kg: expected, farmer_guess_on: i.guessOn || null, status: "growing", forecast_method: "days", harvest_from: days.from, harvest_to: days.to, quarantine_until: null, manual_from: null, manual_to: null, manual_reason: null, actual_harvest_on: null, actual_kg: null, created_at: now.toISOString() });
  await audit(w, now, actor, { entity: "crop_batch", entity_id: id, cooperative_id: plot.cooperative_id, action: "Ghi lứa mới", reason, kg_before: 0, kg_after: expected });
  await reforecast(w, now, id, actor);
  return id;
}
export async function createBatch(db: Database, user: User, i: NewBatch): Promise<string> {
  requireRole(user, "farmer", "manager");
  const now = await db.now();
  return db.write(async (w) => { requireOwn(user, await must(w.get("plots", i.plotId), "luống")); return insertBatch(w, now, user, i, "Ghi trong sổ tay"); });
}

export interface NewLog { batchId: string; kind: LogKind; on?: string; pesticide?: string | null; quarantineDays?: number | null; kg?: number | null; note?: string | null; photo?: string | null; source?: "tap" | "voice"; clientKey?: string | null }
export async function addLog(db: Database, user: User, i: NewLog) {
  requireRole(user, "farmer", "manager");
  const now = await db.now(), today = vnDate(now);
  return db.write(async (w) => {
    const key = i.clientKey && /^[A-Za-z0-9-]{8,60}$/.test(i.clientKey) ? i.clientKey : null, sent = key ? (await w.list("farm_logs", { client_key: key }))[0] : undefined;
    if (sent) return sent.id; // đã nhận từ lần gửi trước
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau");
    requireOwn(user, b);
    if (b.status !== "growing") fail("Lứa này đã kết thúc.");
    const on = i.on || today;
    if (!isDate(on) || on > today || on < b.sown_on) fail("Ngày ghi phải từ ngày gieo tới hôm nay.");
    if (!(i.kind in LOG_LABEL)) fail("Loại việc chưa đúng.");
    let pesticide: string | null = null, quarantine: number | null = null, kg: number | null = null;
    if (i.kind === "spray") {
      pesticide = text(i.pesticide, 120) ?? fail("Hãy ghi tên thuốc.");
      quarantine = i.quarantineDays ?? null;
      if (quarantine === null || !Number.isInteger(quarantine) || quarantine < 0 || quarantine > 90) throw new AppError("Hãy ghi số ngày cách ly in trên bao bì (0 tới 90).");
    }
    if (i.kind === "harvest") {
      kg = roundKg(positive(i.kg ?? NaN, "Số kg thu hoạch", 20000));
      const q = quarantineUntil(await w.list("farm_logs", { batch_id: b.id, kind: "spray" }));
      if (!canHarvest(on, q)) fail(`Chưa được hái: rau còn cách ly thuốc tới ${ngay(q!)}.`);
    }
    const row: FarmLog = { id: newId("NK"), batch_id: b.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, kind: i.kind, happened_on: on, pesticide, quarantine_days: quarantine, kg, note: text(i.note), photo: null, client_key: key, source: i.source ?? "tap", created_by: user.id, created_at: now.toISOString() };
    if (i.kind === "note" && !row.note && !i.photo) fail("Hãy viết ghi chú hoặc chọn ảnh.");
    if (i.photo) row.photo = await savePhoto(w, now, user, "log", row.id, i.photo);
    await w.insert("farm_logs", row);
    if (i.kind === "harvest") {
      if (!b.actual_harvest_on) await w.update("crop_batches", b.id, { actual_harvest_on: on });
      await audit(w, now, user, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "Ghi thu hoạch", reason: `Hái ${soKg(kg!)} ngày ${ngay(on)}`, kg_after: kg });
    }
    if (i.kind === "spray") { await reforecast(w, now, b.id, user); await flagAffectedOrders(w, now); }
    return row.id;
  });
}

export async function endBatch(db: Database, user: User, batchId: string, actualKg: number | null) {
  requireRole(user, "farmer", "manager");
  const now = await db.now(), today = vnDate(now);
  return db.write(async (w) => {
    const b = await must(w.get("crop_batches", batchId), "lứa rau");
    requireOwn(user, b);
    if (b.status !== "growing") fail("Lứa này đã kết thúc.");
    const waiting = (await w.list("allocations", { batch_id: b.id, status: "active" })).filter((a) => a.actual_kg === null);
    if (waiting.length) fail("Lứa này còn đơn chưa hái trong phiếu hái, chưa kết thúc được.");
    const harvested = (await w.list("farm_logs", { batch_id: b.id, kind: "harvest" })).reduce((s, l) => s + (l.kg ?? 0), 0);
    const kg = roundKg(actualKg ?? harvested);
    if (!(kg >= 0)) fail("Số kg chưa đúng.");
    if (kg > 0 && !canHarvest(b.actual_harvest_on ?? today, b.quarantine_until)) fail(`Chưa được hái: rau còn cách ly thuốc tới ${ngay(b.quarantine_until!)}.`);
    await w.update("crop_batches", b.id, { status: kg > 0 ? "harvested" : "cancelled", actual_kg: kg, actual_harvest_on: kg > 0 ? b.actual_harvest_on ?? today : null });
    await audit(w, now, user, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "Kết thúc lứa", reason: kg > 0 ? `Tổng thu ${soKg(kg)}, dự kiến ${soKg(b.expected_kg)}` : "Lứa hỏng, không thu được", kg_before: b.expected_kg, kg_after: kg });
    await flagAffectedOrders(w, now);
  });
}

/** Mức 3: HTX sửa tay, bắt buộc có lý do. Để trống ngày là bỏ sửa tay, quay về máy tính. */
export async function editForecast(db: Database, user: User, i: { batchId: string; from: string | null; to: string | null; expectedKg: number; reason: string }) {
  requireRole(user, "manager");
  const now = await db.now(), reason = text(i.reason) ?? fail("Hãy ghi lý do sửa.");
  return db.write(async (w) => {
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau");
    requireOwn(user, b);
    if (b.status !== "growing") fail("Lứa này đã kết thúc.");
    if (!!i.from !== !!i.to) fail("Hãy điền đủ ngày đầu và ngày cuối.");
    if (i.from && i.to && (!isDate(i.from) || !isDate(i.to) || i.to < i.from || i.from <= b.sown_on || diffDays(i.to, i.from) > 60)) fail("Khoảng ngày hái chưa đúng.");
    const kg = roundKg(positive(i.expectedKg, "Sản lượng dự kiến", 20000));
    await w.update("crop_batches", b.id, { manual_from: i.from, manual_to: i.to, manual_reason: i.from ? reason : null, expected_kg: kg });
    await audit(w, now, user, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "HTX sửa dự báo", reason, kg_before: b.expected_kg, kg_after: kg });
    await reforecast(w, now, b.id, user);
    await flagAffectedOrders(w, now);
  });
}

export async function addFinance(db: Database, user: User, i: { batchId: string; kind: "income" | "expense"; amount: number; title: string; on?: string }) {
  requireRole(user, "farmer", "manager");
  const now = await db.now(), title = text(i.title, 120) ?? fail("Hãy ghi tên khoản."), on = i.on || vnDate(now);
  if (!isDate(on)) fail("Ngày chưa đúng.");
  if (i.kind !== "income" && i.kind !== "expense") fail("Loại khoản chưa đúng.");
  return db.write(async (w) => {
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau");
    requireOwn(user, b);
    await w.insert("finance_entries", { id: newId("TC"), batch_id: b.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, kind: i.kind, amount: Math.round(positive(i.amount, "Số tiền", 1e9)), title, happened_on: on, created_at: now.toISOString() });
  });
}
export async function addContact(db: Database, user: User, i: { name: string; kind: Contact["kind"]; phone?: string; note?: string }) {
  requireRole(user, "farmer", "manager");
  const name = text(i.name, 120) ?? fail("Hãy ghi tên.");
  if (!["supplier", "buyer", "kitchen"].includes(i.kind)) fail("Loại danh bạ chưa đúng.");
  return db.write((w) => w.insert("contacts", { id: newId("DBA"), cooperative_id: user.cooperative_id!, name, kind: i.kind, phone: text(i.phone, 20), note: text(i.note) }));
}

/** Hàng đã hứa cho khách sỉ. Không hứa quá số kg chưa có người đặt. */
export async function insertCommitment(w: Writer, now: Date, user: User, i: { batchId: string | null; cropId: string; buyer: string; kg: number; deliverOn: string }) {
  const buyer = text(i.buyer, 120) ?? fail("Hãy ghi tên người mua."), kg = roundKg(positive(i.kg, "Số kg", 20000));
  if (!isDate(i.deliverOn)) fail("Ngày giao chưa đúng.");
  let cropId = i.cropId, before: number | null = null;
  if (i.batchId) {
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau");
    requireOwn(user, b);
    const s = await loadSupply(w), x = s.batches.find((y) => y.batch.id === b.id) ?? fail("Lứa này đã kết thúc.");
    before = x.round ? Math.min(x.leftKg, s.pool(x.round.id, b.crop_id).leftKg) : x.leftKg;
    if (kg > before) fail(`Chỉ còn ${soKg(before)} chưa có người đặt, không hứa thêm ${soKg(kg)} được.`);
    cropId = b.crop_id;
  } else await must(w.get("crops", cropId), "loại rau");
  const id = newId("HH");
  await w.insert("commitments", { id, cooperative_id: user.cooperative_id!, crop_id: cropId, batch_id: i.batchId, buyer, kg, deliver_on: i.deliverOn, status: "active", created_at: now.toISOString() });
  await audit(w, now, user, { entity: "commitment", entity_id: id, cooperative_id: user.cooperative_id, action: "Ghi hàng đã hứa", reason: `Hứa ${soKg(kg)} cho ${buyer}, giao ${ngay(i.deliverOn)}`, kg_before: before, kg_after: before === null ? null : roundKg(before - kg) });
}
export async function addCommitment(db: Database, user: User, i: { batchId: string | null; cropId: string; buyer: string; kg: number; deliverOn: string }) {
  requireRole(user, "manager");
  const now = await db.now();
  return db.write((w) => insertCommitment(w, now, user, i));
}
export async function cancelCommitment(db: Database, user: User, id: string) {
  requireRole(user, "manager");
  const now = await db.now();
  return db.write(async (w) => {
    const c = await must(w.get("commitments", id), "hàng đã hứa");
    requireOwn(user, c);
    if (c.status !== "active") return;
    await w.update("commitments", id, { status: "cancelled" });
    await audit(w, now, user, { entity: "commitment", entity_id: id, cooperative_id: c.cooperative_id, action: "Bỏ hàng đã hứa", reason: `Trả lại ${soKg(c.kg)} của ${c.buyer}`, kg_before: c.kg, kg_after: 0 });
    await flagAffectedOrders(w, now);
  });
}

/** Việc mỗi sáng: ghi thời tiết (nếu có) rồi dự báo lại mọi lứa. */
export async function forecastAll(w: Writer, now: Date, weather: { date: string; tmin: number; tmax: number; source: string }[] = []) {
  for (const { date, tmin, tmax, source } of weather) {
    if (!isDate(date) || date > addDays(vnDate(now), 0) || !(tmin <= tmax) || tmin < -5 || tmax > 50) fail("Số đo thời tiết chưa đúng.");
    if (await w.get("weather_daily", date)) await w.update("weather_daily", date, { tmin, tmax, source });
    else await w.insert("weather_daily", { id: date, tmin, tmax, source });
  }
  let changed = 0;
  const list = await w.list("crop_batches", { status: "growing" }), temps = await tempsOf(w, vnDate(now));
  for (const b of list) { const n = await reforecast(w, now, b.id, SYSTEM, temps); if (n.harvest_from !== b.harvest_from || n.harvest_to !== b.harvest_to) changed++; }
  return { batches: list.length, changed, affectedOrders: await flagAffectedOrders(w, now) };
}
export async function farmBook(r: Reader) {
  const [batches, crops, plots, farmers] = [await r.list("crop_batches"), await r.list("crops"), await r.list("plots"), await r.list("farmers")];
  const name = <T extends { id: string; name: string }>(xs: T[]) => { const m = new Map(xs.map((x) => [x.id, x.name])); return (id: string) => m.get(id) ?? id; };
  return { batches: batches.sort((a, b) => a.harvest_from.localeCompare(b.harvest_from) || a.id.localeCompare(b.id)), crops, plots, farmers, cropPhoto: (id: string) => crops.find((c) => c.id === id)?.photo_id ?? null, cropName: name(crops), plotName: name(plots), farmerName: name(farmers) };
}
