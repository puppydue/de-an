/** Kế hoạch gieo (mục 4.5): máy đề xuất, HTX sửa, duyệt hoặc từ chối. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { addDays, grams, isDate, kgOf, mondayOf, ngay, vnDate } from "@/domain/dates";
import { harvestWeekOf, inSeason, planSowing, plotProblem, type SowPlot } from "@/domain/sowing";
import { AppError, audit, fail, must, newId, notify, requireOwn, requireRole, type Actor } from "./core";
import { insertBatch } from "./farm";

async function sowPlots(w: Writer, coopId: string): Promise<SowPlot[]> {
  const farmers = new Map((await w.list("farmers", { cooperative_id: coopId })).map((f) => [f.id, f.name])), crops = new Map((await w.list("crops")).map((c) => [c.id, c]));
  const batches = (await w.list("crop_batches", { cooperative_id: coopId }));
  return (await w.list("plots", { cooperative_id: coopId, active: true })).map((p) => {
    const last = batches.filter((b) => b.plot_id === p.id).map((b) => ({ b, free: b.status === "growing" ? b.harvest_to : b.actual_harvest_on ?? b.sown_on })).sort((a, b) => a.free.localeCompare(b.free)).at(-1);
    const crop = last && crops.get(last.b.crop_id)!;
    return { id: p.id, name: p.name, farmerId: p.farmer_id, farmerName: farmers.get(p.farmer_id)!, areaM2: p.area_m2, restDays: p.rest_days, last: last && crop ? { family: crop.family, cropName: crop.name, freeFrom: last.free, growing: last.b.status === "growing" } : null };
  });
}

/** Tính đề xuất cho một HTX. Chỉ dùng số liệu của chính HTX đó và tổng gói tuần chia đều. */
export async function proposeSowing(w: Writer, now: Date, actor: Actor, coopId: string) {
  const today = vnDate(now), coop = await must(w.get("cooperatives", coopId), "HTX"), crops = await w.list("crops", { active: true }), coopCount = Math.max(1, (await w.list("cooperatives", { active: true })).length);
  const plans = await w.list("weekly_plans", { status: "active" }), commits = await w.list("commitments", { cooperative_id: coopId, status: "active" });
  const batches = await w.list("crop_batches", { cooperative_id: coopId, status: "growing" });
  const from = addDays(today, -28), rounds = new Set((await w.list("sale_rounds")).filter((r) => r.status !== "open" && r.harvest_on >= from && r.harvest_on <= today).map((r) => r.id));
  const loose = new Set((await w.list("preorders", { weekly_plan_id: null })).map((o) => o.id));
  const sold = (await w.list("allocations", { cooperative_id: coopId, status: "active" })).filter((a) => rounds.has(a.round_id) && loose.has(a.preorder_id));
  // Rau khách đã đặt mà chợ không đủ cũng là nhu cầu. Chia đều cho các HTX, như gói tuần.
  const short = (await w.list("order_issues", { cause: "shortage" })).filter((i) => rounds.has(i.round_id) && loose.has(i.preorder_id));
  const sum = (xs: number[]) => kgOf(xs.reduce((s, x) => s + grams(x), 0));
  const lines = planSowing({
    firstSowOn: addDays(mondayOf(today), 7), weeks: GIA_DINH.sowingWeeks, lossRate: coop.loss_rate, crops, plots: await sowPlots(w, coopId),
    demand: (cropId, week) => ({
      weeklyPlanKg: sum(plans.flatMap((p) => p.items.filter((i) => i.crop_id === cropId).map((i) => i.kg))) / coopCount,
      wholesaleKg: sum(commits.filter((c) => c.crop_id === cropId && mondayOf(c.deliver_on) === week).map((c) => c.kg)),
      looseAverageKg: sum(sold.filter((a) => a.crop_id === cropId).map((a) => a.kg)) / 4,
      shortKg: Math.round((sum(short.filter((i) => i.crop_id === cropId).map((i) => i.kg)) / 4 / coopCount) * 10) / 10,
      growingKg: sum(batches.filter((b) => b.crop_id === cropId && midWeek(b.harvest_from, b.harvest_to) === week).map((b) => b.expected_kg)),
    }),
  });
  for (const old of await w.list("sowing_plans", { cooperative_id: coopId, status: "proposed" })) await w.update("sowing_plans", old.id, { status: "rejected", reason: `Đã thay bằng đề xuất mới. ${old.reason}` });
  const runId = newId("KH");
  for (const l of lines) await w.insert("sowing_plans", { id: newId("KG"), run_id: runId, cooperative_id: coopId, crop_id: l.cropId, plot_id: l.plotId, farmer_id: l.farmerId, sow_on: l.sowOn, harvest_week: l.harvestWeek, area_m2: l.areaM2, need_kg: l.needKg, status: l.status, reason: l.reason, batch_id: null, created_at: now.toISOString(), verdict: null, verdict_note: null, parts: l.parts });
  const proposed = lines.filter((l) => l.status === "proposed").length;
  await audit(w, now, actor, { entity: "sowing_plan", entity_id: runId, cooperative_id: coopId, action: "Tính kế hoạch gieo", reason: `${proposed} dòng đề xuất, chờ HTX duyệt` });
  return { runId, proposed };
}
/** Một lứa chỉ tính vào tuần chứa điểm giữa khoảng hái, để không cộng hai lần. */
const midWeek = (from: string, to: string) => mondayOf(addDays(from, Math.floor((Date.parse(to) - Date.parse(from)) / 86400000 / 2)));

