/** Số liệu cho báo cáo (mục 10). Điều phối xem toàn bộ; quản lý HTX chỉ xem phần của mình. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import type { MatchSnapshot, SaleRound, User } from "@/data/types";
import { backtest } from "@/domain/backtest";
import { grams, kgOf, mondayOf, soKg, vnDate } from "@/domain/dates";
import { matchOrders, matchSeparately, summarize, type MatchBasket, type MatchBatch, type MatchSummary } from "@/domain/matching";
import { forecastAccuracy, forecastBefore, onTimeRate, preorderedRate, ratio, reorderRate, suggestedRate, type ForecastSample, type Ratio } from "@/domain/metrics";
import { nameMaps, requireRole } from "./core";
import { loadSupply, previewRound } from "./supply";

export interface Metric { group: string; name: string; value: Ratio; unit: "kg" | "lứa" | "nhà" | "đơn" | "đề xuất"; note: string; /** Mục tiêu trong đề tài. */ target?: number }
export async function getMetrics(db: Database, user: User): Promise<Metric[]> {
  requireRole(user, "coordinator", "manager");
  return db.read(user, async (r) => {
    const batches = await r.list("crop_batches", { status: "harvested" }), allocs = await r.list("allocations", { status: "active" }), forecasts = await r.list("forecasts"), commits = await r.list("commitments", { status: "active" }), plans = await r.list("sowing_plans"), rounds = await r.list("sale_rounds");
    const out: Metric[] = [];
    out.push({ group: "Bán hàng", name: "Kg đã có người đặt trước ngày hái", unit: "kg", note: "Trên tổng kg thu hoạch của các lứa đã xong", value: preorderedRate(batches.map((b) => ({ actualKg: b.actual_kg ?? 0, preorderedKg: kgOf(allocs.filter((a) => a.batch_id === b.id).reduce((s, a) => s + grams(a.kg), 0)) }))) });
    const harvestedKg = kgOf(batches.reduce((s, b) => s + grams(b.actual_kg ?? 0), 0)), unsold = kgOf(batches.reduce((s, b) => s + Math.max(0, grams(b.actual_kg ?? 0) - allocs.filter((a) => a.batch_id === b.id).reduce((t, a) => t + grams(a.actual_kg ?? a.kg), 0) - commits.filter((c) => c.batch_id === b.id).reduce((t, c) => t + grams(c.kg), 0)), 0));
    out.push({ group: "Bán hàng", name: "Rau hái mà không bán được", unit: "kg", note: "Hái trừ đi phần giao qua chợ và phần đã hứa cho khách sỉ, bếp ăn; càng thấp càng tốt", value: ratio(unsold, harvestedKg) });
    if (user.role === "coordinator") {
      const finished = rounds.filter((x) => x.status === "done"), orders = (await r.list("preorders", { round_id: finished.map((x) => x.id) }));
      const kept = orders.filter((o) => o.paid_at && o.status !== "placed" && o.cancel_reason !== "Khách hủy trước giờ khóa"), items = await r.list("preorder_items", { preorder_id: kept.map((o) => o.id) });
      out.push({ group: "Bán hàng", name: "Kg giao đúng hẹn trên kg đã đặt", unit: "kg", target: GIA_DINH.targets.onTime, note: "Các đợt đã xong; giao đúng ngày hẹn; rau thay được khách đồng ý vẫn tính là giao", value: onTimeRate(kept.map((o) => {
        const mine = items.filter((i) => i.preorder_id === o.id), onTime = o.status === "delivered" && o.delivered_at && vnDate(o.delivered_at) <= finished.find((x) => x.id === o.round_id)!.deliver_on;
        return { orderedKg: kgOf(mine.reduce((s, i) => s + grams(i.ordered_kg), 0)), deliveredOnTimeKg: onTime ? kgOf(mine.reduce((s, i) => s + grams(i.kg), 0)) : 0 };
      })) });
      const delivered = await r.list("preorders", { status: "delivered" });
      out.push({ group: "Khách hàng", name: "Gia đình đặt lại", unit: "nhà", target: GIA_DINH.targets.reorder, note: "Nhà có từ 2 đơn đã giao trên số nhà từng nhận rau", value: reorderRate(delivered.map((o) => o.household_id)) });
      out.push({ group: "Khách hàng", name: "Đơn có món được gợi ý", unit: "đơn", target: GIA_DINH.targets.suggested, note: "Không tính đơn đã hủy", value: suggestedRate((await r.list("preorders")).filter((o) => o.status !== "cancelled")) });
    } else out.push({ group: "Bán hàng", name: "Kg hái được trên kg trong phiếu hái", unit: "kg", note: "Phần đơn giao cho HTX của bạn", value: onTimeRate(allocs.filter((a) => a.actual_kg !== null).map((a) => ({ orderedKg: a.kg, deliveredOnTimeKg: a.actual_kg! }))) });
    const samples: ForecastSample[] = batches.filter((b) => b.actual_harvest_on).map((b) => {
      const pick = (method: string) => { const f = forecastBefore(forecasts.filter((x) => x.batch_id === b.id && x.method === method), b.actual_harvest_on!, GIA_DINH.forecastLeadDays); return f && { from: f.harvest_from, to: f.harvest_to }; };
      return { actual: b.actual_harvest_on!, days: pick("days"), gdd: pick("gdd"), learned: pick("learned"), guess: b.farmer_guess_on };
    });
    const acc = forecastAccuracy(samples, GIA_DINH.farmerGuessToleranceDays), note = `Theo lần dự báo cuối cách ngày hái ít nhất ${GIA_DINH.forecastLeadDays} ngày`;
    out.push({ group: "Dự báo ngày hái đúng", name: "Đếm ngày", unit: "lứa", target: GIA_DINH.targets.forecast, note, value: acc.days }, { group: "Dự báo ngày hái đúng", name: "Theo nhiệt độ", unit: "lứa", target: GIA_DINH.targets.forecast, note, value: acc.gdd }, ...(acc.learned.total ? [{ group: "Dự báo ngày hái đúng", name: "Máy học từ sổ HTX", unit: "lứa" as const, target: GIA_DINH.targets.forecast, note, value: acc.learned }] : []), { group: "Dự báo ngày hái đúng", name: "Nông dân đoán", unit: "lứa", note: `Tính là đúng nếu lệch không quá ${GIA_DINH.farmerGuessToleranceDays} ngày`, value: acc.guess });
    const judged = plans.filter((p) => p.verdict);
    out.push({ group: "Kế hoạch gieo", name: "Đề xuất HTX chấm là hợp lý", unit: "đề xuất", note: "Trên các đề xuất HTX đã chấm", value: ratio(judged.filter((p) => p.verdict === "fit").length, judged.length) });
    if (user.role === "coordinator") { const t = await demandTest(r); if (t.realKg > 0) out.push({ group: "Kế hoạch gieo", name: "Đoán nhu cầu tuần tới khớp thực tế", unit: "kg", note: `Đứng ở đầu mỗi tuần cũ, đoán bằng trung bình tối đa 4 tuần trước rồi so với số bán thật; tổng lệch ${soKg(t.missKg)}`, value: ratio(Math.max(0, Math.round((t.realKg - t.missKg) * 10) / 10), t.realKg) }); }
    return out;
  });
}
/** Thử lại cách đoán nhu cầu trên các đợt đã khóa. */
export async function demandTest(r: Reader) {
  const rounds = (await r.list("sale_rounds")).filter((x) => x.status !== "open"), week = new Map(rounds.map((x) => [x.id, mondayOf(x.harvest_on)])), orders = new Set((await r.list("preorders", { round_id: rounds.map((x) => x.id) })).filter((o) => o.status !== "cancelled").map((o) => o.id));
  const sold = (await r.list("allocations", { status: "active" })).filter((a) => orders.has(a.preorder_id) && week.has(a.round_id)).map((a) => ({ week: week.get(a.round_id)!, cropId: a.crop_id, kg: a.kg }));
  return backtest(sold, [...new Set(week.values())], (await r.list("crops")).map((c) => c.id));
}

