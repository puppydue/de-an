/** Đợt đặt, xác nhận tiền, khóa và khớp đơn, phiếu hái, giao hàng (mục 4.3 và 6). */
import type { Database, Writer } from "@/data/db";
import type { OrderStatus, Preorder, User } from "@/data/types";
import { addDays, grams, isDate, kgOf, ngay, soKg, thuNgay, tien, vnDate, vnTime } from "@/domain/dates";
import { canHarvest } from "@/domain/forecast";
import { matchOrders } from "@/domain/matching";
import { readyOrders } from "@/domain/tu-chay";
import { canMove, ORDER_LABEL } from "@/domain/order-status";
import { audit, fail, must, nameMaps, newId, notify, requireOwn, requireRole, SYSTEM, type Actor } from "./core";
import { addRefund, closeIfEmpty, ensureTicket, openIssue, refundUnanswered } from "./issues";
import { orderDue, orderFromPlan, releaseOrder } from "./market";
import { closeShipment, makeShipments } from "./delivery";
import { basketsOf, loadSupply, matchBatchesOf } from "./supply";

export async function move(w: Writer, now: Date, actor: Actor, o: Preorder, to: OrderStatus, reason: string, more: Partial<Preorder> = {}) {
  if (!canMove(o.status, to)) fail(`Đơn đang ở bước "${ORDER_LABEL[o.status]}", không chuyển sang "${ORDER_LABEL[to]}" được.`);
  await w.update("preorders", o.id, { status: to, ...more });
  await audit(w, now, actor, { entity: "preorder", entity_id: o.id, action: `${ORDER_LABEL[o.status]} → ${ORDER_LABEL[to]}`, reason });
}

export interface NewRound { harvestOn: string; deliverOn: string; lockOn: string; lockHour: number }
export async function createRound(db: Database, user: User, i: NewRound) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write((w) => insertRound(w, now, user, i));
}
export async function insertRound(w: Writer, now: Date, actor: Actor, i: NewRound) {
  if (![i.harvestOn, i.deliverOn, i.lockOn].every(isDate) || !Number.isInteger(i.lockHour) || i.lockHour < 0 || i.lockHour > 23) fail("Ngày giờ chưa đúng.");
  const lockAt = vnTime(i.lockOn, i.lockHour);
  if (lockAt <= now.toISOString()) fail("Giờ khóa phải ở tương lai.");
  if (vnDate(lockAt) >= i.harvestOn) fail("Phải khóa đơn trước ngày hái ít nhất một ngày.");
  if (i.deliverOn < i.harvestOn || i.deliverOn > addDays(i.harvestOn, 3)) fail("Ngày giao phải từ ngày hái tới 3 ngày sau.");
    const all = await w.list("sale_rounds");
    if (all.some((r) => r.status === "open" && r.harvest_on === i.harvestOn)) fail("Đã có đợt mở cho ngày hái này.");
    const n = 1 + Math.max(0, ...all.map((r) => Number(/^Đợt (\d+)$/.exec(r.name)?.[1] ?? 0)));
    const round = { id: newId("DOT"), name: `Đợt ${n}`, open_at: now.toISOString(), lock_at: lockAt, harvest_on: i.harvestOn, deliver_on: i.deliverOn, status: "open" as const, locked_at: null, match_input: null };
    await w.insert("sale_rounds", round);
    await audit(w, now, actor, { entity: "sale_round", entity_id: round.id, action: "Mở đợt đặt", reason: `${round.name}, hái ${thuNgay(i.harvestOn)}, khóa ${i.lockHour} giờ ${ngay(i.lockOn)}` });
    let planOrders = 0;
    for (const p of await w.list("weekly_plans", { status: "active" })) if (await orderFromPlan(w, now, SYSTEM, p, round)) planOrders++;
    return { id: round.id, planOrders };
}

