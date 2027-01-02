/** Thiếu rau hoặc dự báo dời: tạo việc cần khách chọn, và xử lý lựa chọn của khách (mục 4.3 bước 5, mục 6). */
import type { Database, Writer } from "@/data/db";
import type { OrderIssue, Preorder, PreorderItem, SaleRound, User } from "@/data/types";
import { grams, kgOf, ngay, roundKg, soKg, tien, vnDate } from "@/domain/dates";
import { matchOrders, pickSubstitute } from "@/domain/matching";
import { audit, fail, must, nameMaps, newId, newToken, notify, requireRole, type Actor, SYSTEM } from "./core";
import { leftByCrop, loadSupply, spareForLocked } from "./supply";

const isPaid = (o: Preorder) => o.paid_at !== null;

/** Bớt kg của một dòng trong đơn; đã trả tiền thì ghi số phải hoàn. */
async function shrink(w: Writer, order: Preorder, item: PreorderItem, kg: number, refund: boolean) {
  await w.update("preorder_items", item.id, { kg: kgOf(Math.max(0, grams(item.kg) - grams(kg))) });
  if (refund && isPaid(order)) await addRefund(w, order.id, kg * item.price_per_kg);
}
export async function addRefund(w: Writer, orderId: string, amount: number) {
  const o = (await w.get("preorders", orderId))!;
  if (amount > 0) await w.update("preorders", orderId, { refund_due: o.refund_due + Math.round(amount) });
}
/** Đơn không còn kg nào và không còn gì chờ thì coi như hủy. */
export async function closeIfEmpty(w: Writer, now: Date, orderId: string) {
  const o = (await w.get("preorders", orderId))!;
  if (o.status === "cancelled" || o.status === "delivered") return;
  const items = await w.list("preorder_items", { preorder_id: orderId }), pending = await w.list("order_issues", { preorder_id: orderId, status: "pending" });
  if (items.some((i) => i.kg > 0) || pending.length) return;
  if (isPaid(o) && o.ship_fee > 0) await addRefund(w, orderId, o.ship_fee);
  await w.update("preorders", orderId, { status: "cancelled", cancel_reason: "Không còn rau để giao, đã hoàn tiền hoặc dời sang đợt khác" });
  await audit(w, now, SYSTEM, { entity: "preorder", entity_id: orderId, action: "Hủy đơn rỗng", reason: "Mọi loại rau trong đơn đã được hoàn hoặc dời" });
}

async function suggestFor(w: Writer, round: SaleRound, order: Preorder, cropId: string, kg: number) {
  const s = await loadSupply(w), ingredients = await w.list("dish_ingredients");
  const left = round.status === "open" ? Object.fromEntries(s.pools.filter((p) => p.roundId === round.id).map((p) => [p.cropId, p.leftKg])) : leftByCrop(spareForLocked(s, round));
  return pickSubstitute(cropId, kg, order.dish_ids, ingredients, left);
}