export interface Comparison { id: string; title: string; note: string; together: MatchSummary; separate: MatchSummary }
/** So khớp nhiều HTX với từng HTX bán riêng, trên cùng bộ đơn và cùng số kg. */
export async function getComparisons(db: Database, user: User): Promise<Comparison[]> {
  requireRole(user, "coordinator");
  return db.system(async (r: Reader) => {
    const names = await nameMaps(r), out: Comparison[] = [], s = await loadSupply(r);
    const add = (id: string, title: string, note: string, batches: MatchBatch[], baskets: MatchBasket[]) => { if (baskets.length) out.push({ id, title, note, together: summarize(batches, baskets, matchOrders(batches, baskets, names)), separate: summarize(batches, baskets, matchSeparately(batches, baskets, names)) }); };
    for (const x of s.openRounds) { const p = await previewRound(r, s, x.id); add(x.id, x.name, "Đợt đang mở: tính thử như thể khóa ngay bây giờ", p.batches, p.baskets); }
    for (const x of (await r.list("sale_rounds")).filter((y): y is SaleRound & { match_input: MatchSnapshot } => y.match_input !== null)) add(x.id, x.name, "Đợt đã khóa: bộ đơn thật lúc khóa", x.match_input.batches, x.match_input.baskets);
    const vd = (id: string, cooperativeId: string, kg: number): MatchBatch => ({ id, cooperativeId, cropId: "cai-ngot", sellableKg: kg, harvestTo: "2026-03-31" });
    add("vi-du", "Ví dụ trong đặc tả", "Số giả định: Túy Loan 35 kg, La Hường 30 kg, 12 giỏ mỗi giỏ 5 kg cải ngọt", [vd("a", "HTX-TL", 35), vd("b", "HTX-LH", 30)], Array.from({ length: 12 }, (_, i) => ({ id: `g${i}`, items: [{ itemId: `g${i}`, cropId: "cai-ngot", kg: 5 }] })));
    return out;
  });
}
