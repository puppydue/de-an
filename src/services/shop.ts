/** Phần mua sắm: trang chi tiết rau, thả tim, sổ địa chỉ, hỏi đáp, dòng thời gian của đơn. */
import type { Database } from "@/data/db";
import type { SavedAddress, User } from "@/data/types";
import { addDays, vnDate } from "@/domain/dates";
import { growth, quarantineUntil } from "@/domain/forecast";
import { ORDER_STEPS } from "@/domain/order-status";
import { audit, fail, must, nameMaps, newId, notify, requireRole } from "./core";
import type { ShipTo } from "./market";
import { cleanPhone, DISTRICTS } from "./people";
import { savePhoto } from "./photos";
import { throttle } from "./accounts";

/** Điều ai cũng xem được về một loại rau. Không có tên khách, tên nông hộ hay số kg riêng của HTX. */
export async function productStory(db: Database, cropId: string) {
  const today = vnDate(await db.now());
  return db.system(async (r) => {
    const names = await nameMaps(r), coops = await r.list("cooperatives", { active: true }), batches = (await r.list("crop_batches", { crop_id: cropId, status: "growing" })).filter((b) => b.sown_on <= today && b.harvest_to >= today && coops.some((c) => c.id === b.cooperative_id)).sort((a, b) => a.harvest_from.localeCompare(b.harvest_from)), logs = await r.list("farm_logs", { batch_id: batches.map((b) => b.id) });
    const items = await r.list("preorder_items", { crop_id: cropId }), delivered = (await r.list("preorders", { id: [...new Set(items.map((i) => i.preorder_id))], status: "delivered" })), ids = new Set(delivered.map((o) => o.id)), homes = new Map((await r.list("households")).map((h) => [h.id, h]));
    const reviews = (await r.list("reviews")).filter((x) => ids.has(x.preorder_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)), questions = (await r.list("questions", { crop_id: cropId, status: "answered" })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return {
      beds: batches.map((b) => {
        const mine = logs.filter((l) => l.batch_id === b.id), sprays = mine.filter((l) => l.kind === "spray").map((l) => ({ on: l.happened_on, name: l.pesticide ?? "", days: l.quarantine_days ?? 0 })).sort((a, z) => a.on.localeCompare(z.on)), c = coops.find((x) => x.id === b.cooperative_id)!;
        return { id: b.id, coop: { id: c.id, name: c.name, address: c.address, certificate: c.certificate, photo: c.photo_id }, sownOn: b.sown_on, from: b.harvest_from, to: b.harvest_to, grown: growth(b.sown_on, b.harvest_from, today), water: mine.filter((l) => l.kind === "water").length, feed: mine.filter((l) => l.kind === "fertilize").length, notes: mine.length, lastLog: mine.map((l) => l.happened_on).sort().at(-1) ?? null, sprays, clearOn: quarantineUntil(mine.filter((l) => l.kind === "spray")) };
      }),
      homes: new Set(delivered.map((o) => o.household_id)).size, again: [...new Set(delivered.map((o) => o.household_id))].filter((h) => delivered.filter((o) => o.household_id === h).length > 1).length,
      rating: reviews.length ? { mean: reviews.reduce((s, x) => s + x.rating, 0) / reviews.length, n: reviews.length, by: [5, 4, 3, 2, 1].map((k) => reviews.filter((x) => x.rating === k).length) } : null,
      reviews: reviews.slice(0, 12).map((x) => ({ id: x.id, rating: x.rating, comment: x.comment, photo: x.photo_id, on: vnDate(x.created_at), from: homes.get(x.household_id)?.district ?? "Đà Nẵng" })),
      questions: questions.slice(0, 12).map((q) => ({ id: q.id, body: q.body, answer: q.answer!, by: q.answered_by ?? names.cooperative(q.cooperative_id ?? ""), on: vnDate(q.created_at), from: homes.get(q.household_id)?.district ?? "Đà Nẵng" })),
    };
  });
}
export type Story = Awaited<ReturnType<typeof productStory>>;
/** Điểm trung bình của mọi loại, cho thẻ rau ngoài danh sách. */
export async function ratings(db: Database): Promise<Record<string, { mean: number; n: number }>> {
  return db.system(async (r) => {
    const reviews = await r.list("reviews"), items = await r.list("preorder_items", { preorder_id: reviews.map((x) => x.preorder_id) }), out: Record<string, number[]> = {};
    for (const x of reviews) for (const c of new Set(items.filter((i) => i.preorder_id === x.preorder_id).map((i) => i.crop_id))) (out[c] ??= []).push(x.rating);
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { mean: v.reduce((a, b) => a + b, 0) / v.length, n: v.length }]));
  });
}

