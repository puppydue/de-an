/** Quản lý danh mục: HTX, nông hộ, luống (điều phối và HTX); loại rau, món (điều phối). */
import type { Database, Writer } from "@/data/db";
import type { Crop, User } from "@/data/types";
import { isDate, ngay, vnDate } from "@/domain/dates";
import { FULL_AUTO } from "@/domain/auto";
import { isMedicalClaim } from "@/domain/dishes";
import { insertUser } from "./accounts";
import { audit, fail, must, newId, notify, requireRole } from "./core";
import { flagAffectedOrders } from "./issues";
import { cleanPhone } from "./people";
import { savePhoto } from "./photos";

const text = (s: string, max: number, what: string) => s.trim().slice(0, max) || fail(`Hãy ghi ${what}.`);
const range = (n: number, a: number, b: number, what: string) => (Number.isFinite(n) && n >= a && n <= b ? n : fail(`${what} phải từ ${a} tới ${b}.`));
const list = (xs: string[]) => [...new Set(xs.map((x) => x.trim().toLowerCase()).filter(Boolean))].map((x) => x.slice(0, 60)).slice(0, 12);
const slug = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
async function freeSlug(w: Writer, table: "crops" | "dishes", name: string) { const base = slug(name) || newId("m").toLowerCase(); let id = base; for (let n = 2; await w.get(table, id); n++) id = `${base}-${n}`; return id; }
/** Quản lý chỉ đụng HTX mình; điều phối đụng được mọi HTX. */
const coopOf = (user: User, wanted: string) => { requireRole(user, "coordinator", "manager"); return user.role === "manager" ? user.cooperative_id! : wanted; };

export async function saveCoop(db: Database, user: User, i: { id: string; name: string; address: string; gather: string; phone: string; reservePercent: number; lossPercent: number; certificate: string }) {
  const id = coopOf(user, i.id), now = await db.now(), reserve = range(i.reservePercent, 0, 60, "Phần dự phòng") / 100, loss = range(i.lossPercent, 0, 60, "Phần hao hụt") / 100;
  const row = { name: text(i.name, 80, "tên HTX"), address: text(i.address, 200, "địa chỉ"), gather_point: text(i.gather, 120, "điểm gom rau"), phone: i.phone.trim() ? cleanPhone(i.phone) : null, reserve_rate: reserve, loss_rate: loss, certificate: i.certificate.trim().slice(0, 120) || null };
  return db.write(async (w) => {
    if (!id) {
      requireRole(user, "coordinator");
      const made = newId("HTX");
      await w.insert("cooperatives", { id: made, ...row, active: true, photo_id: null, auto: { ...FULL_AUTO }, logo_id: null, cert: null });
      await audit(w, now, user, { entity: "cooperative", entity_id: made, cooperative_id: made, action: "Thêm HTX", reason: row.name });
      return made;
    }
    const old = await must(w.get("cooperatives", id), "HTX");
    await w.update("cooperatives", id, row);
    await audit(w, now, user, { entity: "cooperative", entity_id: id, cooperative_id: id, action: "Sửa thông tin HTX", reason: old.reserve_rate !== reserve ? `Dự phòng ${Math.round(old.reserve_rate * 100)}% → ${Math.round(reserve * 100)}%` : row.name });
    if (old.reserve_rate !== reserve) await flagAffectedOrders(w, now);
    return id;
  });
}
export async function setCoopActive(db: Database, user: User, id: string, active: boolean) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const c = await must(w.get("cooperatives", id), "HTX");
    if (!active && (await w.list("crop_batches", { cooperative_id: id, status: "growing" })).length) fail(`${c.name} còn lứa đang trồng. Hãy kết thúc các lứa trước.`);
    await w.update("cooperatives", id, { active });
    await audit(w, now, user, { entity: "cooperative", entity_id: id, cooperative_id: id, action: active ? "Mở lại HTX" : "Ngừng HTX", reason: c.name });
  });
}
export async function saveFarmer(db: Database, user: User, i: { id: string; coopId: string; name: string; phone: string }): Promise<{ id: string; userId: string; made: boolean }> {
  const now = await db.now(), name = text(i.name, 80, "tên nông hộ"), phone = i.phone.trim() ? cleanPhone(i.phone) : null;
  return db.write(async (w) => {
    if (!i.id) {
      const coop = await must(w.get("cooperatives", coopOf(user, i.coopId)), "HTX"), id = newId("NH");
      await w.insert("farmers", { id, cooperative_id: coop.id, name, phone, active: true });
      const u = await insertUser(w, now, { name, role: "farmer", cooperative_id: coop.id, farmer_id: id });
      await audit(w, now, user, { entity: "farmer", entity_id: id, cooperative_id: coop.id, action: "Thêm nông hộ", reason: name });
      return { id, userId: u.id, made: true };
    }
    const f = await must(w.get("farmers", i.id), "nông hộ");
    if (coopOf(user, f.cooperative_id) !== f.cooperative_id) fail("Nông hộ này không thuộc HTX của bạn.");
    await w.update("farmers", f.id, { name, phone });
    const u = (await w.list("users", { farmer_id: f.id }))[0];
    if (u) await w.update("users", u.id, { name });
    await audit(w, now, user, { entity: "farmer", entity_id: f.id, cooperative_id: f.cooperative_id, action: "Sửa nông hộ", reason: name });
    return { id: f.id, userId: u?.id ?? "", made: false };
  });
}
export async function savePlot(db: Database, user: User, i: { id: string; farmerId: string; name: string; areaM2: number; restDays: number; active: boolean }) {
  requireRole(user, "coordinator", "manager", "farmer");
  // Nông hộ tự thêm và sửa luống của chính mình; HTX được báo và xem lại.
  const mine = user.role === "farmer", now = await db.now(), name = text(i.name, 60, "tên luống"), area = range(i.areaM2, 1, 10000, "Diện tích"), rest = range(i.restDays, 0, 60, "Số ngày đất nghỉ");
  return db.write(async (w) => {
    const old = i.id ? await must(w.get("plots", i.id), "luống") : null, f = await must(w.get("farmers", old?.farmer_id ?? (mine ? user.farmer_id! : i.farmerId)), "nông hộ");
    if (mine ? f.id !== user.farmer_id : coopOf(user, f.cooperative_id) !== f.cooperative_id) fail(mine ? "Đây không phải luống của bạn." : "Luống này không thuộc HTX của bạn.");
    if ((await w.list("plots", { farmer_id: f.id })).some((p) => p.id !== i.id && p.active && p.name.toLowerCase() === name.toLowerCase())) fail(`${f.name} đã có luống tên này.`);
    const used = old ? (await w.list("crop_batches", { plot_id: old.id, status: "growing" })).reduce((s, b) => s + b.area_m2, 0) : 0;
    if (area < used) fail(`Luống đang trồng ${used} m², không ghi nhỏ hơn được.`);
    if (!i.active && used) fail("Luống đang có rau, chưa ngừng dùng được.");
    const id = old?.id ?? newId("LU"), row = { name, area_m2: area, rest_days: Math.round(rest), active: i.active };
    if (old) await w.update("plots", id, row); else await w.insert("plots", { id, cooperative_id: f.cooperative_id, farmer_id: f.id, ...row });
    await audit(w, now, user, { entity: "plot", entity_id: id, cooperative_id: f.cooperative_id, action: old ? "Sửa luống" : "Thêm luống", reason: `${f.name}, ${name}, ${area} m²${i.active ? "" : ", ngừng dùng"}` });
    if (mine) await notify(w, now, { cooperative_id: f.cooperative_id, kind: "plot_changed", ref: `${id}:${now.toISOString()}`, title: `${f.name} ${old ? (i.active ? "sửa" : "ngừng dùng") : "thêm"} ${name.toLowerCase()}`, body: `${old && old.area_m2 !== area ? `Diện tích ${old.area_m2} m² → ${area} m²` : `Diện tích ${area} m²`}. Kế hoạch gieo sẽ tính theo số này.`, link: "/htx/nong-ho" });
    return id;
  });
}

