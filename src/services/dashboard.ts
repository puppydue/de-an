/** Số liệu cho trang tổng quan của từng vai. Mỗi vai chỉ nhận phần mình được xem. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import type { User } from "@/data/types";
import { addDays, grams, kgOf, mondayOf, tien, vnDate } from "@/domain/dates";
import { farmerTasks, managerTasks, marketTasks } from "@/domain/tasks";
import { ticketState } from "./auto";
import { nameMaps, requireRole, SYSTEM } from "./core";
import { farmBook } from "./farm";
import { orderTotal } from "./market";
import { payoutTable } from "./payments";
import { readiness } from "./launch";
import { coopMoney } from "./transfers";
import { draftGroups } from "./marketing";
import { rescueList } from "./rescue";
import { getSettings } from "./settings";
import { loadSupply } from "./supply";

const add = (xs: number[]) => kgOf(xs.reduce((s, x) => s + grams(x), 0));
/** n tuần gần nhất, tuần cuối là tuần này. */
export const lastWeeks = (today: string, n: number) => Array.from({ length: n }, (_, i) => addDays(mondayOf(today), (i - n + 1) * 7));

export async function farmerHome(db: Database, user: User) {
  requireRole(user, "farmer");
  const today = vnDate(await db.now()), x = await db.read(user, async (r) => ({ k: await farmBook(r), logs: await r.list("farm_logs"), allocs: await r.list("allocations", { status: "active" }), rounds: await r.list("sale_rounds"), reports: await r.list("harvest_reports"), money: await r.list("finance_entries") }));
  const live = x.k.batches.filter((b) => b.status === "growing"), last = (id: string) => x.logs.filter((l) => l.batch_id === id).map((l) => l.happened_on).sort().at(-1) ?? null, matched = x.rounds.filter((r) => r.status === "matched");
  const need = new Map<string, { roundId: string; batchId: string; on: string; kg: number }>();
  for (const a of x.allocs.filter((y) => y.actual_kg === null && matched.some((r) => r.id === y.round_id))) { const id = `${a.round_id}:${a.batch_id}`, n = need.get(id); need.set(id, { roundId: a.round_id, batchId: a.batch_id, on: matched.find((r) => r.id === a.round_id)!.harvest_on, kg: add([n?.kg ?? 0, a.kg]) }); }
  const harvest = [...need.values()].map((n) => { const b = x.k.batches.find((y) => y.id === n.batchId)!; return { ...n, crop: x.k.cropName(b.crop_id), cropId: b.crop_id, plot: x.k.plotName(b.plot_id), reported: x.reports.find((r) => r.id === `${n.roundId}:${n.batchId}`)?.kg ?? null }; }).sort((a, b) => a.on.localeCompare(b.on));
  const held = await db.system(async (r) => { const s = await loadSupply(r); return s.batches.filter((b) => b.batch.farmer_id === user.farmer_id).map((b) => ({ id: b.batch.id, open: b.openKg, inRound: !!b.round })); });
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 5 + i); return d.toISOString().slice(0, 7); });
  const byCrop = [...new Set(x.k.batches.filter((b) => b.status === "harvested").map((b) => b.crop_id))].map((id) => { const bs = x.k.batches.filter((b) => b.crop_id === id && b.status === "harvested"), ids = new Set(bs.map((b) => b.id)), m = x.money.filter((e) => ids.has(e.batch_id)), net = m.reduce((s, e) => s + (e.kind === "income" ? e.amount : -e.amount), 0), area = bs.reduce((s, b) => s + b.area_m2, 0); return { cropId: id, name: x.k.cropName(id), kg: add(bs.map((b) => b.actual_kg ?? 0)), net, perM2: area ? net / area : 0, times: bs.length }; }).sort((a, b) => b.perM2 - a.perM2);
  return {
    today, harvest, crops: byCrop,
    tasks: farmerTasks({ today, quietDays: GIA_DINH.quietDays, batches: live.map((b) => ({ id: b.id, crop: x.k.cropName(b.crop_id), plot: x.k.plotName(b.plot_id), sownOn: b.sown_on, from: b.harvest_from, to: b.harvest_to, quarantine: b.quarantine_until, lastLog: last(b.id) })), harvest: harvest.map((h) => ({ ...h, reported: h.reported !== null })) }),
    beds: live.map((b) => ({ id: b.id, cropId: b.crop_id, crop: x.k.cropName(b.crop_id), photo: x.k.cropPhoto(b.crop_id), plot: x.k.plotName(b.plot_id), area: b.area_m2, kg: b.expected_kg, sownOn: b.sown_on, from: b.harvest_from, to: b.harvest_to, quarantine: b.quarantine_until })),
    soonKg: add(live.filter((b) => b.harvest_from <= addDays(today, 14) && b.harvest_to >= today).map((b) => b.expected_kg)), openKg: add(held.filter((h) => h.inRound).map((h) => h.open)),
    money: months.map((m) => ({ month: m, income: x.money.filter((e) => e.kind === "income" && e.happened_on.startsWith(m)).reduce((s, e) => s + e.amount, 0), expense: x.money.filter((e) => e.kind === "expense" && e.happened_on.startsWith(m)).reduce((s, e) => s + e.amount, 0) })),
    notes: x.logs.filter((l) => l.happened_on >= addDays(today, -7)).length, voice: x.logs.filter((l) => l.source === "voice").length, freePlots: x.k.plots.filter((p) => p.active && !live.some((b) => b.plot_id === p.id)).length,
  };
}

