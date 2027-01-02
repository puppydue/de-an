/** Giao hàng: lập chuyến, chia người giao, người giao báo từng chặng, khách theo dõi, nối Ahamove. Mọi thay đổi đều ghi lại. */
import { randomBytes } from "node:crypto";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { Courier, Preorder, Shipment, User } from "@/data/types";
import { gioNgay, soKg, tien } from "@/domain/dates";
import { nextTry } from "@/domain/tu-chay";
import { assignStops, canShip, FAIL_REASONS, kmChimBay, laDiem, phutToi, readAhamove, SHIP_LABEL, type AhaNews, type Diem, type ShipStatus } from "@/domain/giao-hang";
import { ahaCancel, ahaCreate, ahaDetail, AhaError, ahaEstimate, getAha, type AhaPoint } from "./ahamove";
import { AppError, audit, fail, must, nameMaps, newId, newToken, notify, requireRole, SYSTEM, type Actor } from "./core";
import { addRefund } from "./issues";
import { orderDue } from "./market";
import { cleanPhone, DISTRICTS } from "./people";
import { savePhoto } from "./photos";
import { finishRound, move } from "./rounds";
import { getSecrets, getSettings, saveSecrets } from "./settings";

const LIVE: ShipStatus[] = ["waiting", "picked", "moving", "failed"];
async function event(w: Writer, now: Date, s: Pick<Shipment, "id" | "household_id">, actor: Actor, status: string, note: string) {
  await w.insert("shipment_events", { id: newId("CH"), shipment_id: s.id, household_id: s.household_id, status, note, by_name: actor.role === "household" ? "Khách" : actor.name, created_at: now.toISOString() });
}
/** Đổi trạng thái chuyến. Giao xong thì đơn cũng xong. */
async function step(w: Writer, now: Date, actor: Actor, s: Shipment, to: ShipStatus, note: string, more: Partial<Shipment> = {}, force = false) {
  if (!force && !canShip(s.status, to)) fail(`Giỏ này đang ở bước "${SHIP_LABEL[s.status]}", không chuyển sang "${SHIP_LABEL[to]}" được.`);
  const t = now.toISOString(), link = `/cho/don/${s.preorder_id}`;
  await w.update("shipments", s.id, { status: to, updated_at: t, ...(to === "delivered" ? { delivered_at: t, fail_reason: null } : {}), ...(to === "failed" ? { next_at: nextTry(now) } : to === "moving" || to === "picked" ? { next_at: null } : {}), ...more });
  await event(w, now, s, actor, to, note);
  await audit(w, now, actor, { entity: "shipment", entity_id: s.id, action: `Giao hàng: ${SHIP_LABEL[to]}`, reason: `Đơn ${s.preorder_id}. ${note}` });
  if (to === "moving") await notify(w, now, { household_id: s.household_id, kind: "ship_moving", ref: `${s.id}:${s.tries}`, link, title: "Người giao đang tới nhà bạn", body: "Mở đơn để xem đang ở đâu." });
  if (to === "failed") { await notify(w, now, { household_id: s.household_id, kind: "ship_failed", ref: `${s.id}:${s.tries}`, link, title: "Chưa giao được rau", body: s.tries < GIA_DINH.shipTries ? `${note}. Máy hẹn giao lại lúc ${gioNgay(nextTry(now))}. Đổi giờ thì gọi người giao.` : `${note}. Đã thử ${s.tries} lần nên đơn sẽ trả về.` }); }
  if (to === "delivered") {
    const o = (await w.get("preorders", s.preorder_id))!;
    if (o.status === "delivering") { await move(w, now, actor, o, "delivered", note, { delivered_at: t }); await notify(w, now, { household_id: s.household_id, kind: "ship_done", ref: s.id, link, title: "Rau đã giao tới", body: "Chưa nhận được hoặc rau có vấn đề thì báo chợ ngay trong đơn." }); await finishRound(w, now, o.round_id); }
  }
}