export async function saveCrop(db: Database, user: User, i: Omit<Crop, "photo_id"> & { photo: string }) {
  requireRole(user, "coordinator");
  const now = await db.now(), months = [...new Set(i.sow_months)].filter((m) => Number.isInteger(m) && m >= 1 && m <= 12).sort((a, b) => a - b);
  if (!months.length) fail("Hãy chọn tháng gieo được.");
  const row = {
    name: text(i.name, 60, "tên rau"), family: text(i.family, 60, "họ cây"), days_min: Math.round(range(i.days_min, 5, 200, "Số ngày ngắn nhất")), days_max: Math.round(range(i.days_max, i.days_min, 250, "Số ngày dài nhất")), base_temp: range(i.base_temp, 0, 25, "Nhiệt độ gốc"),
    gdd_min: range(i.gdd_min, 1, 5000, "Tổng nhiệt thấp"), gdd_max: range(i.gdd_max, i.gdd_min, 6000, "Tổng nhiệt cao"), yield_kg_m2: range(i.yield_kg_m2, 0.1, 20, "Năng suất"), sow_months: months, price_per_kg: Math.round(range(i.price_per_kg, 1000, 1_000_000, "Giá")), is_assumed: i.is_assumed, active: i.active, aliases: list(i.aliases),
  };
  return db.write(async (w) => {
    const old = i.id ? await must(w.get("crops", i.id), "loại rau") : null, id = old?.id ?? (await freeSlug(w, "crops", row.name));
    if (old) await w.update("crops", id, row); else await w.insert("crops", { id, ...row, photo_id: null });
    if (i.photo) await w.update("crops", id, { photo_id: await savePhoto(w, now, user, "crop", id, i.photo) });
    await audit(w, now, user, { entity: "crop", entity_id: id, action: old ? "Sửa loại rau" : "Thêm loại rau", reason: old && old.price_per_kg !== row.price_per_kg ? `Giá ${old.price_per_kg} → ${row.price_per_kg} đồng/kg, đơn cũ giữ giá cũ` : row.name });
    return id;
  });
}
export interface DishInput { id: string; name: string; intro: string; tags: string[]; allergens: string[]; selfPrep: string[]; approved: boolean; cropId: string; grams: number; substitutes: string[]; photo: string }
export async function saveDish(db: Database, user: User, i: DishInput) {
  requireRole(user, "coordinator");
  const now = await db.now(), grams = Math.round(range(i.grams, 10, 1000, "Số gam mỗi người")), row = { name: text(i.name, 80, "tên món"), intro: text(i.intro, 200, "câu giới thiệu"), tags: list(i.tags), allergens: list(i.allergens), self_prep: list(i.selfPrep), approved: i.approved };
  // Luật 4: không nói rau chữa bệnh.
  if (isMedicalClaim(`${row.name} ${row.intro}`)) fail("Không viết rau chữa bệnh hay tốt cho bệnh nào. Hãy tả mùi vị, cách ăn.");
  if (!row.tags.length) fail("Hãy ghi ít nhất một kiểu món, ví dụ: canh.");
  return db.write(async (w) => {
    const old = i.id ? await must(w.get("dishes", i.id), "món") : null, id = old?.id ?? (await freeSlug(w, "dishes", row.name));
    await must(w.get("crops", i.cropId), "loại rau");
    if (old) await w.update("dishes", id, row); else await w.insert("dishes", { id, ...row, photo_id: null });
    for (const x of await w.list("dish_ingredients", { dish_id: id })) await w.remove("dish_ingredients", x.id);
    for (const [n, c] of [i.cropId, ...new Set(i.substitutes.filter((s) => s !== i.cropId))].entries()) {
      await must(w.get("crops", c), "loại rau thay");
      await w.insert("dish_ingredients", { id: `${id}:${c}`, dish_id: id, crop_id: c, grams_per_person: grams, substitute_for: n ? i.cropId : null });
    }
    if (i.photo) await w.update("dishes", id, { photo_id: await savePhoto(w, now, user, "dish", id, i.photo) });
    await audit(w, now, user, { entity: "dish", entity_id: id, action: old ? "Sửa món" : "Thêm món", reason: `${row.name}${row.approved ? ", đã duyệt" : ", chưa duyệt"}` });
    return id;
  });
}