export async function toggleFavorite(db: Database, user: User, cropId: string): Promise<boolean> {
  requireRole(user, "household");
  return db.write(async (w) => {
    await must(w.get("crops", cropId), "loại rau");
    const h = await must(w.get("households", user.household_id!), "nhà bạn"), on = !h.favorites.includes(cropId);
    await w.update("households", h.id, { favorites: on ? [...h.favorites, cropId].slice(-50) : h.favorites.filter((x) => x !== cropId) });
    return on;
  });
}
const cleanAddress = (i: ShipTo) => {
  const name = i.name.trim().slice(0, 80) || fail("Hãy ghi tên người nhận."), address = i.address.trim().slice(0, 200);
  if (address.length < 5) fail("Hãy ghi rõ số nhà, tên đường.");
  if (!DISTRICTS.includes(i.district)) fail("Hiện chỉ giao trong Đà Nẵng.");
  return { name, phone: cleanPhone(i.phone), address, district: i.district };
};
export async function addAddress(db: Database, user: User, i: ShipTo & { label: string }) {
  requireRole(user, "household");
  const row: SavedAddress = { label: i.label.trim().slice(0, 30) || "Nơi khác", ...cleanAddress(i) };
  await db.write(async (w) => {
    const h = await must(w.get("households", user.household_id!), "nhà bạn");
    if (h.addresses.some((a) => a.label.toLowerCase() === row.label.toLowerCase())) fail(`Đã có địa chỉ tên "${row.label}".`);
    if (h.addresses.length >= 5) fail("Lưu tối đa 5 địa chỉ.");
    await w.update("households", h.id, { addresses: [...h.addresses, row] });
  });
}
export async function dropAddress(db: Database, user: User, label: string) {
  requireRole(user, "household");
  await db.write(async (w) => { const h = await must(w.get("households", user.household_id!), "nhà bạn"); await w.update("households", h.id, { addresses: h.addresses.filter((a) => a.label !== label) }); });
}
/** Địa chỉ khách chọn lúc thanh toán. Rỗng = địa chỉ nhà mình. */
export async function chosenAddress(db: Database, user: User, label: string, note: string): Promise<ShipTo | null> {
  if (!label) return null;
  const h = await db.read(user, (r) => r.get("households", user.household_id!)), a = h?.addresses.find((x) => x.label === label) ?? fail("Không thấy địa chỉ này nữa.");
  return { name: a.name, phone: a.phone, address: a.address, district: a.district, note: note.trim().slice(0, 200) || undefined };
}
export async function saveGate(db: Database, user: User, photo: string) {
  requireRole(user, "household");
  const now = await db.now(), id = user.household_id!;
  await db.write(async (w) => {
    if (photo) return w.update("households", id, { gate_photo: await savePhoto(w, now, user, "gate", id, photo) });
    for (const p of await w.list("photos", { kind: "gate", ref: id })) await w.remove("photos", p.id);
    await w.update("households", id, { gate_photo: null });
  });
}