/** Ghi phần thiếu sau khi khớp. Có rau thay thì hỏi khách; không có thì hoàn tiền luôn. */
export async function openIssue(w: Writer, now: Date, round: SaleRound, order: Preorder, item: PreorderItem, kg: number, cause: OrderIssue["cause"]) {
  const names = await nameMaps(w), suggest = await suggestFor(w, round, order, item.crop_id, kg);
  const crop = names.crop(item.crop_id).toLowerCase(), locked = round.status !== "open";
  const id = newId("VD"), base = { id, round_id: round.id, preorder_id: order.id, preorder_item_id: item.id, crop_id: item.crop_id, kg, cause, suggest_crop_id: suggest, created_at: now.toISOString() };
  if (locked) await shrink(w, order, item, kg, false);
  if (cause === "shortage" && !suggest) {
    await w.insert("order_issues", { ...base, status: "refunded", resolved_at: now.toISOString() });
    if (isPaid(order)) await addRefund(w, order.id, kg * item.price_per_kg);
    await notify(w, now, { household_id: order.household_id, kind: "refund", ref: id, link: `/cho/don/${order.id}`, title: `Thiếu ${soKg(kg)} ${crop}`, body: `${round.name} không đủ ${crop} và không có rau thay phù hợp. Bạn được hoàn ${tien(kg * item.price_per_kg)}.` });
    await audit(w, now, SYSTEM, { entity: "preorder", entity_id: order.id, action: "Thiếu rau, hoàn tiền", reason: `Thiếu ${soKg(kg)} ${crop}, không có rau thay`, kg_before: item.kg, kg_after: roundKg(item.kg - kg) });
    return;
  }
  await w.insert("order_issues", { ...base, status: "pending", resolved_at: null });
  const why = cause === "shortage" ? `${round.name} thiếu ${soKg(kg)} ${crop}.` : `${names.crop(item.crop_id)} không kịp ngày giao ${ngay(round.deliver_on)} (${soKg(kg)}).`;
  await notify(w, now, { household_id: order.household_id, kind: "issue", ref: id, link: `/cho/don/${order.id}`, title: cause === "shortage" ? `Thiếu ${crop}, bạn muốn đổi không?` : `${names.crop(item.crop_id)} hái trễ hơn dự kiến`, body: `${why} ${suggest ? `Có thể đổi sang ${names.crop(suggest).toLowerCase()}. ` : ""}Mở đơn để chọn.` });
  await audit(w, now, SYSTEM, { entity: "preorder", entity_id: order.id, action: cause === "shortage" ? "Báo thiếu rau" : "Báo dời ngày hái", reason: `${why} Chờ khách chọn.`, kg_before: item.kg, kg_after: locked ? roundKg(item.kg - kg) : item.kg });
}

/**
 * Sau mỗi lần dự báo hoặc sản lượng đổi: tìm đơn không còn đủ rau và báo khách.
 * Đợt còn mở: đơn đặt sau bị ảnh hưởng trước. Đợt đã khóa: rút phần lấy từ lứa bị trễ.
 */
export async function flagAffectedOrders(w: Writer, now: Date): Promise<number> {
  let count = 0;
  const s = await loadSupply(w);
  for (const round of s.openRounds) {
    const want = new Map<string, number>();
    const orders = s.openOrders.filter((o) => o.round_id === round.id).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
    for (const p of s.pools.filter((x) => x.roundId === round.id)) {
      let lack = grams(p.reservedKg) - grams(p.capacityKg);
      for (const o of orders) for (const i of s.openItems.filter((x) => x.preorder_id === o.id && x.crop_id === p.cropId)) {
        if (lack <= 0) break;
        const g = Math.min(lack, grams(i.kg)); lack -= g; want.set(i.id, kgOf(g));
      }
    }
    const pending = await w.list("order_issues", { round_id: round.id, status: "pending" });
    for (const x of pending) {
      const kg = want.get(x.preorder_item_id);
      if (kg === undefined) await w.update("order_issues", x.id, { status: "cleared", resolved_at: now.toISOString() });
      else { if (kg !== x.kg) await w.update("order_issues", x.id, { kg }); want.delete(x.preorder_item_id); }
    }
    for (const [itemId, kg] of want) { const item = s.openItems.find((i) => i.id === itemId)!; await openIssue(w, now, round, s.openOrders.find((o) => o.id === item.preorder_id)!, item, kg, "forecast"); count++; }
  }
  for (const round of await w.list("sale_rounds", { status: "matched" })) {
    for (const a of await w.list("allocations", { round_id: round.id, status: "active" })) {
      if (a.actual_kg !== null) continue;
      const b = (await w.get("crop_batches", a.batch_id))!;
      if (b.status === "growing" && b.harvest_from <= round.harvest_on) continue;
      await w.update("allocations", a.id, { status: "void" });
      await audit(w, now, SYSTEM, { entity: "allocation", entity_id: a.id, cooperative_id: a.cooperative_id, action: "Rút phân bổ", reason: "Lứa rau không kịp ngày hái đã hẹn", kg_before: a.kg, kg_after: 0 });
      await openIssue(w, now, round, (await w.get("preorders", a.preorder_id))!, (await w.get("preorder_items", a.preorder_item_id))!, a.kg, "forecast");
      count++;
    }
  }
  return count;
}

