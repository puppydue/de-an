/** Việc máy làm thay HTX và điều phối, đúng phần đã được bật. Lần nào làm cũng ghi vào nhật ký thay đổi với tên "Hệ thống". */
import type { Database, Writer } from "@/data/db";
import type { CoopAuto, User } from "@/data/types";
import { AUTO_LABEL, ticketVerdict } from "@/domain/auto";
import { addDays, grams, kgOf, ngay, soKg, vnDate } from "@/domain/dates";
import { canHarvest } from "@/domain/forecast";
import { AppError, audit, fail, must, nameMaps, notify, requireOwn, requireRole, SYSTEM } from "./core";
import { rescueList } from "./rescue";
import { deliverReady, finishTicket, startTicket } from "./rounds";
import { GIA_DINH } from "@/config/gia-dinh";
import { getSettings } from "./settings";

/** Số kg cần hái và số hộ đã báo của một phiếu. */
export async function ticketState(r: Pick<Writer, "list">, roundId: string, coopId: string) {
  const allocs = await r.list("allocations", { round_id: roundId, cooperative_id: coopId, status: "active" }), need: Record<string, number> = {};
  for (const a of allocs) need[a.batch_id] = kgOf(grams(need[a.batch_id] ?? 0) + grams(a.kg));
  const got = Object.fromEntries((await r.list("harvest_reports", { round_id: roundId, cooperative_id: coopId })).map((x) => [x.batch_id, x.kg]));
  return { need, got, verdict: ticketVerdict(need, got) };
}
/** Nông hộ báo đã hái bao nhiêu cho phiếu. Chỉ là báo; chốt phiếu do quản lý, hoặc do máy nếu đủ và đã bật. */
export async function reportHarvest(db: Database, user: User, i: { roundId: string; batchId: string; kg: number }) {
  requireRole(user, "farmer");
  const now = await db.now(), today = vnDate(now);
  return db.write(async (w) => {
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau"), round = await must(w.get("sale_rounds", i.roundId), "đợt đặt");
    requireOwn(user, b);
    const t = (await w.list("harvest_tickets", { round_id: round.id, cooperative_id: b.cooperative_id }))[0] ?? fail("Đợt này chưa có phiếu hái.");
    if (t.status === "gathered") fail("HTX đã chốt phiếu này rồi.");
    if (today < round.harvest_on) fail(`Chưa tới ngày hái (${ngay(round.harvest_on)}).`);
    if (!canHarvest(today, b.quarantine_until)) fail(`Chưa được hái: rau còn cách ly thuốc tới ${ngay(b.quarantine_until!)}.`);
    const need = (await ticketState(w, round.id, b.cooperative_id)).need[b.id] ?? fail("Lứa này không có trong phiếu hái.");
    if (!Number.isFinite(i.kg) || i.kg < 0 || grams(i.kg) > grams(need)) fail(`Số kg từ 0 tới ${soKg(need)} (chỉ hái số khách đã đặt).`);
    const id = `${round.id}:${b.id}`, old = await w.get("harvest_reports", id), row = { kg: kgOf(grams(i.kg)), created_by: user.id, created_at: now.toISOString() };
    if (old) await w.update("harvest_reports", id, row); else await w.insert("harvest_reports", { id, round_id: round.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, batch_id: b.id, ...row });
    await audit(w, now, user, { entity: "harvest_ticket", entity_id: t.id, cooperative_id: b.cooperative_id, action: "Hộ báo đã hái", reason: `Lứa ${b.id}, cần ${soKg(need)}`, kg_before: old?.kg ?? null, kg_after: row.kg });
    const s = await ticketState(w, round.id, b.cooperative_id);
    if (s.verdict !== "cho") await notify(w, now, { cooperative_id: b.cooperative_id, kind: "ticket_ready", ref: `${t.id}:${s.verdict}`, title: s.verdict === "du" ? `${round.name}: các hộ đã báo đủ kg` : `${round.name}: có hộ báo hái hụt`, body: s.verdict === "du" ? "Phiếu có thể chốt." : "Xem lại số kg rồi chốt phiếu.", link: "/htx/phieu" });
    return s.verdict;
  });
}
export async function saveAuto(db: Database, user: User, auto: CoopAuto) {
  requireRole(user, "manager");
  const now = await db.now();
  await db.write(async (w) => {
    await w.update("cooperatives", user.cooperative_id!, { auto: { start: !!auto.start, finish: !!auto.finish, keep: !!auto.keep } });
    const on = (Object.keys(AUTO_LABEL) as (keyof CoopAuto)[]).filter((k) => auto[k]).map((k) => AUTO_LABEL[k][0].toLowerCase());
    await audit(w, now, user, { entity: "cooperative", entity_id: user.cooperative_id!, cooperative_id: user.cooperative_id, action: "Đổi việc máy làm thay", reason: on.length ? `Bật: ${on.join(", ")}` : "Tắt hết" });
  });
}
/** Chạy mỗi phút. Phiếu nào không đủ điều kiện thì bỏ qua và để người làm. */
export async function runAuto(db: Database) {
  const now = await db.now(), today = vnDate(now), hour = new Date(now.getTime() + 7 * 3600000).getUTCHours(), did: string[] = [];
  const x = await db.system(async (r) => ({ coops: await r.list("cooperatives", { active: true }), tickets: (await r.list("harvest_tickets")).filter((t) => t.status !== "gathered"), rounds: await r.list("sale_rounds", { status: "matched" }), all: await r.list("harvest_tickets"), auto: (await getSettings(r)).autoDeliver }));
  const each = async (name: string, work: (w: Writer) => Promise<unknown>) => { try { await db.write(work); did.push(name); } catch (e) { if (!(e instanceof AppError)) throw e; } };
  for (const c of x.coops) {
    for (const t of x.tickets.filter((y) => y.cooperative_id === c.id)) {
      const round = x.rounds.find((r) => r.id === t.round_id);
      if (!round || round.harvest_on > today || (round.harvest_on === today && hour < 5)) continue;
      if (t.status === "new" && c.auto.start) await each(`mo:${t.id}`, (w) => startTicket(w, now, SYSTEM, t.id));
      if (c.auto.finish) await each(`chot:${t.id}`, async (w) => {
        const s = await ticketState(w, round.id, c.id);
        if ((await w.get("harvest_tickets", t.id))!.status !== "harvesting" || s.verdict === "cho") fail("chưa đủ");
        // Có hộ báo hụt: để HTX xem một lúc rồi mới chốt theo số đã báo.
        if (s.verdict === "hut" && now.getTime() - Math.max(...(await w.list("harvest_reports", { round_id: round.id, cooperative_id: c.id })).map((x) => Date.parse(x.created_at))) < GIA_DINH.shortWaitMinutes * 60000) fail("chờ HTX xem");
        await finishTicket(w, now, SYSTEM, t.id, s.got);
        await notify(w, now, { cooperative_id: c.id, kind: "ticket_auto", ref: t.id, title: `Máy đã chốt phiếu ${round.name}`, body: s.verdict === "du" ? "Mọi hộ báo đủ kg. Xem lại trong Phiếu hái." : "Có hộ báo hụt, phần hụt đã hoàn cho khách.", link: "/htx/phieu" });
      });
    }
    if (c.auto.keep && hour >= 20) {
      const rows = (await db.system((r) => rescueList(r, today))).filter((l) => l.batch.cooperative_id === c.id && l.stage === "decide" && l.harvestOn === today);
      for (const l of rows) await each(`de:${l.batch.id}`, async (w) => {
        if ((await w.list("audit_logs", { entity_id: l.batch.id, action: "Để lại trên luống" })).some((a) => vnDate(a.at) === today)) fail("đã ghi");
        const crop = (await nameMaps(w)).crop(l.batch.crop_id);
        await audit(w, now, SYSTEM, { entity: "crop_batch", entity_id: l.batch.id, cooperative_id: c.id, action: "Để lại trên luống", reason: `${soKg(l.kg)} ${crop.toLowerCase()} chưa ai đặt, HTX đã bật máy làm thay` });
      });
    }
  }
  if (x.auto) for (const r of x.rounds.filter((y) => y.deliver_on <= today && hour >= 6)) await each(`giao:${r.id}`, async (w) => { if (!(await deliverReady(w, now, SYSTEM, r.id))) fail("chưa có đơn nào đủ rau"); });
  // Hết giờ của ngày giao mà HTX chưa gom xong: hoàn phần rau đó cho khách, để đơn không treo.
  for (const t of x.tickets) {
    const r = x.rounds.find((y) => y.id === t.round_id); if (!r || r.deliver_on > today) continue;
    if (r.deliver_on === today && hour < GIA_DINH.lateHour) { if (hour >= GIA_DINH.lateHour - 4) await db.write((w) => notify(w, now, { cooperative_id: t.cooperative_id, kind: "ticket_late", ref: t.id, title: `${r.name}: sắp hết giờ gom rau`, body: `Chưa chốt phiếu trước ${GIA_DINH.lateHour} giờ thì máy hoàn tiền cho khách phần chưa báo.`, link: "/htx/phieu" })); continue; }
    await each(`tre:${t.id}`, async (w) => { const s = await ticketState(w, r.id, t.cooperative_id); await finishTicket(w, now, SYSTEM, t.id, s.got, true); await notify(w, now, { cooperative_id: t.cooperative_id, kind: "ticket_expired", ref: t.id, title: `${r.name}: quá giờ gom rau`, body: "Phần chưa báo đã được hoàn cho khách. HTX không được trả tiền phần này.", link: "/htx/phieu" }); });
  }
  return { did };
}
export const recentAuto = (rows: { actor_id: string; at: string }[], now: Date, days = 7) => rows.filter((a) => a.actor_id === SYSTEM.id && a.at >= addDays(vnDate(now), -days));