/** Đơn nào đang giao mà chưa có chuyến thì lập chuyến, rồi chia người giao nếu đã bật. */
export async function makeShipments(w: Writer, now: Date, actor: Actor): Promise<number> {
  const { ship } = await getSettings(w), have = new Set((await w.list("shipments")).map((s) => s.preorder_id)), t = now.toISOString();
  const orders = (await w.list("preorders", { status: "delivering" })).filter((o) => !have.has(o.id)).sort((a, b) => (a.ship_district ?? "").localeCompare(b.ship_district ?? "", "vi") || (a.ship_address ?? "").localeCompare(b.ship_address ?? "", "vi", { numeric: true }));
  for (const [i, o] of orders.entries()) {
    const s: Shipment = { id: newId("GH"), preorder_id: o.id, round_id: o.round_id, household_id: o.household_id, carrier: o.ship_way === "pickup" ? "pickup" : ship.carrier, courier_id: null, status: "waiting", stop: i + 1, tries: 1, carrier_ref: null, carrier_name: null, carrier_phone: null, carrier_fee: null, carrier_error: null, tracking_url: null, proof_photo: null, fail_reason: null, created_at: t, updated_at: t, delivered_at: null, assigned_at: null, next_at: null, passed: [] };
    await w.insert("shipments", s);
    await event(w, now, s, actor, "waiting", s.carrier === "pickup" ? `Rau đã có ở ${ship.hub.name}, bạn tới lấy` : `Rau đã gom về ${ship.hub.name}`);
  }
  if (orders.length && ship.autoAssign) await share(w, now, SYSTEM);
  return orders.length;
}
/** Chia giỏ: người của HTX chỉ nhận giỏ có rau của HTX mình và được ưu tiên; người của chợ nhận giỏ nào cũng được. Ai đã để quá giờ thì không chia lại. */
async function share(w: Writer, now: Date, actor: Actor): Promise<number> {
  const couriers = await w.list("couriers", { active: true }), live = await w.list("shipments", { status: LIVE, carrier: "own" }), todo = live.filter((s) => !s.courier_id && s.status === "waiting"), orders = new Map((await w.list("preorders", { id: todo.map((s) => s.preorder_id) })).map((o) => [o.id, o])), coops = new Map<string, Set<string>>();
  for (const a of await w.list("allocations", { preorder_id: [...orders.keys()], status: "active" })) coops.set(a.preorder_id, (coops.get(a.preorder_id) ?? new Set()).add(a.cooperative_id));
  const load = new Map(couriers.map((c) => [c.id, live.filter((s) => s.courier_id === c.id).length])), group = Map.groupBy(todo, (s) => { const free = couriers.filter((c) => !s.passed.includes(c.id)), own = free.filter((c) => c.cooperative_id && coops.get(s.preorder_id)?.has(c.cooperative_id)); return (own.length ? own : free.filter((c) => !c.cooperative_id)).map((c) => c.id).sort().join(","); }); let n = 0;
  for (const [ids, list] of group) {
    const can = couriers.filter((c) => ids.split(",").includes(c.id)), plan = assignStops(list.map((s) => ({ id: s.id, district: orders.get(s.preorder_id)?.ship_district ?? "" })), can.map((c) => ({ id: c.id, districts: c.districts, load: load.get(c.id) ?? 0 })));
    for (const s of list) if (plan[s.id]) { load.set(plan[s.id], (load.get(plan[s.id]) ?? 0) + 1); n++; await give(w, now, actor, s, couriers.find((c) => c.id === plan[s.id])!); }
  }
  return n;
}
async function give(w: Writer, now: Date, actor: Actor, s: Shipment, c: Courier) {
  await w.update("shipments", s.id, { courier_id: c.id, carrier: "own", updated_at: now.toISOString(), assigned_at: now.toISOString() });
  await event(w, now, s, actor, "assigned", `Giao cho ${c.name}`);
  await audit(w, now, actor, { entity: "shipment", entity_id: s.id, action: "Chia người giao", reason: `Đơn ${s.preorder_id} cho ${c.name}` });
}
/** Khách hoặc điều phối xác nhận đơn đã nhận thì chuyến cũng khép lại. */
export async function closeShipment(w: Writer, now: Date, actor: Actor, orderId: string) {
  const s = (await w.list("shipments", { preorder_id: orderId }))[0];
  if (s && LIVE.includes(s.status)) await step(w, now, actor, s, "delivered", actor.role === "household" ? "Khách xác nhận đã nhận" : "Điều phối xác nhận đã giao", {}, true);
}