export async function runSowing(db: Database, user: User) {
  requireRole(user, "manager");
  const now = await db.now();
  return db.write((w) => proposeSowing(w, now, user, user.cooperative_id!));
}
export async function approveSowing(db: Database, user: User, i: { id: string; areaM2: number; sowOn: string; plotId: string }) {
  requireRole(user, "manager");
  const now = await db.now();
  if (!isDate(i.sowOn) || i.sowOn < vnDate(now)) fail("Ngày gieo phải từ hôm nay trở đi.");
  return db.write(async (w) => {
    const p = await must(w.get("sowing_plans", i.id), "đề xuất");
    requireOwn(user, { cooperative_id: p.cooperative_id });
    if (p.status !== "proposed") fail("Đề xuất này đã xử lý hoặc đã có bản mới hơn.");
    const plot = (await sowPlots(w, p.cooperative_id)).find((x) => x.id === i.plotId) ?? fail("Luống này không thuộc HTX."), crop = (await w.get("crops", p.crop_id))!;
    if (!inSeason(crop, i.sowOn)) fail(`${crop.name} trái mùa vào ngày này.`);
    const problem = plotProblem(plot, crop, i.sowOn);
    if (problem) fail(problem);
    const edited = i.areaM2 !== p.area_m2 || i.sowOn !== p.sow_on || i.plotId !== p.plot_id;
    const batchId = await insertBatch(w, now, user, { cropId: p.crop_id, plotId: i.plotId, sownOn: i.sowOn, areaM2: i.areaM2 }, `HTX duyệt kế hoạch gieo ${p.id}`);
    await w.update("sowing_plans", p.id, { status: "approved", batch_id: batchId, area_m2: i.areaM2, sow_on: i.sowOn, plot_id: i.plotId, farmer_id: plot.farmerId, harvest_week: harvestWeekOf(crop, i.sowOn) });
    await audit(w, now, user, { entity: "sowing_plan", entity_id: p.id, cooperative_id: p.cooperative_id, action: edited ? "Sửa và duyệt kế hoạch gieo" : "Duyệt kế hoạch gieo", reason: `${crop.name}, ${i.areaM2} m², ${plot.name} của ${plot.farmerName}; tạo lứa ${batchId}` });
    await notify(w, now, { farmer_id: plot.farmerId, kind: "to_sow", ref: p.id, title: `Gieo ${crop.name.toLowerCase()} ngày ${ngay(i.sowOn)}`, body: `HTX đã duyệt: ${plot.name}, ${i.areaM2} m². Lứa mới đã có sẵn trong sổ của bạn.`, link: "/nong-ho/mua-vu" });
    return batchId;
  });
}
/** Quản lý xem cả bảng, bỏ chọn dòng không ưng rồi duyệt một lượt. Dòng nào vướng luật thì để lại và nói vì sao. */
export async function approveMany(db: Database, user: User, ids: string[]) {
  requireRole(user, "manager");
  if (!ids.length) fail("Hãy chọn ít nhất một dòng.");
  const plans = await db.read(user, (r) => r.list("sowing_plans", { id: ids.slice(0, 60), status: "proposed" })), stuck: string[] = [];
  let ok = 0;
  for (const p of plans.sort((a, b) => a.sow_on.localeCompare(b.sow_on))) try { await approveSowing(db, user, { id: p.id, areaM2: p.area_m2, sowOn: p.sow_on, plotId: p.plot_id! }); ok++; } catch (e) { if (!(e instanceof AppError)) throw e; stuck.push(e.message); }
  return { ok, stuck };
}
/** HTX chấm đề xuất có hợp lý không, để đo phần kế hoạch gieo khi chưa chờ được hết một vụ. */
export async function judgeSowing(db: Database, user: User, id: string, verdict: string, note: string) {
  requireRole(user, "manager");
  const now = await db.now();
  if (verdict !== "fit" && verdict !== "unfit") return fail("Hãy chọn hợp lý hoặc chưa hợp lý.");
  return db.write(async (w) => {
    const p = await must(w.get("sowing_plans", id), "đề xuất");
    requireOwn(user, { cooperative_id: p.cooperative_id });
    if (p.status === "excluded") fail("Dòng này máy đã loại, không cần chấm.");
    await w.update("sowing_plans", p.id, { verdict, verdict_note: note.trim().slice(0, 300) || null });
    await audit(w, now, user, { entity: "sowing_plan", entity_id: p.id, cooperative_id: p.cooperative_id, action: verdict === "fit" ? "Chấm: đề xuất hợp lý" : "Chấm: đề xuất chưa hợp lý", reason: note.trim().slice(0, 300) || "Không ghi thêm" });
  });
}
export async function rejectSowing(db: Database, user: User, id: string, reason: string) {
  requireRole(user, "manager");
  const now = await db.now(), why = reason.trim().slice(0, 300) || fail("Hãy ghi lý do từ chối.");
  return db.write(async (w) => {
    const p = await must(w.get("sowing_plans", id), "đề xuất");
    requireOwn(user, { cooperative_id: p.cooperative_id });
    if (p.status !== "proposed") fail("Đề xuất này đã xử lý rồi.");
    await w.update("sowing_plans", p.id, { status: "rejected", reason: `HTX từ chối: ${why}. ${p.reason}` });
    await audit(w, now, user, { entity: "sowing_plan", entity_id: p.id, cooperative_id: p.cooperative_id, action: "Từ chối kế hoạch gieo", reason: why });
  });
}