export async function ensureTicket(w: Writer, now: Date, roundId: string, coopId: string) {
  if (!(await w.list("harvest_tickets", { round_id: roundId, cooperative_id: coopId })).length)
    await w.insert("harvest_tickets", { id: newId("PH"), round_id: roundId, cooperative_id: coopId, status: "new", created_at: now.toISOString(), gathered_at: null });
}

export type IssueChoice = "replace" | "move" | "refund";
export async function resolveIssue(db: Database, user: User, issueId: string, choice: IssueChoice) {
  requireRole(user, "household");
  const now = await db.now();
  return db.write(async (w) => {
    const x = await must(w.get("order_issues", issueId), "việc cần chọn"), order = (await w.get("preorders", x.preorder_id))!;
    if (order.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    return settle(w, now, user, x, order, choice);
  });
}
async function settle(w: Writer, now: Date, actor: Actor, x: OrderIssue, order: Preorder, choice: IssueChoice) {
  if (x.status !== "pending") fail("Việc này đã xử lý xong.");
  const round = (await w.get("sale_rounds", x.round_id))!, item = (await w.get("preorder_items", x.preorder_item_id))!, names = await nameMaps(w), open = round.status === "open";
  const done = (status: OrderIssue["status"]) => w.update("order_issues", x.id, { status, resolved_at: now.toISOString() });
  const crop = names.crop(x.crop_id).toLowerCase();

  if (choice === "refund") {
    if (open) await shrink(w, order, item, x.kg, true); else if (isPaid(order)) await addRefund(w, order.id, x.kg * item.price_per_kg);
    await done("refunded");
    await audit(w, now, actor, { entity: "preorder", entity_id: order.id, action: "Hoàn tiền phần thiếu", reason: `Khách không đổi rau, bớt ${soKg(x.kg)} ${crop}`, kg_before: x.kg, kg_after: 0 });
  } else if (choice === "replace") {
    const sub = x.suggest_crop_id ?? fail("Không có rau thay phù hợp."), subCrop = await must(w.get("crops", sub), "rau thay"), s = await loadSupply(w);
    if (grams(open ? s.pool(round.id, sub).leftKg : leftByCrop(spareForLocked(s, round))[sub] ?? 0) < grams(x.kg)) {
      const next = await suggestFor(w, round, order, x.crop_id, x.kg);
      await w.update("order_issues", x.id, { suggest_crop_id: next });
      // Không ném lỗi: cần giữ lại gợi ý mới vừa ghi.
      return { changed: false };
    }
    if (open) await shrink(w, order, item, x.kg, false);
    const price = Math.min(item.price_per_kg, subCrop.price_per_kg), newItem = { id: newId("DR"), preorder_id: order.id, crop_id: sub, ordered_kg: 0, kg: x.kg, price_per_kg: price, substituted_for: x.crop_id };
    await w.insert("preorder_items", newItem);
    if (isPaid(order)) await addRefund(w, order.id, x.kg * (item.price_per_kg - price));
    if (!open) {
      if (round.status !== "matched") fail("Đợt này đã xong, không đổi được nữa.");
      const gathered = new Set((await w.list("harvest_tickets", { round_id: round.id, status: "gathered" })).map((t) => t.cooperative_id));
      const load = Object.fromEntries([...new Set(s.batches.map((b) => b.batch.cooperative_id))].map((c) => { const own = s.batches.filter((b) => b.batch.cooperative_id === c); return [c, { openKg: own.reduce((t, b) => t + b.openKg, 0), takenKg: own.reduce((t, b) => t + b.allocatedKg, 0) }]; }));
      const r = matchOrders(spareForLocked(s, round).filter((b) => !gathered.has(b.cooperativeId)), [{ id: order.id, items: [{ itemId: newItem.id, cropId: sub, kg: x.kg }] }], names, load);
      if (r.shortages.length) fail("HTX đã hái xong, không đổi được nữa. Bạn hãy chọn hoàn tiền.");
      for (const a of r.allocations) {
        const batch = s.batches.find((b) => b.batch.id === a.batchId)!.batch;
        await w.insert("allocations", { id: newId("PB"), round_id: round.id, preorder_id: order.id, preorder_item_id: newItem.id, batch_id: a.batchId, cooperative_id: a.cooperativeId, farmer_id: batch.farmer_id, crop_id: sub, kg: a.kg, actual_kg: null, reason: `Khách đồng ý đổi ${crop} sang ${subCrop.name.toLowerCase()}. ${a.reason}`, status: "active", created_at: now.toISOString() });
        await ensureTicket(w, now, round.id, a.cooperativeId);
      }
    }
    await done("replaced");
    await audit(w, now, actor, { entity: "preorder", entity_id: order.id, action: "Đổi rau", reason: `Khách đồng ý đổi ${soKg(x.kg)} ${crop} sang ${subCrop.name.toLowerCase()}`, kg_before: x.kg, kg_after: x.kg });
  } else {
    if (x.cause !== "forecast") fail("Trường hợp thiếu rau chỉ đổi rau hoặc hoàn tiền.");
    const s = await loadSupply(w), next = s.openRounds.find((r) => r.harvest_on > round.harvest_on && r.lock_at > now.toISOString() && grams(s.pool(r.id, x.crop_id).leftKg) >= grams(x.kg)) ?? fail(`Chưa có đợt sau nào đủ ${soKg(x.kg)} ${crop}. Bạn hãy đổi rau hoặc hoàn tiền.`);
    if (open) await shrink(w, order, item, x.kg, false);
    const id = newId("DON");
    await w.insert("preorders", { id, round_id: next.id, household_id: order.household_id, weekly_plan_id: order.weekly_plan_id, status: isPaid(order) ? "paid" : "placed", dish_ids: order.dish_ids, suggested_dish_ids: order.suggested_dish_ids, receipt_token: newToken(), paid_at: order.paid_at, delivered_at: null, cancel_reason: null, refund_due: 0, refunded: 0, created_at: now.toISOString(), paid_amount: isPaid(order) ? Math.round(x.kg * item.price_per_kg) : 0, ship_name: order.ship_name, ship_phone: order.ship_phone, ship_address: order.ship_address, ship_note: order.ship_note, ship_fee: 0, ship_way: order.ship_way, ship_slot: order.ship_slot, ship_district: order.ship_district, ship_lat: order.ship_lat, ship_lng: order.ship_lng });
    await w.insert("preorder_items", { id: newId("DR"), preorder_id: id, crop_id: x.crop_id, ordered_kg: 0, kg: x.kg, price_per_kg: item.price_per_kg, substituted_for: null });
    await done("moved");
    await audit(w, now, actor, { entity: "preorder", entity_id: order.id, action: "Dời sang đợt sau", reason: `Dời ${soKg(x.kg)} ${crop} sang ${next.name}, đơn mới ${id}`, kg_before: x.kg, kg_after: 0 });
  }
  await closeIfEmpty(w, now, order.id);
  return { changed: true };
}
/** Khách chưa trả lời mà đã tới lúc giao thì hoàn tiền phần thiếu. */
export async function refundUnanswered(w: Writer, now: Date, roundId: string, only?: Set<string>) {
  for (const x of (await w.list("order_issues", { round_id: roundId, status: "pending" })).filter((y) => !only || only.has(y.preorder_id))) await settle(w, now, SYSTEM, x, (await w.get("preorders", x.preorder_id))!, "refund");
}
export const todayOf = async (db: Database) => vnDate(await db.now());
