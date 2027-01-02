/** Sàn đặt trước (mục 4.2, 5, 6): xem rau, đặt, hủy, gói tuần, đánh giá. */
import type { Database, Reader, Writer } from "@/data/db";
import type { CropBatch, Household, SaleRound, User, WeeklyPlan } from "@/data/types";
import { gioNgay, grams, kgOf, roundKg, soKg, tien } from "@/domain/dates";
import { canCustomerCancel, canMove, ORDER_LABEL } from "@/domain/order-status";
import { shipFee, type ShipWay } from "@/domain/giao-hang";
import { addRefund } from "./issues";
import { audit, fail, must, nameMaps, newId, newToken, notify, requireRole, SYSTEM, type Actor } from "./core";
import { cleanPhone, DISTRICTS } from "./people";
import { savePhoto } from "./photos";
import { receiveMoney } from "./rounds";
import { getSettings } from "./settings";
import { loadSupply } from "./supply";

export interface Offer { cropId: string; name: string; pricePerKg: number; leftKg: number; from: string; to: string; cooperatives: string[]; photo: string | null }
export interface MarketRound { round: SaleRound; offers: Offer[] }

/** Màn hình chợ: chỉ có tổng số kg của đợt, không lộ số riêng từng HTX. */
export async function getMarket(db: Database): Promise<{ rounds: MarketRound[]; growing: Offer[] }> {
  const now = (await db.now()).toISOString();
  return db.system(async (r) => {
    const s = await loadSupply(r), crops = await r.list("crops", { active: true }), names = await nameMaps(r);
    const offer = (cropId: string, list: CropBatch[], leftKg: number): Offer => {
      const c = crops.find((x) => x.id === cropId)!;
      return { cropId, photo: c.photo_id, name: c.name, pricePerKg: c.price_per_kg, leftKg, from: list.map((b) => b.harvest_from).sort()[0], to: list.map((b) => b.harvest_to).sort().at(-1)!, cooperatives: [...new Set(list.map((b) => names.cooperative(b.cooperative_id)))].sort() };
    };
    const rounds = s.openRounds.filter((x) => x.open_at <= now && now < x.lock_at).map((round) => ({
      round: { ...round, match_input: null },
      offers: crops.flatMap((c) => { const list = s.batches.filter((b) => b.round?.id === round.id && b.batch.crop_id === c.id).map((b) => b.batch); return list.length ? [offer(c.id, list, s.pool(round.id, c.id).leftKg)] : []; }),
    }));
    const today = new Date(Date.parse(now) + 7 * 3600000).toISOString().slice(0, 10);
    const growing = crops.flatMap((c) => { const list = s.batches.filter((b) => !b.round && b.batch.crop_id === c.id && b.batch.harvest_to > today && b.batch.sown_on <= today && b.allocatedKg === 0).map((b) => b.batch); return list.length ? [offer(c.id, list, 0)] : []; });
    return { rounds, growing };
  });
}

export interface ShipTo { name: string; phone: string; address: string; district: string; note?: string }
export interface OrderInput { /** Trừ tiền chợ đang phải hoàn cho nhà này vào đơn mới. */ useCredit?: boolean; way?: ShipWay; slot?: string | null;  /** Giao nơi khác cho riêng đơn này. */ ship?: ShipTo | null; roundId: string; items: { cropId: string; kg: number }[]; dishIds?: string[]; suggestedDishIds?: string[]; shipNote?: string | null }
const cleanItems = (items: { cropId: string; kg: number }[]) => {
  const m = new Map<string, number>();
  for (const i of items) {
    if (!Number.isFinite(i.kg) || i.kg < 0 || i.kg > 100) fail("Số kg chưa đúng.");
    if (grams(i.kg) % 100 !== 0) fail("Số kg làm tròn tới 0,1 kg.");
    if (i.kg > 0) m.set(i.cropId, (m.get(i.cropId) ?? 0) + grams(i.kg));
  }
  if (!m.size) fail("Giỏ đang trống.");
  return [...m].map(([cropId, g]) => ({ cropId, kg: kgOf(g) }));
};

/** Một nhà không được giữ quá nhiều rau khi chưa trả tiền, để nhà khác còn chỗ. */
async function checkUnpaid(w: Writer, householdId: string, items: { kg: number }[]) {
  const max = (await getSettings(w)).maxUnpaidKg, waiting = await w.list("preorders", { household_id: householdId, status: "placed" });
  const held = (await w.list("preorder_items", { preorder_id: waiting.map((o) => o.id) })).reduce((s, i) => s + grams(i.kg), 0), now = items.reduce((s, i) => s + grams(i.kg), 0);
  if (held + now > grams(max)) fail(`Mỗi nhà giữ tối đa ${soKg(max)} khi chưa chuyển tiền${held ? `, bạn đang giữ ${soKg(kgOf(held))}. Hãy chuyển tiền đơn trước rồi đặt thêm` : ""}.`);
}