/** Điều phối tự thấy tiền trong tài khoản và xác nhận tay phần còn thiếu. */
export async function confirmPaid(db: Database, user: User, orderId: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const o = await must(w.get("preorders", orderId), "đơn");
    if (o.status !== "placed") fail(`Đơn đang ở bước "${ORDER_LABEL[o.status]}", không cần xác nhận tiền.`);
    const missing = orderDue(o, await w.list("preorder_items", { preorder_id: o.id })) - o.paid_amount;
    if (missing > 0) await w.insert("payments", { id: newId("TT"), preorder_id: o.id, amount: missing, method: "manual", bank_ref: null, memo: "Điều phối xác nhận tay", status: "matched", note: null, created_by: user.id, created_at: now.toISOString() });
    await receiveMoney(w, now, user, o, Math.max(0, missing), "Điều phối đã thấy tiền vào tài khoản");
  });
}
/** Cộng tiền vào đơn. Đủ thì chuyển sang "Đã trả tiền", dư thì ghi phải hoàn, thiếu thì báo khách. */
export async function receiveMoney(w: Writer, now: Date, actor: Actor, order: Preorder, amount: number, reason: string) {
  const paid = order.paid_amount + amount, total = orderDue(order, await w.list("preorder_items", { preorder_id: order.id })), link = `/cho/don/${order.id}`;
  await w.update("preorders", order.id, { paid_amount: paid });
  if (order.status !== "placed") {
    // Đơn đã hủy hoặc đã trả đủ rồi mà tiền vẫn vào: trả lại khách.
    await addRefund(w, order.id, amount);
    await audit(w, now, actor, { entity: "preorder", entity_id: order.id, action: "Nhận thêm tiền, phải hoàn", reason: `${tien(amount)} vào khi đơn ${ORDER_LABEL[order.status].toLowerCase()}` });
    await notify(w, now, { household_id: order.household_id, kind: "extra_money", ref: `${order.id}:${paid}`, title: `Chợ sẽ hoàn ${tien(amount)}`, body: `Tiền vào sau khi đơn ${order.id} đã hủy hoặc đã trả đủ.`, link });
    return;
  }
  if (paid < total) {
    await audit(w, now, actor, { entity: "preorder", entity_id: order.id, action: "Nhận một phần tiền", reason: `Đã nhận ${tien(paid)} trên ${tien(total)}` });
    await notify(w, now, { household_id: order.household_id, kind: "part_paid", ref: `${order.id}:${paid}`, title: `Còn thiếu ${tien(total - paid)}`, body: `Chợ đã nhận ${tien(paid)} cho đơn ${order.id}. Bạn chuyển nốt để giữ chắc chỗ.`, link });
    return;
  }
  await move(w, now, actor, { ...order, paid_amount: paid }, "paid", reason, { paid_at: now.toISOString() });
  if (paid > total) await addRefund(w, order.id, paid - total);
  await notify(w, now, { household_id: order.household_id, kind: "paid", ref: order.id, title: "Đã nhận được tiền", body: `Đơn ${order.id} đã được giữ chắc chỗ.${paid > total ? ` Bạn chuyển dư ${tien(paid - total)}, chợ sẽ hoàn lại.` : ""}`, link });
}
export async function confirmRefund(db: Database, user: User, orderId: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const o = await must(w.get("preorders", orderId), "đơn"), amount = o.refund_due;
    if (amount <= 0) fail("Đơn này không còn khoản phải hoàn.");
    for (const t of await w.list("transfers", { preorder_id: o.id })) { if (t.status === "sending") fail("Khoản này đang do payOS chuyển. Hãy chờ kết quả."); if (t.status !== "done") await w.update("transfers", t.id, { status: "done", done_at: now.toISOString(), error: null }); }
    await w.update("preorders", o.id, { refund_due: 0, refunded: o.refunded + amount });
    await audit(w, now, user, { entity: "preorder", entity_id: o.id, action: "Đã hoàn tiền", reason: `Chuyển trả ${tien(amount)}` });
    await notify(w, now, { household_id: o.household_id, kind: "refunded", ref: `${o.id}:${o.refunded + amount}`, link: `/cho/don/${o.id}`, title: `Đã hoàn ${tien(amount)}`, body: `Tiền hoàn của đơn ${o.id} đã được chuyển.` });
  });
}