/** Logo và giấy chứng nhận do HTX tự đưa lên. Hiện công khai kèm chữ "HTX tự khai": chợ không xác nhận thay nơi cấp. */
export async function saveBrand(db: Database, user: User, i: { id: string; logo: string; dropLogo: boolean; issuer: string; number: string; until: string; photo: string; dropCert: boolean }) {
  const id = coopOf(user, i.id), now = await db.now(), today = vnDate(now);
  if (i.until && !isDate(i.until)) fail("Ngày hết hạn chưa đúng.");
  const issuer = i.issuer.trim().slice(0, 120), number = i.number.trim().slice(0, 60);
  if ((number || i.until || i.photo) && !issuer) fail("Hãy ghi nơi cấp giấy chứng nhận.");
  return db.write(async (w) => {
    const c = await must(w.get("cooperatives", id), "HTX"), did: string[] = [];
    let logo_id = c.logo_id, photo = c.cert?.photo ?? null;
    if (i.logo) { logo_id = await savePhoto(w, now, user, "logo", id, i.logo); did.push("đổi logo"); } else if (i.dropLogo && logo_id) { await w.remove("photos", logo_id); logo_id = null; did.push("gỡ logo"); }
    if (i.photo) photo = await savePhoto(w, now, user, "cert", id, i.photo); else if ((i.dropCert || !issuer) && photo) { await w.remove("photos", photo); photo = null; }
    const cert = issuer && !i.dropCert ? { issuer, number, until: i.until || null, photo } : null;
    if (JSON.stringify(cert) !== JSON.stringify(c.cert)) did.push(cert ? `giấy chứng nhận của ${issuer}${i.until ? `, hạn ${ngay(i.until)}${i.until < today ? " (đã hết hạn)" : ""}` : ""}` : "gỡ giấy chứng nhận");
    if (!did.length) return;
    await w.update("cooperatives", id, { logo_id, cert });
    await audit(w, now, user, { entity: "cooperative", entity_id: id, cooperative_id: id, action: "Sửa logo, giấy chứng nhận", reason: did.join("; ") });
  });
}
/** Ảnh vườn của HTX, hiện công khai trên trang bán. */
export async function saveCoopPhoto(db: Database, user: User, wanted: string, photo: string) {
  const id = coopOf(user, wanted), now = await db.now();
  return db.write(async (w) => {
    const c = await must(w.get("cooperatives", id), "HTX");
    if (photo) await w.update("cooperatives", id, { photo_id: await savePhoto(w, now, user, "coop", id, photo) });
    else { await w.update("cooperatives", id, { photo_id: null }); if (c.photo_id) await w.remove("photos", c.photo_id); }
    await audit(w, now, user, { entity: "cooperative", entity_id: id, cooperative_id: id, action: photo ? "Đổi ảnh vườn" : "Gỡ ảnh vườn", reason: c.name });
  });
}