/** Phần lõi đặt hàng, luôn chạy trong một giao dịch xếp hàng nên không thể bán vượt. */
export async function insertOrder(w: Writer, now: Date, actor: Actor, householdId: string, i: OrderInput, weeklyPlanId: string | null): Promise<string> {
  const items = cleanItems(i.items), round = await must(w.get("sale_rounds", i.roundId), "đợt đặt"), t = now.toISOString(), home = await must(w.get("households", householdId), "nhà bạn");
  if (round.status !== "open" || t < round.open_at || t >= round.lock_at) fail("Đợt này đã khóa, bạn đặt đợt sau nhé.");
  const s = await loadSupply(w), names = await nameMaps(w), known = new Set((await w.list("dishes", { approved: true })).map((d) => d.id));
  for (const x of items) {
    const left = s.pool(round.id, x.cropId).leftKg;
    if (grams(x.kg) > grams(left)) fail(left > 0 ? `${names.crop(x.cropId)} chỉ còn ${soKg(left)}. Bạn giảm bớt giúp nhé.` : `${names.crop(x.cropId)} vừa hết trong đợt này.`);
  }
  const { ship } = await getSettings(w), way: ShipWay = i.way === "pickup" && ship.pickup ? "pickup" : "home", district = i.ship?.district ?? home.district, slot = i.slot && ship.slots.includes(i.slot) ? i.slot : ship.slots[0] ?? null;
  const goods = orderTotal(await Promise.all(items.map(async (x) => ({ kg: x.kg, price_per_kg: (await w.get("crops", x.cropId))!.price_per_kg })))), ship_fee = shipFee(ship, way, district, goods);
  if (!weeklyPlanId) await checkUnpaid(w, householdId, items);
  const id = newId("DON"), only = (ids?: string[]) => [...new Set(ids ?? [])].filter((d) => known.has(d)).slice(0, 20);
  await w.insert("preorders", { id, round_id: round.id, household_id: householdId, weekly_plan_id: weeklyPlanId, status: "placed", dish_ids: only(i.dishIds), suggested_dish_ids: only(i.suggestedDishIds), receipt_token: newToken(), paid_at: null, delivered_at: null, cancel_reason: null, refund_due: 0, refunded: 0, created_at: t, paid_amount: 0, ship_name: i.ship?.name ?? home.name, ship_phone: i.ship?.phone ?? home.phone, ship_address: i.ship ? `${i.ship.address}, ${i.ship.district}` : home.address ? `${home.address}, ${home.district}` : home.district, ship_note: i.ship ? i.ship.note ?? null : i.shipNote ?? home.delivery_note, ship_fee, ship_way: way, ship_slot: slot, ship_district: district, ship_lat: i.ship ? null : home.lat, ship_lng: i.ship ? null : home.lng });
  for (const x of items) {
    const crop = (await w.get("crops", x.cropId))!, left = s.pool(round.id, x.cropId).leftKg;
    await w.insert("preorder_items", { id: newId("DR"), preorder_id: id, crop_id: x.cropId, ordered_kg: x.kg, kg: x.kg, price_per_kg: crop.price_per_kg, substituted_for: null });
    await audit(w, now, actor, { entity: "preorder", entity_id: id, action: "Đặt trước", reason: `Giữ chỗ ${soKg(x.kg)} ${crop.name.toLowerCase()} trong ${round.name}${weeklyPlanId ? " (gói tuần)" : ""}`, kg_before: left, kg_after: roundKg(left - x.kg) });
  }
  if (i.useCredit) await spendCredit(w, now, householdId, id);
  return id;
}
/** Tiền chợ đang nợ nhà này (chưa có lệnh chuyển) được dùng trả cho đơn mới. */
export const creditOf = async (r: Pick<Reader, "list">, householdId: string) => { const busy = new Set((await r.list("transfers", { household_id: householdId, status: ["sending"] })).map((t) => t.preorder_id)); return (await r.list("preorders", { household_id: householdId })).filter((o) => o.refund_due > 0 && !busy.has(o.id)); };
async function spendCredit(w: Writer, now: Date, householdId: string, orderId: string) {
  const o = (await w.get("preorders", orderId))!, need = orderDue(o, await w.list("preorder_items", { preorder_id: orderId })); let left = need;
  for (const src of (await creditOf(w, householdId)).filter((x) => x.id !== orderId)) {
    const use = Math.min(left, src.refund_due); if (use <= 0) break; left -= use;
    for (const t of await w.list("transfers", { preorder_id: src.id, status: ["waiting", "failed"] })) await w.remove("transfers", t.id);
    await w.update("preorders", src.id, { refund_due: src.refund_due - use, refunded: src.refunded + use });
    await audit(w, now, SYSTEM, { entity: "preorder", entity_id: src.id, action: "Trừ tiền hoàn vào đơn mới", reason: `${tien(use)} sang đơn ${orderId}` });
    await w.insert("payments", { id: newId("TT"), preorder_id: orderId, amount: use, method: "credit", bank_ref: null, memo: `Tiền hoàn của đơn ${src.id}`, status: "matched", note: null, created_by: SYSTEM.id, created_at: now.toISOString() });
  }
  if (left < need) await receiveMoney(w, now, SYSTEM, o, need - left, "Trừ từ tiền chợ đang phải hoàn");
}
/** Báo đã giữ rau, kèm cách chuyển tiền trong email. Đơn đã đủ tiền (trừ từ tiền hoàn) thì tin "Đã nhận được tiền" lo rồi. */
async function baoDat(w: Writer, now: Date, id: string) {
  const o = (await w.get("preorders", id))!, r = (await w.get("sale_rounds", o.round_id))!; if (o.status !== "placed") return;
  await notify(w, now, { household_id: o.household_id, kind: "placed", ref: id, title: "Đã giữ rau cho nhà mình", body: `Chuyển tiền trước ${gioNgay(r.lock_at)} là chắc phần. Chưa chuyển thì đơn tự hủy, không mất gì.`, link: `/cho/don/${id}` });
}
export async function placeOrder(db: Database, user: User, i: OrderInput): Promise<string> {
  requireRole(user, "household");
  const now = await db.now();
  return db.write(async (w) => {
    const home = await must(w.get("households", user.household_id!), "nhà bạn");
    if (!home.address || !home.phone) fail("Hãy vào mục Nhà mình ghi địa chỉ và số điện thoại nhận rau trước khi đặt.");
    const id = await insertOrder(w, now, user, user.household_id!, i, null); await baoDat(w, now, id); return id;
  });
}