/** Khóa đợt: hủy đơn chưa trả tiền, khớp đơn với HTX, tạo phiếu hái, báo phần thiếu. */
export async function lockAndMatch(w: Writer, now: Date, actor: Actor, roundId: string) {
  const round = await must(w.get("sale_rounds", roundId), "đợt đặt");
  if (round.status !== "open") fail("Đợt này đã khóa rồi.");
  const orders = await w.list("preorders", { round_id: roundId });
  let unpaid = 0;
  for (const o of orders.filter((x) => x.status === "placed")) {
    await releaseOrder(w, now, actor, o.id, "Chưa trả tiền trước giờ khóa"); unpaid++;
    await notify(w, now, { household_id: o.household_id, kind: "unpaid", ref: o.id, link: `/cho/don/${o.id}`, title: "Đơn đã hủy vì chưa nhận được tiền", body: `Đơn ${o.id} chưa được xác nhận tiền trước giờ khóa nên rau đã trả lại chợ.` });
  }
  for (const x of await w.list("order_issues", { round_id: roundId, status: "pending" })) await w.update("order_issues", x.id, { status: "cleared", resolved_at: now.toISOString() });
  const paid = orders.filter((x) => x.status === "paid");
  for (const o of paid) await move(w, now, actor, o, "locked", "Tới giờ khóa đơn");

  const s = await loadSupply(w), names = await nameMaps(w), batches = matchBatchesOf(s, roundId);
  const items = (await w.list("preorder_items", { preorder_id: paid.map((o) => o.id) }));
  const baskets = basketsOf(paid, items), result = matchOrders(batches, baskets, names);
  for (const a of result.allocations) {
    const b = s.batches.find((x) => x.batch.id === a.batchId)!.batch, id = newId("PB");
    await w.insert("allocations", { id, round_id: roundId, preorder_id: a.basketId, preorder_item_id: a.itemId, batch_id: a.batchId, cooperative_id: a.cooperativeId, farmer_id: b.farmer_id, crop_id: a.cropId, kg: a.kg, actual_kg: null, reason: a.reason, status: "active", created_at: now.toISOString() });
    await audit(w, now, actor, { entity: "allocation", entity_id: id, cooperative_id: a.cooperativeId, action: "Phân bổ đơn", reason: `Đơn ${a.basketId}: ${soKg(a.kg)} ${names.crop(a.cropId).toLowerCase()}. ${a.reason}`, kg_before: 0, kg_after: a.kg });
  }
  await w.update("sale_rounds", roundId, {
    status: "matched", locked_at: now.toISOString(),
    match_input: { batches, baskets: baskets.map((b) => ({ ...b, householdId: paid.find((o) => o.id === b.id)!.household_id })) },
  });
  for (const o of paid) {
    await move(w, now, actor, (await w.get("preorders", o.id))!, "matched", "Đã khớp với HTX");
    await notify(w, now, { household_id: o.household_id, kind: "matched", ref: o.id, link: `/cho/don/${o.id}`, title: `${round.name} đã chốt`, body: `Rau của bạn sẽ hái ${thuNgay(round.harvest_on)} và giao ${thuNgay(round.deliver_on)}.` });
  }
  for (const c of new Set(result.allocations.map((a) => a.cooperativeId))) {
    await ensureTicket(w, now, roundId, c);
    await notify(w, now, { cooperative_id: c, kind: "ticket", ref: roundId, link: "/htx/phieu", title: `Có phiếu hái ${round.name}`, body: `Hái ${soKg(kgOf(result.allocations.filter((a) => a.cooperativeId === c).reduce((t, a) => t + grams(a.kg), 0)))} vào ${thuNgay(round.harvest_on)}.` });
  }
  // Báo từng nông hộ: hái gì, ở luống nào, bao nhiêu.
  const plots = new Map((await w.list("plots")).map((p) => [p.id, p.name])), byFarmer = new Map<string, Map<string, number>>();
  for (const a of result.allocations) { const b = s.batches.find((x) => x.batch.id === a.batchId)!.batch, m = byFarmer.get(b.farmer_id) ?? new Map<string, number>(), k = `${names.crop(a.cropId).toLowerCase()} ở ${plots.get(b.plot_id)?.toLowerCase()}`; m.set(k, (m.get(k) ?? 0) + grams(a.kg)); byFarmer.set(b.farmer_id, m); }
  for (const [farmer, m] of byFarmer) await notify(w, now, { farmer_id: farmer, kind: "to_harvest", ref: roundId, title: `Hái ${thuNgay(round.harvest_on)}`, body: `${[...m].map(([k, g]) => `${soKg(kgOf(g))} ${k}`).join(", ")}. Mang về điểm gom của HTX.`, link: "/nong-ho/ban-hang" });
  const locked = (await w.get("sale_rounds", roundId))!;
  for (const x of result.shortages) await openIssue(w, now, locked, paid.find((o) => o.id === x.basketId)!, (await w.get("preorder_items", x.itemId))!, x.kg, "shortage");
  for (const o of paid) await closeIfEmpty(w, now, o.id);
  await audit(w, now, actor, { entity: "sale_round", entity_id: roundId, action: "Khóa đợt và khớp đơn", reason: `${paid.length} đơn, ${result.allocations.length} dòng phân bổ, ${result.shortages.length} dòng thiếu, ${unpaid} đơn hủy vì chưa trả tiền` });
  await finishRound(w, now, roundId);
  return { orders: paid.length, unpaid, shortages: result.shortages.length, leftovers: result.leftovers.length };
}
export async function lockRound(db: Database, user: User, roundId: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write((w) => lockAndMatch(w, now, user, roundId));
}
/** Hết đơn đang chạy thì đóng đợt. */
export async function finishRound(w: Writer, now: Date, roundId: string) {
  const busy = (await w.list("preorders", { round_id: roundId })).some((o) => !["delivered", "cancelled"].includes(o.status));
  if (!busy) { await w.update("sale_rounds", roundId, { status: "done" }); await audit(w, now, SYSTEM, { entity: "sale_round", entity_id: roundId, action: "Xong đợt", reason: "Mọi đơn đã giao hoặc hủy" }); }
}