export async function coopHome(db: Database, user: User) {
  requireRole(user, "manager");
  const now = await db.now(), today = vnDate(now), me = user.cooperative_id!, weeks = lastWeeks(today, 8);
  const x = await db.read(user, async (r) => ({ k: await farmBook(r), coop: (await r.get("cooperatives", me))!, allocs: await r.list("allocations", { status: "active" }), commits: await r.list("commitments", { status: "active" }), tickets: await r.list("harvest_tickets"), rounds: await r.list("sale_rounds"), plans: await r.list("sowing_plans", { status: "proposed" }), logs: await r.list("farm_logs"), questions: (await r.list("questions", { status: "open" })).length, claims: (await r.list("complaints", { status: "open", stage: "coop" })).length, bank: await r.get("coop_banks", me), wait: (await r.list("transfers", { kind: "coop", status: ["waiting", "failed"] })).reduce((t, y) => t + y.amount, 0), payouts: await r.list("payouts"), auto: (await r.list("audit_logs", undefined, 400)).filter((a) => a.actor_id === SYSTEM.id && a.action !== "Đổi ngày hái" && a.at >= new Date(now.getTime() - 7 * 86400000).toISOString()) }));
  const y = await db.system(async (r) => { const s = await loadSupply(r); return { rescue: (await rescueList(r, today)).filter((l) => l.batch.cooperative_id === me && l.stage !== "none"), supply: s.batches.filter((b) => b.batch.cooperative_id === me), states: new Map(await Promise.all(x.tickets.filter((t) => t.status !== "gathered").map(async (t) => [t.id, await ticketState(r, t.round_id, me)] as const))) }; });
  const live = x.k.batches.filter((b) => b.status === "growing"), done = x.k.batches.filter((b) => b.status === "harvested" && b.actual_harvest_on), sold = (id: string) => add(x.allocs.filter((a) => a.batch_id === id).map((a) => a.actual_kg ?? a.kg)), bulk = (id: string) => add(x.commits.filter((c) => c.batch_id === id).map((c) => c.kg));
  const week = weeks.map((w) => { const bs = done.filter((b) => mondayOf(b.actual_harvest_on!) === w), viaMarket = add(bs.map((b) => sold(b.id))), viaBulk = add(bs.map((b) => bulk(b.id))), all = add(bs.map((b) => b.actual_kg ?? 0)); return { week: w, market: viaMarket, bulk: viaBulk, unsold: Math.max(0, kgOf(grams(all) - grams(viaMarket) - grams(viaBulk))) }; });
  const ahead = Array.from({ length: 4 }, (_, i) => addDays(mondayOf(today), i * 7)).map((w) => { const bs = live.filter((b) => mondayOf(b.harvest_from < today ? today : b.harvest_from) === w); return { week: w, crops: [...new Set(bs.map((b) => b.crop_id))].map((id) => ({ id, name: x.k.cropName(id), kg: add(bs.filter((b) => b.crop_id === id).map((b) => b.expected_kg)) })) }; });
  const farmers = x.k.farmers.filter((f) => f.active).map((f) => { const bs = live.filter((b) => b.farmer_id === f.id), old = done.filter((b) => b.farmer_id === f.id), last = x.logs.filter((l) => l.farmer_id === f.id).map((l) => l.happened_on).sort().at(-1) ?? null; return { id: f.id, name: f.name, phone: f.phone, beds: bs.length, kg: add(bs.map((b) => b.expected_kg)), last, planned: add(old.map((b) => b.expected_kg)), actual: add(old.map((b) => b.actual_kg ?? 0)) }; });
  const rounds = x.tickets.map((t) => { const r = x.rounds.find((z) => z.id === t.round_id)!; return { id: t.id, round: r.name, on: r.harvest_on, status: t.status, kg: add(x.allocs.filter((a) => a.round_id === t.round_id).map((a) => a.kg)), verdict: y.states.get(t.id)?.verdict ?? "cho" as const }; }).sort((a, b) => b.on.localeCompare(a.on));
  const names = (id: string) => x.k.cropName(id), took = x.allocs.filter((a) => a.actual_kg !== null);
  return {
    today, coop: x.coop, weeks: week, ahead, farmers, tickets: rounds, auto: x.auto.slice(-6).reverse(), autoCount: x.auto.length,
    beds: live.map((b) => ({ id: b.id, cropId: b.crop_id, crop: names(b.crop_id), photo: x.k.cropPhoto(b.crop_id), plot: `${x.k.farmerName(b.farmer_id)}, ${x.k.plotName(b.plot_id).toLowerCase()}`, area: b.area_m2, kg: b.expected_kg, sownOn: b.sown_on, from: b.harvest_from, to: b.harvest_to, quarantine: b.quarantine_until })),
    left: add(y.supply.map((b) => b.leftKg)), growing: add(live.map((b) => b.expected_kg)), rescueKg: add(y.rescue.map((l) => l.kg)), paid: x.payouts.reduce((s, p) => s + p.amount, 0), sales: took.length ? await db.system(async (r) => { const items = new Map((await r.list("preorder_items", { id: took.map((a) => a.preorder_item_id) })).map((i) => [i.id, i.price_per_kg])); return Math.round(took.reduce((s, a) => s + (a.actual_kg ?? 0) * (items.get(a.preorder_item_id) ?? 0), 0)); }) : 0,
    tasks: managerTasks({ today, tickets: rounds, rescue: y.rescue.map((l) => ({ crop: names(l.batch.crop_id), kg: l.kg, on: l.harvestOn, stage: l.stage })), sowing: x.plans.length, late: live.filter((b) => b.harvest_to < today).map((b) => ({ id: b.id, farmer: x.k.farmerName(b.farmer_id), crop: names(b.crop_id), to: b.harvest_to })), questions: x.questions, claims: x.claims, moneyWaiting: x.bank ? 0 : x.wait, auto: x.coop.auto, setup: { gather: x.coop.gather_point !== "Chưa khai" && !!x.coop.gather_point, farmers: farmers.length, photo: !!x.coop.photo_id } }),
  };
}