// ----- Điều phối -----
export async function shareAll(db: Database, user: User) { requireRole(user, "coordinator"); const now = await db.now(); return db.write(async (w) => { await makeShipments(w, now, user); return share(w, now, user); }); }
export async function saveCourier(db: Database, user: User, i: { id?: string; name: string; phone: string; districts: string[]; active: boolean }) {
  requireRole(user, "coordinator", "manager");
  const now = await db.now(), coop = user.role === "manager" ? user.cooperative_id : null, name = i.name.trim().slice(0, 60) || fail("Hãy ghi tên người giao."), phone = cleanPhone(i.phone), districts = i.districts.filter((d) => DISTRICTS.includes(d));
  return db.write(async (w) => {
    if (i.id) {
      const c = await must(w.get("couriers", i.id), "người giao"); if (coop && c.cooperative_id !== coop) fail("Bạn không có quyền với dữ liệu này.");
      if (!i.active) for (const s of await w.list("shipments", { courier_id: c.id, status: "waiting" })) await w.update("shipments", s.id, { courier_id: null });
      await w.update("couriers", c.id, { name, phone, districts, active: i.active, pending: false, ...(i.active ? {} : { token: newToken(), lat: null, lng: null }) });
      await audit(w, now, user, { entity: "courier", entity_id: c.id, cooperative_id: c.cooperative_id, action: c.pending ? "Nhận người giao" : i.active ? "Sửa người giao" : "Cho người giao nghỉ", reason: i.active ? `Khu: ${districts.join(", ") || "mọi khu"}` : "Đường dẫn cũ hết dùng được" });
      return c.id;
    }
    const id = newId("NG"); await w.insert("couriers", { id, name, phone, districts, active: true, token: newToken(), lat: null, lng: null, seen_at: null, created_at: now.toISOString(), cooperative_id: coop, pending: false });
    await audit(w, now, user, { entity: "courier", entity_id: id, cooperative_id: coop, action: "Thêm người giao", reason: `Khu: ${districts.join(", ") || "mọi khu"}` });
    return id;
  });
}
/** Người muốn giao rau tự đăng ký, chọn HTX quen biết mình. HTX nhận thì mới được chia giỏ, vì người giao thấy địa chỉ khách. */
export async function joinCourier(db: Database, i: { name: string; phone: string; districts: string[]; coopId: string; ok: boolean }) {
  const now = await db.now(), name = i.name.trim().slice(0, 60) || fail("Hãy ghi tên của bạn."), phone = cleanPhone(i.phone), districts = i.districts.filter((d) => DISTRICTS.includes(d));
  if (!districts.length) fail("Hãy chọn ít nhất một khu bạn chạy được."); if (!i.ok) fail("Bạn cần đồng ý giữ kín địa chỉ của khách.");
  await db.write(async (w) => {
    const c = await must(w.get("cooperatives", i.coopId), "hợp tác xã"); if (!c.active) fail("HTX này đang nghỉ."); if ((await w.list("couriers", { phone })).some((x) => x.active || x.pending)) fail("Số này đã đăng ký rồi.");
    const id = newId("NG"); await w.insert("couriers", { id, name, phone, districts, active: false, token: newToken(), lat: null, lng: null, seen_at: null, created_at: now.toISOString(), cooperative_id: c.id, pending: true });
    await audit(w, now, { id, name }, { entity: "courier", entity_id: id, cooperative_id: c.id, action: "Xin làm người giao", reason: `Khu: ${districts.join(", ")}` });
    await notify(w, now, { cooperative_id: c.id, kind: "courier_join", ref: id, title: `${name} xin giao rau cho HTX`, body: "Gọi hỏi rồi bấm Nhận.", link: "/htx/giao" });
  });
}
/** to: mã người giao, hoặc "ahamove". */
export async function assignShipment(db: Database, user: User, id: string, to: string) {
  requireRole(user, "coordinator", "manager");
  const now = await db.now();
  if (to === "ahamove" && !(await getAha(db))) fail("Chưa điền khóa Ahamove trong mục Kết nối.");
  return db.write(async (w) => {
    const s = await must(w.get("shipments", id), "chuyến giao");
    if (user.role === "manager" && !(await w.list("allocations", { preorder_id: s.preorder_id, cooperative_id: user.cooperative_id!, status: "active" })).length) fail("Bạn không có quyền với dữ liệu này.");
    if (!["waiting", "failed"].includes(s.status)) fail("Giỏ đã lên đường, không đổi người giao được.");
    if (s.carrier_ref) fail("Giỏ đang có tài xế Ahamove. Hãy hủy chuyến đó trước.");
    if (s.status === "failed") await step(w, now, user, s, "waiting", "Giao lại lần nữa", { tries: s.tries + 1, fail_reason: null });
    if (to === "ahamove") { await w.update("shipments", s.id, { carrier: "ahamove", courier_id: null, carrier_error: null, updated_at: now.toISOString() }); await event(w, now, s, user, "assigned", "Gọi tài xế Ahamove"); await audit(w, now, user, { entity: "shipment", entity_id: s.id, action: "Chuyển cho Ahamove", reason: `Đơn ${s.preorder_id}` }); return; }
    const c = await must(w.get("couriers", to), "người giao"); if (!c.active) fail("Người này đang nghỉ."); if (user.role === "manager" && c.cooperative_id !== user.cooperative_id) fail("Hãy chọn người của HTX mình.");
    await give(w, now, user, s, c);
  });
}
/** Không giao được nữa: trả giỏ về chợ, hủy đơn. Hoàn tiền rau hay không: điều phối chọn; máy làm thì hoàn tiền rau, giữ phí giao. */
export async function returnShipment(db: Database, user: User, id: string, refund: boolean) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => giveBack(w, now, user, await must(w.get("shipments", id), "chuyến giao"), refund ? "all" : "none"));
}
async function giveBack(w: Writer, now: Date, actor: Actor, s: Shipment, refund: "all" | "goods" | "none") {
  const o = (await w.get("preorders", s.preorder_id))!, why = s.fail_reason ?? "Không giao được";
  await step(w, now, actor, s, "returned", refund === "none" ? `${why}. Không hoàn tiền` : refund === "all" ? `${why}. Chợ hoàn tiền` : `${why}. Hoàn tiền rau, không hoàn phí giao`);
  if (refund !== "none") await addRefund(w, o.id, Math.max(0, orderDue(refund === "all" ? o : { ship_fee: 0 }, await w.list("preorder_items", { preorder_id: o.id })) - o.refund_due - o.refunded));
  await move(w, now, actor, o, "cancelled", why, { cancel_reason: `Không giao được: ${why.toLowerCase()}` });
  await notify(w, now, { household_id: s.household_id, kind: "ship_returned", ref: s.id, link: `/cho/don/${o.id}`, title: "Đơn không giao được", body: refund === "none" ? "Bạn cần hỏi thêm thì gọi số của chợ." : "Chợ sẽ hoàn tiền cho bạn." });
  await finishRound(w, now, o.round_id);
}
export async function cancelAhamove(db: Database, user: User, id: string) {
  requireRole(user, "coordinator");
  const now = await db.now(), s = await must(db.system((r) => r.get("shipments", id)), "chuyến giao"), k = (await getAha(db)) ?? fail("Chưa điền khóa Ahamove.");
  if (!s.carrier_ref) fail("Giỏ này chưa có chuyến Ahamove.");
  try { await ahaCancel(db, k, s.carrier_ref!, "Chợ đổi cách giao"); } catch (e) { fail((e as Error).message); }
  await db.write((w) => applyNews(w, now, { ref: s.carrier_ref!, status: "waiting", note: "Chợ hủy chuyến Ahamove", driver: null, phone: null, fee: null, link: null }));
}