export async function startHarvest(db: Database, user: User, ticketId: string) {
  requireRole(user, "manager");
  const now = await db.now();
  return db.write(async (w) => { requireOwn(user, await must(w.get("harvest_tickets", ticketId), "phiếu hái")); await startTicket(w, now, user, ticketId); });
}
/** Mở phiếu hái. Quản lý bấm, hoặc máy làm thay khi quản lý đã bật trong "Máy làm thay". */
export async function startTicket(w: Writer, now: Date, user: Actor, ticketId: string) {
    const today = vnDate(now), t = await must(w.get("harvest_tickets", ticketId), "phiếu hái"), round = (await w.get("sale_rounds", t.round_id))!;
    if (t.status !== "new") fail("Phiếu này đã bắt đầu rồi.");
    if (today < round.harvest_on) fail(`Chưa tới ngày hái (${thuNgay(round.harvest_on)}).`);
    const allocs = await w.list("allocations", { round_id: round.id, cooperative_id: t.cooperative_id, status: "active" });
    for (const id of new Set(allocs.map((a) => a.batch_id))) { const b = (await w.get("crop_batches", id))!; if (!canHarvest(today, b.quarantine_until)) fail(`Lứa ${b.id} còn cách ly thuốc tới ${ngay(b.quarantine_until!)}, chưa được hái.`); }
    await w.update("harvest_tickets", t.id, { status: "harvesting" });
    await audit(w, now, user, { entity: "harvest_ticket", entity_id: t.id, cooperative_id: t.cooperative_id, action: "Bắt đầu hái", reason: round.name });
    for (const id of new Set(allocs.map((a) => a.preorder_id))) { const o = (await w.get("preorders", id))!; if (o.status === "matched") await move(w, now, user, o, "harvesting", "HTX bắt đầu hái"); }
}