export interface FlowStep { key: string; name: string; big: string; small: string; auto: boolean; href: string }
/** Một đơn đi qua sáu chặng, mỗi chặng đang có bao nhiêu. Không ai phải đẩy tay. */
async function marketFlow(r: Reader, now: Date): Promise<FlowStep[]> {
  const s = await getSettings(r), rounds = await r.list("sale_rounds"), open = rounds.filter((x) => x.status === "open" && x.lock_at > now.toISOString()), on = new Set(rounds.filter((x) => x.status !== "done").map((x) => x.id)), orders = (await r.list("preorders")).filter((o) => on.has(o.round_id) && o.status !== "cancelled"), n = (...k: string[]) => orders.filter((o) => k.includes(o.status)).length, tickets = (await r.list("harvest_tickets")).filter((t) => on.has(t.round_id)), ships = (await r.list("shipments")).filter((x) => ["waiting", "picked", "moving", "failed"].includes(x.status)), money = await coopMoney(r, now), sum = (f: (m: (typeof money)[number]) => boolean) => money.filter(f).reduce((t, m) => t + m.net, 0), month = new Date(now.getTime() - 30 * 86400000).toISOString();
  return [
    { key: "nhan", name: "Nhận đơn", big: `${open.length} đợt`, small: open.length ? `${n("placed", "paid")} đơn đang giữ chỗ` : "Chưa mở đợt nào", auto: s.autoRound.on, href: "/dieu-phoi/dot" },
    { key: "tien", name: "Khách trả tiền", big: `${n("paid")} đơn`, small: n("placed") ? `${n("placed")} đơn chờ tiền` : "Không đơn nào thiếu", auto: true, href: "/dieu-phoi/dot" },
    { key: "hai", name: "HTX hái", big: `${n("matched", "harvesting")} đơn`, small: `${tickets.filter((t) => t.status === "gathered").length} trên ${tickets.length} phiếu xong`, auto: true, href: "/dieu-phoi/dot" },
    { key: "giao", name: "Giao tới nhà", big: `${ships.length} giỏ`, small: ships.some((x) => x.status === "failed") ? `${ships.filter((x) => x.status === "failed").length} giỏ hẹn giao lại` : ships.length ? "Đang trên đường" : "Chưa có giỏ nào", auto: s.autoDeliver && s.ship.autoAssign, href: "/dieu-phoi/giao" },
    { key: "giu", name: "Chờ khách góp ý", big: tien(sum((m) => m.state === "hold" || m.state === "claim")), small: `Giữ ${s.pay.holdDays} ngày`, auto: true, href: "/dieu-phoi/tien" },
    { key: "ve", name: "Tiền về HTX", big: tien(money.filter((m) => m.paid && m.paid.created_at > month).reduce((t, m) => t + m.net, 0)), small: sum((m) => m.state === "ready" || m.state === "sending") ? `${tien(sum((m) => m.state === "ready" || m.state === "sending"))} tới lượt` : "30 ngày qua", auto: s.pay.auto, href: "/dieu-phoi/tien" },
  ];
}
export async function marketHome(db: Database, user: User) {
  requireRole(user, "coordinator");
  const now = await db.now(), today = vnDate(now), settings = await db.system(getSettings), steps = await readiness(db), x0 = { bankAuto: !!steps.find((s) => s.key === "sepay")?.ok, payOut: !!steps.find((s) => s.key === "payos")?.ok }, flow = await db.system((r) => marketFlow(r, now));
  return db.system(async (r: Reader) => {
    const names = await nameMaps(r), rounds = (await r.list("sale_rounds")).sort((a, b) => a.harvest_on.localeCompare(b.harvest_on)), orders = await r.list("preorders"), items = await r.list("preorder_items"), tickets = await r.list("harvest_tickets"), s = await loadSupply(r), byOrder = new Map<string, typeof items>();
    for (const i of items) byOrder.set(i.preorder_id, [...(byOrder.get(i.preorder_id) ?? []), i]);
    const value = (o: { id: string }) => orderTotal(byOrder.get(o.id) ?? []), kg = (o: { id: string }) => add((byOrder.get(o.id) ?? []).map((i) => i.kg)), good = orders.filter((o) => o.status !== "cancelled"), seen = new Set<string>();
    const perRound = rounds.map((x) => { const os = good.filter((o) => o.round_id === x.id), homes = [...new Set(os.map((o) => o.household_id))], fresh = homes.filter((h) => !seen.has(h)).length; homes.forEach((h) => seen.add(h)); return { id: x.id, name: x.name, status: x.status, harvestOn: x.harvest_on, orders: os.length, kg: add(os.map(kg)), money: os.reduce((t, o) => t + value(o), 0), fresh, back: homes.length - fresh }; });
    const current = rounds.find((x) => x.status === "matched") ?? s.openRounds.find((x) => x.open_at <= now.toISOString()) ?? null, open = s.openRounds.find((x) => x.lock_at > now.toISOString()) ?? null;
    const stock = open ? s.pools.filter((p) => p.roundId === open.id && p.capacityKg > 0).map((p) => ({ id: p.cropId, name: names.crop(p.cropId), booked: p.reservedKg, left: p.leftKg })).sort((a, b) => b.booked + b.left - a.booked - a.left) : [];
    const rescue = (await rescueList(r, today)).filter((l) => l.stage !== "none"), complaints = await r.list("complaints"), reviews = await r.list("reviews"), payouts = (await payoutTable(r)).filter((p) => !p.paid), refunds = orders.filter((o) => o.refund_due > 0), day = vnDate(now), failed = (await r.list("job_runs", { ran_on: day })).filter((j) => !j.ok && j.detail !== "đang chạy").map((j) => j.job);
    const finished = perRound.filter((p) => p.status === "done"), took = (await r.list("allocations", { status: "active" })), share = [...new Set(took.map((a) => a.cooperative_id))].map((id) => ({ id, name: names.cooperative(id), kg: add(took.filter((a) => a.cooperative_id === id).map((a) => a.actual_kg ?? a.kg)) })).sort((a, b) => b.kg - a.kg);
    return {
      today, now: now.toISOString(), steps, flow, did: (await db.system((r) => r.list("audit_logs", undefined, 400))).filter((a) => a.actor_id === SYSTEM.id && a.action !== "Đổi ngày hái").slice(-5).reverse(), perRound, finished, stock, share, open, current: current && { ...current, match_input: null, counts: Object.fromEntries(["placed", "paid", "matched", "harvesting", "delivering", "delivered", "cancelled"].map((k) => [k, orders.filter((o) => o.round_id === current.id && o.status === k).length])), tickets: tickets.filter((t) => t.round_id === current.id).map((t) => ({ coop: names.cooperative(t.cooperative_id), status: t.status })) },
      rating: reviews.length ? { mean: reviews.reduce((t, x) => t + x.rating, 0) / reviews.length, n: reviews.length } : null, homes: new Set(good.map((o) => o.household_id)).size, allHomes: (await r.list("households")).length, autoRound: settings.autoRound, autoDeliver: settings.autoDeliver,
      tasks: marketTasks({ today, now: now.toISOString(), autoRound: settings.autoRound.on, noBank: !settings.bank,
        rounds: rounds.filter((x) => x.status !== "done").map((x) => { const os = orders.filter((o) => o.round_id === x.id), wait = os.filter((o) => o.status === "placed"), ts = tickets.filter((t) => t.round_id === x.id); return { id: x.id, name: x.name, status: x.status, lockAt: x.lock_at, harvestOn: x.harvest_on, deliverOn: x.deliver_on, waiting: wait.length, waitingMoney: wait.reduce((t, o) => t + value(o) - o.paid_amount, 0), delivering: os.filter((o) => o.status === "delivering").length, allGathered: ts.length > 0 && ts.every((t) => t.status === "gathered"), ticketsLeft: ts.filter((t) => t.status !== "gathered").map((t) => names.cooperative(t.cooperative_id)) }; }),
        issues: (await r.list("order_issues", { status: "pending" })).length, lostMoney: (await r.list("payments", { status: "unmatched" })).length, refunds: { n: refunds.length, money: refunds.reduce((t, o) => t + o.refund_due, 0) }, payouts: { n: payouts.length, money: payouts.reduce((t, p) => t + p.net, 0) }, complaints: complaints.filter((c) => c.status === "open" && c.stage === "market").length, autoDeliver: settings.autoDeliver, bankAuto: x0.bankAuto, payOut: x0.payOut, failedPays: (await r.list("transfers", { status: "failed" })).length, applications: (await r.list("coop_applications", { status: "new" })).length, drafts: (await draftGroups(r)).length, questions: (await r.list("questions", { status: "open" })).length, rescueKg: add(rescue.map((l) => l.kg)), failedJobs: failed }),
    };
  });
}