export async function askQuestion(db: Database, user: User, cropId: string, raw: string) {
  requireRole(user, "household");
  const now = await db.now(), body = raw.replace(/\s+/g, " ").trim().slice(0, 300);
  if (body.length < 8) fail("Hãy hỏi rõ hơn một chút.");
  throttle(`hoi:${user.id}`, 5, 60);
  await db.write(async (w) => {
    const crop = await must(w.get("crops", cropId), "loại rau"), id = newId("HOI");
    await w.insert("questions", { id, crop_id: cropId, household_id: user.household_id!, body, answer: null, answered_by: null, cooperative_id: null, status: "open", created_at: now.toISOString(), answered_at: null });
    for (const c of new Set((await w.list("crop_batches", { crop_id: cropId, status: "growing" })).map((b) => b.cooperative_id))) await notify(w, now, { cooperative_id: c, kind: "question", ref: id, title: `Khách hỏi về ${crop.name.toLowerCase()}`, body, link: "/htx/hoi-dap" });
    await notify(w, now, { for_role: "coordinator", kind: "question", ref: id, title: `Khách hỏi về ${crop.name.toLowerCase()}`, body, link: "/dieu-phoi/hoi-dap" });
  });
}
export async function answerQuestion(db: Database, user: User, id: string, raw: string, hide = false) {
  requireRole(user, "manager", "coordinator");
  const now = await db.now(), answer = raw.replace(/\s+/g, " ").trim().slice(0, 500);
  if (hide) requireRole(user, "coordinator"); else if (answer.length < 2) fail("Hãy viết câu trả lời.");
  await db.write(async (w) => {
    const q = await must(w.get("questions", id), "câu hỏi"), crop = (await nameMaps(w)).crop(q.crop_id);
    if (hide) { await w.update("questions", id, { status: "hidden" }); await audit(w, now, user, { entity: "question", entity_id: id, action: "Ẩn câu hỏi", reason: answer || "Không phù hợp" }); return; }
    if (q.status !== "open") fail("Câu này đã có người trả lời.");
    const by = user.role === "manager" ? (await must(w.get("cooperatives", user.cooperative_id!), "HTX")).name : "Chợ Luống";
    await w.update("questions", id, { answer, answered_by: by, cooperative_id: user.cooperative_id, status: "answered", answered_at: now.toISOString() });
    await audit(w, now, user, { entity: "question", entity_id: id, cooperative_id: user.cooperative_id, action: "Trả lời khách", reason: `Câu hỏi về ${crop.toLowerCase()}` });
    await notify(w, now, { household_id: q.household_id, kind: "answer", ref: id, title: `${by} đã trả lời bạn`, body: answer.slice(0, 120), link: `/rau/${q.crop_id}#hoi-dap` });
  });
}

/** Từng bước của đơn kèm giờ thật, lấy từ nhật ký thay đổi. Chỉ trả giờ và tên bước, không trả tên người làm. */
export async function orderTimes(db: Database, user: User, orderId: string): Promise<Record<string, string>> {
  const o = await db.read(user, (r) => r.get("preorders", orderId));
  if (!o) return {};
  const rows = await db.system((r) => r.list("audit_logs", { entity: "preorder", entity_id: orderId })), out: Record<string, string> = { placed: o.created_at };
  if (o.paid_at) out.paid = o.paid_at;
  const { ORDER_LABEL } = await import("@/domain/order-status");
  for (const s of ORDER_STEPS) { const hit = rows.find((a) => a.action.endsWith(`→ ${ORDER_LABEL[s]}`)); if (hit) out[s] = hit.at; }
  if (o.delivered_at) out.delivered = o.delivered_at;
  return out;
}
/** Rau nhà này hay mua, để "mua lại" chỉ một chạm. */
export async function usual(db: Database, user: User) {
  const since = addDays(vnDate(await db.now()), -90);
  return db.read(user, async (r) => {
    const orders = (await r.list("preorders")).filter((o) => o.status !== "cancelled" && vnDate(o.created_at) >= since), items = await r.list("preorder_items", { preorder_id: orders.map((o) => o.id) }), by = new Map<string, number[]>();
    for (const i of items) { const k = i.substituted_for ?? i.crop_id; by.set(k, [...(by.get(k) ?? []), i.ordered_kg || i.kg]); }
    return [...by].map(([cropId, kgs]) => ({ cropId, times: kgs.length, kg: [...kgs].sort((a, b) => a - b)[Math.floor(kgs.length / 2)] })).sort((a, b) => b.times - a.times);
  });
}