// ----- Người giao, vào bằng đường dẫn riêng -----
const byToken = async (r: Reader, token: string) => (/^[A-Za-z0-9_-]{16,60}$/.test(token) ? (await r.list("couriers", { token, active: true }))[0] ?? null : null);
export async function courierView(db: Database, token: string) {
  return db.system(async (r) => {
    const c = await byToken(r, token); if (!c) return null;
    const s = await getSettings(r), names = await nameMaps(r), day = (await db.now()).getTime() - 14 * 3600_000, mine = (await r.list("shipments", { courier_id: c.id })).filter((x) => LIVE.includes(x.status) || Date.parse(x.updated_at) > day).sort((a, b) => a.stop - b.stop), orders = new Map((await r.list("preorders", { id: mine.map((x) => x.preorder_id) })).map((o) => [o.id, o])), items = await r.list("preorder_items", { preorder_id: [...orders.keys()] }), homes = new Map((await r.list("households", { id: mine.map((x) => x.household_id) })).map((h) => [h.id, h]));
    return { id: c.id, name: c.name, hub: s.ship.hub, hotline: s.hotline, stops: mine.map((x) => { const o = orders.get(x.preorder_id)!, live = LIVE.includes(x.status), h = homes.get(x.household_id); return { id: x.id, order: o.id, status: x.status, reason: x.fail_reason, slot: o.ship_slot, district: o.ship_district ?? "", 
      // Giao xong thì không còn hiện tên, số điện thoại, địa chỉ khách.
      name: live ? o.ship_name ?? "" : "Đã xong", phone: live ? o.ship_phone : null, address: live ? o.ship_address ?? "" : o.ship_district ?? "", note: live ? o.ship_note : null, at: live && o.ship_lat && o.ship_lng ? { lat: o.ship_lat, lng: o.ship_lng } : null, gate: live && !!h?.gate_photo && !!h.address && !!o.ship_address?.includes(h.address), items: items.filter((i) => i.preorder_id === o.id && i.kg > 0).map((i) => `${soKg(i.kg)} ${names.crop(i.crop_id).toLowerCase()}`) }; }) };
  });
}
export type CourierView = NonNullable<Awaited<ReturnType<typeof courierView>>>;
export async function gateForCourier(db: Database, token: string, shipment: string) {
  return db.system(async (r) => { const c = await byToken(r, token), s = c && (await r.get("shipments", shipment)); if (!s || s.courier_id !== c!.id || !LIVE.includes(s.status)) return null; const h = await r.get("households", s.household_id); return h?.gate_photo ? r.get("photos", h.gate_photo) : null; });
}
export async function courierAct(db: Database, token: string, i: { id: string; act: string; reason?: string; photo?: string }): Promise<string> {
  const now = await db.now();
  return db.write(async (w) => {
    const c = (await byToken(w, token)) ?? fail("Đường dẫn này hết dùng được. Hãy hỏi lại chợ."), me: Actor = { id: c.id, name: c.name };
    if (i.act === "lay-het") { const all = await w.list("shipments", { courier_id: c.id, status: "waiting" }); if (!all.length) fail("Không còn giỏ nào chờ lấy."); for (const s of all) await step(w, now, me, s, "picked", `${c.name} đã lấy giỏ`); return `Đã lấy ${all.length} giỏ.`; }
    const s = await must(w.get("shipments", i.id), "giỏ này"); if (s.courier_id !== c.id) fail("Giỏ này không phải của bạn.");
    if (i.act === "lay") { await step(w, now, me, s, "picked", `${c.name} đã lấy giỏ`); return "Đã lấy giỏ."; }
    if (i.act === "di") { for (const x of await w.list("shipments", { courier_id: c.id, status: "moving" })) if (x.id !== s.id) await step(w, now, me, x, "picked", "Người giao ghé nhà khác trước"); await step(w, now, me, s, "moving", `${c.name} đang tới`, { fail_reason: null, tries: s.status === "failed" ? s.tries + 1 : s.tries }); return "Đã báo khách là bạn đang tới."; }
    if (i.act === "xong") { const proof_photo = i.photo ? await savePhoto(w, now, { id: c.id }, "proof", s.id, i.photo) : null; await step(w, now, me, s, "delivered", `${c.name} đã giao${proof_photo ? ", có ảnh" : ""}`, { proof_photo }); if (!(await w.list("shipments", { courier_id: c.id, status: LIVE })).length) await w.update("couriers", c.id, { lat: null, lng: null }); return "Đã giao xong giỏ này."; }
    if (i.act === "hong") { const why = (FAIL_REASONS as readonly string[]).includes(i.reason ?? "") ? i.reason! : fail("Hãy chọn lý do."); await step(w, now, me, s, "failed", why, { fail_reason: why }); return "Đã báo cho chợ."; }
    return fail("Không rõ việc cần làm.");
  });
}
/** Chỉ nhớ một điểm cuối cùng, và chỉ khi đang cầm giỏ. */
export async function courierAt(db: Database, token: string, p: { lat: unknown; lng: unknown }): Promise<boolean> {
  if (!laDiem(p)) return false; const now = await db.now(), { lat, lng } = p;
  return db.write(async (w) => { const c = await byToken(w, token); if (!c || !(await w.list("shipments", { courier_id: c.id, status: ["picked", "moving"] })).length) return false; await w.update("couriers", c.id, { lat, lng, seen_at: now.toISOString() }); return true; });
}