/** HTX báo số kg hái được của từng lứa. Hụt thì đơn đặt sau chịu thiếu trước và được hoàn tiền. */
export async function finishHarvest(db: Database, user: User, ticketId: string, actual: Record<string, number>) {
  requireRole(user, "manager");
  const now = await db.now();
  return db.write(async (w) => { requireOwn(user, await must(w.get("harvest_tickets", ticketId), "phiếu hái")); await finishTicket(w, now, user, ticketId, actual); });
}
export async function finishTicket(w: Writer, now: Date, user: Actor, ticketId: string, actual: Record<string, number>, late = false) {
    const today = vnDate(now), t = await must(w.get("harvest_tickets", ticketId), "phiếu hái"), names = await nameMaps(w);
    if (t.status !== "harvesting" && !late) fail("Hãy bấm bắt đầu hái trước.");
    const allocs = await w.list("allocations", { round_id: t.round_id, cooperative_id: t.cooperative_id, status: "active" }), orders = new Map((await w.list("preorders", { id: allocs.map((a) => a.preorder_id) })).map((o) => [o.id, o]));
    for (const batchId of new Set(allocs.map((a) => a.batch_id))) {
      const list = allocs.filter((a) => a.batch_id === batchId).sort((a, b) => orders.get(a.preorder_id)!.created_at.localeCompare(orders.get(b.preorder_id)!.created_at) || a.id.localeCompare(b.id));
      const planned = list.reduce((s, a) => s + grams(a.kg), 0), kg = actual[batchId] ?? (late ? 0 : NaN), b = (await w.get("crop_batches", batchId))!;
      if (!Number.isFinite(kg) || kg < 0 || grams(kg) > planned) fail(`Số kg hái của lứa ${batchId} phải từ 0 tới ${soKg(kgOf(planned))} (chỉ hái số đã đặt).`);
      if (kg > 0 && !canHarvest(today, b.quarantine_until)) fail(`Lứa ${b.id} còn cách ly thuốc tới ${ngay(b.quarantine_until!)}, chưa được hái.`);
      let left = grams(kg);
      for (const a of list) {
        const got = Math.min(left, grams(a.kg)); left -= got;
        await w.update("allocations", a.id, { actual_kg: kgOf(got) });
        const miss = grams(a.kg) - got;
        if (miss > 0) {
          const item = (await w.get("preorder_items", a.preorder_item_id))!, o = orders.get(a.preorder_id)!;
          await w.update("preorder_items", item.id, { kg: kgOf(grams(item.kg) - miss) });
          await addRefund(w, o.id, kgOf(miss) * item.price_per_kg);
          await audit(w, now, user, { entity: "allocation", entity_id: a.id, cooperative_id: a.cooperative_id, action: "Hái hụt", reason: `Đơn ${o.id} thiếu ${soKg(kgOf(miss))} ${names.crop(a.crop_id).toLowerCase()}, hoàn tiền`, kg_before: a.kg, kg_after: kgOf(got) });
          await notify(w, now, { household_id: o.household_id, kind: "short_harvest", ref: a.id, link: `/cho/don/${o.id}`, title: `Hụt ${soKg(kgOf(miss))} ${names.crop(a.crop_id).toLowerCase()}`, body: `HTX hái không đủ số dự kiến. Bạn được hoàn ${tien(kgOf(miss) * item.price_per_kg)}.` });
        }
      }
      if (kg > 0) {
        await w.insert("farm_logs", { id: newId("NK"), batch_id: b.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, kind: "harvest", happened_on: today, pesticide: null, quarantine_days: null, kg, note: `Hái theo phiếu ${t.id}`, photo: null, client_key: null, source: "tap", created_by: user.id, created_at: now.toISOString() });
        if (!b.actual_harvest_on) await w.update("crop_batches", b.id, { actual_harvest_on: today });
      }
      await audit(w, now, user, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "Hái theo phiếu", reason: `Phiếu ${t.id}`, kg_before: kgOf(planned), kg_after: kg });
    }
    await w.update("harvest_tickets", t.id, { status: "gathered", gathered_at: now.toISOString() });
    for (const id of orders.keys()) await closeIfEmpty(w, now, id);
    await finishRound(w, now, t.round_id);
}