/** Giỏ có rau của nhiều đợt thì thành nhiều đơn, vì mỗi đợt hái và giao một ngày. Một đơn hỏng thì không đơn nào được ghi. */
export async function placeOrders(db: Database, user: User, list: OrderInput[]): Promise<string[]> {
  requireRole(user, "household");
  if (!list.length || list.length > 6) fail("Giỏ đang trống.");
  const now = await db.now();
  return db.write(async (w) => {
    const home = await must(w.get("households", user.household_id!), "nhà bạn"), ids: string[] = [];
    if (list.some((i) => !i.ship) && (!home.address || !home.phone)) fail("Hãy vào mục Nhà mình ghi địa chỉ và số điện thoại nhận rau trước khi đặt.");
    for (const i of list) { const id = await insertOrder(w, now, user, user.household_id!, i, null); await baoDat(w, now, id); ids.push(id); }
    return ids;
  });
}

export async function cancelOrder(db: Database, user: User, orderId: string) {
  requireRole(user, "household");
  const now = await db.now();
  return db.write(async (w) => {
    const o = await must(w.get("preorders", orderId), "đơn");
    if (o.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    const round = (await w.get("sale_rounds", o.round_id))!;
    if (!canCustomerCancel(o.status, round.lock_at, now)) fail(`Đơn ${ORDER_LABEL[o.status].toLowerCase()} hoặc đã qua giờ khóa, không hủy được nữa.`);
    await releaseOrder(w, now, user, orderId, "Khách hủy trước giờ khóa");
  });
}
/** Hủy đơn và trả lại số kg đã giữ. */
export async function releaseOrder(w: Writer, now: Date, actor: Actor, orderId: string, reason: string) {
  const o = (await w.get("preorders", orderId))!, items = await w.list("preorder_items", { preorder_id: orderId }), names = await nameMaps(w);
  if (!canMove(o.status, "cancelled")) fail("Đơn này không hủy được.");
  if (o.paid_at) await addRefund(w, o.id, orderDue(o, items)); else if (o.paid_amount > 0) await addRefund(w, o.id, o.paid_amount);
  await w.update("preorders", o.id, { status: "cancelled", cancel_reason: reason });
  for (const x of await w.list("order_issues", { preorder_id: o.id, status: "pending" })) await w.update("order_issues", x.id, { status: "cleared", resolved_at: now.toISOString() });
  const s = await loadSupply(w);
  for (const i of items.filter((x) => x.kg > 0)) { const left = s.pool(o.round_id, i.crop_id).leftKg; await audit(w, now, actor, { entity: "preorder", entity_id: o.id, action: "Hủy đơn, trả lại kg", reason: `${reason}; trả ${soKg(i.kg)} ${names.crop(i.crop_id).toLowerCase()}`, kg_before: roundKg(Math.max(0, left - i.kg)), kg_after: left }); }
}

/** Tạo đơn của gói tuần cho một đợt. Loại nào không đủ thì bỏ loại đó và báo khách. */
export async function orderFromPlan(w: Writer, now: Date, actor: Actor, plan: WeeklyPlan, round: SaleRound): Promise<string | null> {
  if ((await w.list("preorders", { weekly_plan_id: plan.id, round_id: round.id })).length) return null;
  const s = await loadSupply(w), names = await nameMaps(w);
  const ok = plan.items.filter((i) => grams(i.kg) <= grams(s.pool(round.id, i.crop_id).leftKg)), missing = plan.items.filter((i) => !ok.includes(i));
  if (missing.length) await notify(w, now, { household_id: plan.household_id, kind: "plan_short", ref: `${plan.id}:${round.id}`, title: `Gói tuần ${round.name} chưa đủ rau`, body: `Không giữ được ${missing.map((i) => `${soKg(i.kg)} ${names.crop(i.crop_id).toLowerCase()}`).join(", ")}. Bạn có thể vào chợ chọn rau khác.` });
  if (!ok.length) return null;
  const id = await insertOrder(w, now, actor, plan.household_id, { roundId: round.id, items: ok.map((i) => ({ cropId: i.crop_id, kg: i.kg })) }, plan.id);
  await notify(w, now, { household_id: plan.household_id, kind: "plan_order", ref: id, title: `Đã giữ rau gói tuần cho ${round.name}`, body: "Mở đơn để xem và chuyển tiền trước giờ khóa.", link: `/cho/don/${id}` });
  return id;
}
export async function savePlan(db: Database, user: User, items: { cropId: string; kg: number }[]) {
  requireRole(user, "household");
  const now = await db.now();
  return db.write(async (w) => {
    const list = cleanItems(items);
    for (const i of list) await must(w.get("crops", i.cropId), "loại rau");
    for (const p of await w.list("weekly_plans", { household_id: user.household_id!, status: "active" })) await w.update("weekly_plans", p.id, { status: "stopped" });
    const plan: WeeklyPlan = { id: newId("GT"), household_id: user.household_id!, items: list.map((i) => ({ crop_id: i.cropId, kg: i.kg })), status: "active", created_at: now.toISOString() };
    await w.insert("weekly_plans", plan);
    await audit(w, now, user, { entity: "weekly_plan", entity_id: plan.id, action: "Đặt gói tuần", reason: "Tự giữ rau mỗi khi mở đợt mới", kg_after: kgOf(list.reduce((s, i) => s + grams(i.kg), 0)) });
    return plan.id;
  });
}
export async function stopPlan(db: Database, user: User, planId: string) {
  requireRole(user, "household");
  const now = await db.now();
  return db.write(async (w) => {
    const p = await must(w.get("weekly_plans", planId), "gói tuần");
    if (p.household_id !== user.household_id) fail("Đây không phải gói của bạn.");
    await w.update("weekly_plans", p.id, { status: "stopped" });
    await audit(w, now, user, { entity: "weekly_plan", entity_id: p.id, action: "Dừng gói tuần", reason: "Khách dừng; đơn đã đặt vẫn giữ" });
  });
}
export async function saveHousehold(db: Database, user: User, i: Pick<Household, "size" | "tastes" | "avoid" | "meals_per_week" | "accepts_messages" | "name" | "district" | "address" | "phone" | "delivery_note">) {
  requireRole(user, "household");
  if (!Number.isInteger(i.size) || i.size < 1 || i.size > 20) fail("Số người từ 1 tới 20.");
  if (!Number.isInteger(i.meals_per_week) || i.meals_per_week < 1 || i.meals_per_week > 21) fail("Số bữa từ 1 tới 21.");
  const name = i.name.trim().slice(0, 80) || fail("Hãy ghi tên nhà mình."), address = (i.address ?? "").trim().slice(0, 200) || fail("Hãy ghi địa chỉ nhận rau."), phone = cleanPhone(i.phone ?? "");
  if (!DISTRICTS.includes(i.district)) fail("Hiện chỉ giao trong Đà Nẵng.");
  const tidy = (xs: string[]) => [...new Set(xs.map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
  return db.write(async (w) => {
    const was = (await w.get("households", user.household_id!))!, oldShip = was.address ? `${was.address}, ${was.district}` : was.district; // đơn giao nơi khác thì giữ nguyên
    await w.update("households", user.household_id!, { name, address, phone, district: i.district, delivery_note: (i.delivery_note ?? "").trim().slice(0, 200) || null, size: i.size, meals_per_week: i.meals_per_week, accepts_messages: i.accepts_messages, tastes: tidy(i.tastes), avoid: tidy(i.avoid) });
    await w.update("users", user.id, { name });
    // Đơn chưa giao thì đổi luôn địa chỉ trên đơn.
    for (const o of await w.list("preorders", { household_id: user.household_id!, status: ["placed", "paid", "locked", "matched", "harvesting"] })) if (o.ship_address === oldShip) await w.update("preorders", o.id, { ship_name: name, ship_phone: phone, ship_address: `${address}, ${i.district}`, ship_note: (i.delivery_note ?? "").trim().slice(0, 200) || null, ...(was.district !== i.district || was.address !== address ? { ship_district: i.district, ship_lat: null, ship_lng: null } : {}) });
    if (was.address !== address || was.district !== i.district) await w.update("households", user.household_id!, { lat: null, lng: null });
  });
}
export async function addReview(db: Database, user: User, i: { orderId: string; rating: number; comment: string; photo?: string }) {
  requireRole(user, "household");
  const now = await db.now();
  if (!Number.isInteger(i.rating) || i.rating < 1 || i.rating > 5) fail("Hãy chọn từ 1 tới 5.");
  return db.write(async (w) => {
    const o = await must(w.get("preorders", i.orderId), "đơn");
    if (o.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    if (o.status !== "delivered") fail("Nhận rau rồi mới đánh giá được.");
    if ((await w.list("reviews", { preorder_id: o.id })).length) fail("Bạn đã đánh giá đơn này.");
    const id = newId("DG"), photo_id = i.photo ? await savePhoto(w, now, user, "review", id, i.photo) : null;
    await w.insert("reviews", { id, preorder_id: o.id, household_id: o.household_id, rating: i.rating, comment: i.comment.trim().slice(0, 500) || null, photo_id, created_at: now.toISOString() });
  });
}
/** Số tiền khách phải chuyển: tiền rau cộng phí giao. */
export const orderDue = (o: { ship_fee: number }, items: { kg: number; price_per_kg: number }[]) => orderTotal(items) + o.ship_fee;
export const orderTotal = (items: { kg: number; price_per_kg: number }[]) => Math.round(items.reduce((s, i) => s + i.kg * i.price_per_kg, 0));
export const orderSummary = (items: { kg: number; crop_id: string }[], crop: (id: string) => string) => items.filter((i) => i.kg > 0).map((i) => `${soKg(i.kg)} ${crop(i.crop_id).toLowerCase()}`).join(", ") || "không còn rau";
export { tien };

/** Trang nguồn gốc sau khi quét QR. Không có tên, địa chỉ khách. */
export async function getReceipt(db: Database, token: string) {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) return null;
  return db.system(async (r: Reader) => {
    const o = (await r.list("preorders", { receipt_token: token }))[0];
    if (!o) return null;
    const round = (await r.get("sale_rounds", o.round_id))!, names = await nameMaps(r), lines = [];
    for (const a of await r.list("allocations", { preorder_id: o.id, status: "active" })) {
      const b = (await r.get("crop_batches", a.batch_id))!, f = (await r.get("farmers", a.farmer_id))!;
      const sprays = (await r.list("farm_logs", { batch_id: b.id, kind: "spray" })).map((l) => ({ on: l.happened_on, name: l.pesticide!, days: l.quarantine_days! }));
      lines.push({ id: a.id, crop: names.crop(a.crop_id), cropId: a.crop_id, photo: (await r.get("crops", a.crop_id))?.photo_id ?? null, kg: a.actual_kg ?? a.kg, cooperative: names.cooperative(a.cooperative_id), farmer: f.name, sownOn: b.sown_on, harvestOn: round.harvest_on, harvested: a.actual_kg !== null, quarantineUntil: b.quarantine_until, sprays });
    }
    return { orderId: o.id, householdId: o.household_id, status: o.status, round: { name: round.name, deliver_on: round.deliver_on }, lines };
  });
}