// ----- Khách theo dõi -----
const DI = 6 * 60_000;
export async function trackOrder(db: Database, user: User, orderId: string) {
  const now = await db.now(), mine = await db.read(user, async (r) => { const o = await r.get("preorders", orderId), s = (await r.list("shipments", { preorder_id: orderId }))[0]; return o && s ? { o, s, events: (await r.list("shipment_events", { shipment_id: s.id })).sort((a, b) => a.created_at.localeCompare(b.created_at)) } : null; });
  if (!mine) return null;
  const { o, s, events } = mine, { ship } = await db.system(getSettings), c = s.courier_id ? await db.system((r) => r.get("couriers", s.courier_id!)) : null, near = GIA_DINH.districtAt[o.ship_district ?? ""], home: Diem | null = o.ship_lat && o.ship_lng ? { lat: o.ship_lat, lng: o.ship_lng } : near ? { lat: near[0], lng: near[1] } : null, hub = laDiem(ship.hub) ? { lat: ship.hub.lat, lng: ship.hub.lng } : null;
  const onRoad = s.status === "picked" || s.status === "moving"; let xe: Diem | null = null, fake = false;
  if (onRoad && c && laDiem(c) && c.seen_at && now.getTime() - Date.parse(c.seen_at) < 15 * 60_000) xe = { lat: c.lat, lng: c.lng };
  // Bản xem thử không có người giao thật: cho xe chạy đều từ điểm gom tới nhà trong 6 phút.
  else if (onRoad && db.mode === "demo" && hub && home) { const t = s.status === "moving" ? Math.min(0.96, (now.getTime() - Date.parse(s.updated_at)) / DI) : 0.03; xe = { lat: hub.lat + (home.lat - hub.lat) * t, lng: hub.lng + (home.lng - hub.lng) * t }; fake = true; }
  const before = onRoad && c ? (await db.system((r) => r.list("shipments", { courier_id: c.id, status: ["picked", "moving"] }))).filter((x) => x.id !== s.id && (x.status === "moving" || x.stop < s.stop)).length : 0, turn = s.status === "moving" ? 0 : before;
  return { id: s.id, status: s.status, carrier: s.carrier, way: o.ship_way, slot: o.ship_slot, reason: s.fail_reason, hub: { name: ship.hub.name, address: ship.hub.address, at: hub }, home, exact: !!o.ship_lat, xe, fake, before: turn, minutes: xe && home ? phutToi(kmChimBay(xe, home), turn) : null, link: s.tracking_url, driver: onRoad || s.carrier === "ahamove" ? { name: c?.name ?? s.carrier_name, phone: c?.phone ?? s.carrier_phone } : null, proof: s.proof_photo, events: events.map((e) => ({ id: e.id, status: e.status, note: e.note, at: e.created_at })) };
}
export type Tracking = NonNullable<Awaited<ReturnType<typeof trackOrder>>>;
export async function pinHome(db: Database, user: User, p: { lat: unknown; lng: unknown } | null) {
  requireRole(user, "household");
  if (p && (!laDiem(p) || kmChimBay(p, { lat: 16.05, lng: 108.2 }) > 60)) fail("Vị trí này không ở Đà Nẵng. Hãy bấm lúc bạn đang ở nhà.");
  const at = p ? { lat: p.lat as number, lng: p.lng as number } : { lat: null, lng: null };
  return db.write(async (w) => {
    const h = (await w.get("households", user.household_id!))!, addr = h.address ? `${h.address}, ${h.district}` : h.district;
    await w.update("households", h.id, at);
    for (const o of await w.list("preorders", { household_id: h.id, status: ["placed", "paid", "locked", "matched", "harvesting", "delivering"] })) if (o.ship_address === addr) await w.update("preorders", o.id, { ship_lat: at.lat, ship_lng: at.lng });
  });
}