export async function startDelivery(db: Database, user: User, roundId: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write((w) => deliverRound(w, now, user, roundId));
}
export async function deliverRound(w: Writer, now: Date, user: Actor, roundId: string) {
    const round = await must(w.get("sale_rounds", roundId), "đợt đặt"), tickets = await w.list("harvest_tickets", { round_id: roundId });
    if (round.status !== "matched") fail("Đợt này chưa khớp hoặc đã xong.");
    if (tickets.some((t) => t.status !== "gathered")) fail("Còn HTX chưa gom xong rau.");
    await refundUnanswered(w, now, roundId);
    return deliverReady(w, now, user, roundId);
}
/** Cho đi những đơn đã đủ rau. Đơn nào còn chờ một HTX thì ở lại, không giữ chân đơn khác. */
export async function deliverReady(w: Writer, now: Date, user: Actor, roundId: string) {
    const gathered = new Set((await w.list("harvest_tickets", { round_id: roundId, status: "gathered" })).map((t) => t.cooperative_id)), lines = (await w.list("allocations", { round_id: roundId, status: "active" })).map((a) => ({ orderId: a.preorder_id, coopId: a.cooperative_id })), ready = readyOrders(lines, gathered);
    await refundUnanswered(w, now, roundId, ready);
    let n = 0;
    for (let o of (await w.list("preorders", { round_id: roundId, status: ["matched", "harvesting"] })).filter((x) => ready.has(x.id))) {
      // Đơn vừa đổi rau sau khi HTX đã bắt đầu hái vẫn còn ở bước "Đã khớp HTX".
      if (o.status === "matched") { await move(w, now, user, o, "harvesting", "Rau thay đã hái xong"); o = { ...o, status: "harvesting" }; }
      await move(w, now, user, o, "delivering", "Rau của đơn đã gom đủ, bắt đầu giao"); n++;
      await notify(w, now, { household_id: o.household_id, kind: "delivering", ref: o.id, link: `/cho/don/${o.id}`, title: "Rau đang trên đường", body: "Nhận rau xong, bạn quét mã QR trên giỏ để xác nhận và xem nguồn gốc." });
    }
    await makeShipments(w, now, user);
    await finishRound(w, now, roundId);
    return n;
}
/** Xác nhận đã nhận: chính gia đình đó (sau khi quét QR) hoặc điều phối. */
export async function receiveOrder(db: Database, user: User, orderId: string) {
  requireRole(user, "household", "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const o = await must(w.get("preorders", orderId), "đơn");
    if (user.role === "household" && o.household_id !== user.household_id) fail("Đây không phải đơn của bạn.");
    await move(w, now, user, o, "delivered", user.role === "household" ? "Khách xác nhận đã nhận" : "Điều phối xác nhận đã giao", { delivered_at: now.toISOString() });
    await closeShipment(w, now, user, o.id);
    await finishRound(w, now, o.round_id);
  });
}