// ----- Ahamove -----
async function applyNews(w: Writer, now: Date, n: AhaNews): Promise<boolean> {
  const s = (await w.list("shipments", { carrier_ref: n.ref }))[0]; if (!s || s.status === "delivered" || s.status === "returned") return false;
  const more: Partial<Shipment> = { ...(n.driver ? { carrier_name: n.driver } : {}), ...(n.phone ? { carrier_phone: `+${n.phone.replace(/^\+/, "")}` } : {}), ...(n.fee ? { carrier_fee: n.fee } : {}), ...(n.link ? { tracking_url: n.link } : {}) }, aha: Actor = { id: "ahamove", name: "Ahamove" };
  if (n.status === "waiting") { const gone: Partial<Shipment> = { carrier_ref: null, carrier_name: null, carrier_phone: null, tracking_url: null, carrier_error: n.note }; if (s.status === "waiting") { await w.update("shipments", s.id, gone); await event(w, now, s, aha, "waiting", n.note); await audit(w, now, aha, { entity: "shipment", entity_id: s.id, action: "Chuyến Ahamove bị hủy", reason: `Đơn ${s.preorder_id}. ${n.note}` }); } else await step(w, now, aha, s, "waiting", n.note, gone, true); await notify(w, now, { for_role: "coordinator", kind: "aha_cancel", ref: n.ref, link: "/dieu-phoi/giao", title: "Chuyến Ahamove bị hủy", body: `Đơn ${s.preorder_id} cần người giao khác.` }); return true; }
  if (n.status && n.status !== s.status) await step(w, now, aha, s, n.status, n.note, { ...more, ...(n.status === "failed" ? { fail_reason: n.note } : {}) }, true);
  else { await w.update("shipments", s.id, more); const last = (await w.list("shipment_events", { shipment_id: s.id })).sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1); if (!n.status && last?.note !== n.note) await event(w, now, s, aha, s.status, n.note); }
  return true;
}
export async function ahamoveNews(db: Database, n: AhaNews) { const now = await db.now(); return db.write((w) => applyNews(w, now, n)); }
const hubPoint = (h: { name: string; address: string; lat: number | null; lng: number | null }, hotline: string): AhaPoint => ({ address: `${h.address}, Đà Nẵng, Việt Nam`, name: h.name, mobile: hotline, lat: h.lat, lng: h.lng });
const homePoint = (o: Preorder): AhaPoint => ({ address: `${o.ship_address}, Đà Nẵng, Việt Nam`, name: o.ship_name ?? "Khách", mobile: o.ship_phone ?? "", lat: o.ship_lat, lng: o.ship_lng, remarks: o.ship_note ?? undefined, tracking_number: o.id });
/** Gọi tài xế cho giỏ đang chờ. Gọi hỏng thì dừng ở đó chờ người xem, không tự gọi lại, để không lỡ tạo hai chuyến tính tiền hai lần. */
export async function callAhamove(db: Database): Promise<{ called: number; failed: number }> {
  const k = await getAha(db), out = { called: 0, failed: 0 }; if (!k) return out;
  const x = await db.system(async (r) => { const s = await getSettings(r), names = await nameMaps(r); return { s, names, todo: (await r.list("shipments", { carrier: "ahamove", status: "waiting" })).filter((y) => !y.carrier_ref && !y.carrier_error) }; });
  for (const y of x.todo.slice(0, 20)) {
    const now = await db.now(), mine = await db.write(async (w) => { const s = (await w.get("shipments", y.id))!; if (s.carrier_ref || s.carrier_error || s.status !== "waiting") return null; await w.update("shipments", s.id, { carrier_error: "Đang gọi Ahamove, chưa biết kết quả. Hãy xem trong ứng dụng Ahamove trước khi gọi lại." }); const o = (await w.get("preorders", s.preorder_id))!; return { o, items: (await w.list("preorder_items", { preorder_id: o.id })).filter((i) => i.kg > 0) }; });
    if (!mine) continue;
    try {
      const r = await ahaCreate(db, k, [hubPoint(x.s.ship.hub, x.s.hotline || k.mobile), homePoint(mine.o)], mine.items.map((i) => ({ _id: i.id, num: 1, name: `${x.names.crop(i.crop_id)} ${soKg(i.kg)}`, price: Math.round(i.kg * i.price_per_kg) })), `Rau tươi, đơn ${mine.o.id}${mine.o.ship_slot ? `, nhận ${mine.o.ship_slot}` : ""}`);
      await db.write(async (w) => { await w.update("shipments", y.id, { carrier_ref: r.ref, tracking_url: r.link, carrier_fee: r.fee, carrier_error: null, updated_at: now.toISOString() }); await event(w, now, y, SYSTEM, "waiting", "Ahamove đang tìm tài xế"); await audit(w, now, SYSTEM, { entity: "shipment", entity_id: y.id, action: "Gọi Ahamove", reason: `Đơn ${y.preorder_id}, mã chuyến ${r.ref}${r.fee ? `, phí ${tien(r.fee)}` : ""}` }); }); out.called++;
    } catch (e) {
      const unsure = !(e instanceof AhaError) || e.unsure, text = `${(e as Error).message}${unsure ? " Không chắc chuyến đã tạo chưa, hãy xem trong ứng dụng Ahamove trước khi gọi lại." : ""}`.slice(0, 300); out.failed++;
      await db.write(async (w) => { await w.update("shipments", y.id, { carrier_error: text }); await notify(w, now, { for_role: "coordinator", kind: "aha_error", ref: `${y.id}:${y.tries}`, link: "/dieu-phoi/giao", title: "Chưa gọi được Ahamove", body: `Đơn ${y.preorder_id}. ${text}` }); });
    }
  }
  return out;
}
/** Mỗi phút: đổi người giao để quá giờ, giao lại giỏ tới hẹn, trả về giỏ đã thử đủ lần, báo HTX khi không có ai giao. */
async function tendShipments(w: Writer, now: Date, aha: boolean) {
  const t = now.toISOString(), settings = await getSettings(w), couriers = await w.list("couriers", { active: true }), out = { swapped: 0, again: 0, returned: 0 }; if (!settings.ship.autoAssign) return out;
  for (const s of await w.list("shipments", { carrier: "own", status: ["waiting", "failed"] })) {
    if (s.status === "failed") {
      if (!s.next_at || s.next_at > t) continue;
      if (s.tries >= GIA_DINH.shipTries) { await giveBack(w, now, SYSTEM, s, "goods"); out.returned++; continue; }
      await step(w, now, SYSTEM, s, "waiting", "Tới giờ hẹn, giao lại", { tries: s.tries + 1, fail_reason: null, next_at: null, ...(s.courier_id && couriers.some((c) => c.id === s.courier_id) ? { assigned_at: t } : { courier_id: null }) }); out.again++; continue;
    }
    // Chỉ đổi khi còn người khác nhận được; nếu không thì để nguyên, đổi cũng vô ích.
    const late = s.courier_id && s.assigned_at && now.getTime() - Date.parse(s.assigned_at) > GIA_DINH.courierWaitMinutes * 60000, left = couriers.filter((c) => c.id !== s.courier_id && !s.passed.includes(c.id) && !c.cooperative_id);
    if (late && left.length) { await w.update("shipments", s.id, { courier_id: null, passed: [...s.passed, s.courier_id!], assigned_at: null }); await event(w, now, s, SYSTEM, "assigned", "Đổi người giao vì chưa ai tới lấy"); await audit(w, now, SYSTEM, { entity: "shipment", entity_id: s.id, action: "Đổi người giao", reason: `Quá ${GIA_DINH.courierWaitMinutes} phút chưa tới lấy` }); out.swapped++; }
  }
  await share(w, now, SYSTEM);
  for (const s of (await w.list("shipments", { carrier: "own", status: "waiting" })).filter((x) => !x.courier_id)) {
    if (aha && !s.carrier_error) { await w.update("shipments", s.id, { carrier: "ahamove", updated_at: t }); await event(w, now, s, SYSTEM, "assigned", "Chuyển cho tài xế Ahamove"); continue; }
    for (const c of new Set((await w.list("allocations", { preorder_id: s.preorder_id, status: "active" })).map((a) => a.cooperative_id))) await notify(w, now, { cooperative_id: c, kind: "no_courier", ref: s.id, title: "Có giỏ chưa ai giao", body: `Đơn ${s.preorder_id}. Thêm người giao của HTX là máy tự chia.`, link: "/htx/giao" });
  }
  // Ahamove từ chối rõ ràng thì giao bằng người quen; không chắc đã tạo chuyến hay chưa thì để người xem.
  for (const s of (await w.list("shipments", { carrier: "ahamove", status: "waiting" })).filter((x) => x.carrier_error && !x.carrier_ref && !/Không chắc|chưa biết kết quả/.test(x.carrier_error))) if (couriers.length) await w.update("shipments", s.id, { carrier: "own", updated_at: t });
  return out;
}
/** Mỗi phút hỏi Ahamove các chuyến chưa xong. Có khai webhook thì tin tới nhanh hơn, không khai vẫn đủ. */
export async function askAhamove(db: Database): Promise<number> {
  const k = await getAha(db); if (!k) return 0; let n = 0;
  const live = (await db.system((r) => r.list("shipments", { carrier: "ahamove" }))).filter((s) => s.carrier_ref && !["delivered", "returned"].includes(s.status));
  for (const s of live.slice(0, 30)) try { const x = readAhamove(await ahaDetail(db, k, s.carrier_ref!)); if (x && x.ref === s.carrier_ref && await ahamoveNews(db, x)) n++; } catch { /* phút sau hỏi lại */ }
  return n;
}
export async function shipJob(db: Database) { const now = await db.now(), aha = !!(await getAha(db)), made = await db.write((w) => makeShipments(w, now, SYSTEM)), tend = await db.write((w) => tendShipments(w, now, aha)); const asked = await askAhamove(db); return { made, ...tend, asked, ...(await callAhamove(db)) }; }
export async function saveAha(db: Database, user: User, i: { apiKey: string; mobile: string; env: string }) {
  requireRole(user, "coordinator"); const now = await db.now(), key = i.apiKey.trim(), old = (await getSecrets(db)).aha;
  if (!key && !old?.apiKey) fail("Hãy dán khóa API của Ahamove.");
  if (key && !/^[\w.\-]{10,400}$/.test(key)) fail("Khóa chưa đúng dạng.");
  const mobile = cleanPhone(i.mobile), env = i.env === "that" ? "that" as const : "thu" as const;
  await saveSecrets(db, (s) => ({ aha: { apiKey: key || s.aha!.apiKey, mobile, env, hookKey: s.aha?.hookKey || randomBytes(24).toString("hex") } }));
  await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "ahamove", action: "Sửa kết nối Ahamove", reason: env === "that" ? "Môi trường chạy thật" : "Môi trường thử" }));
}
export async function dropAha(db: Database, user: User) { requireRole(user, "coordinator"); const now = await db.now(); await saveSecrets(db, () => ({ aha: null })); await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "ahamove", action: "Bỏ kết nối Ahamove", reason: "Xóa khóa" })); }
/** Thử thật: xin vé đăng nhập rồi hỏi giá một tuyến, không tạo chuyến. */
export async function testAha(db: Database, user: User): Promise<string> {
  requireRole(user, "coordinator"); const k = (await getAha(db)) ?? fail("Chưa điền khóa Ahamove."), s = await db.system(getSettings), [lat, lng] = GIA_DINH.districtAt["Hải Châu"];
  if (!s.ship.hub.address) fail("Hãy ghi địa chỉ điểm gom trong Cài đặt giao hàng trước.");
  try { const r = await ahaEstimate(db, k, [hubPoint(s.ship.hub, s.hotline || k.mobile), { address: "Hải Châu, Đà Nẵng, Việt Nam", name: "Thử", mobile: k.mobile, lat, lng }]); return `Nối được. Từ điểm gom tới Hải Châu khoảng ${tien(r.fee)}.`; } catch (e) { if (e instanceof AppError) throw e; return fail((e as Error).message); }
}
