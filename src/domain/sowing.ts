import { addDays, mondayOf, monthOf, ngay, soKg } from "./dates";

export interface Demand { weeklyPlanKg: number; wholesaleKg: number; looseAverageKg: number; growingKg: number; /** Đơn lẻ từng đặt mà thiếu rau, trung bình một tuần. */ shortKg?: number }

/** Mục 4.5: 60 kg nhu cầu, đang trồng 25, hao hụt 20% -> 43,75 kg. */
export const needToSowKg = (d: Demand, lossRate: number) => Math.max(0, d.weeklyPlanKg + d.wholesaleKg + d.looseAverageKg + (d.shortKg ?? 0) - d.growingKg) / (1 - lossRate);
/** Diện tích, làm tròn LÊN bội số của 5. 43,75 kg ÷ 1,5 kg/m² -> 30 m². */
export const areaFor = (kg: number, yieldPerM2: number) => Math.ceil(kg / yieldPerM2 / 5 - 1e-9) * 5;

export interface SowCrop { id: string; name: string; family: string; days_min: number; days_max: number; yield_kg_m2: number; sow_months: number[] }
export interface SowPlot { id: string; name: string; farmerId: string; farmerName: string; areaM2: number; restDays: number; last: { family: string; cropName: string; freeFrom: string; growing: boolean } | null }

/** Vì sao luống này không gieo được loại rau này vào ngày này. null = gieo được. */
export function plotProblem(plot: SowPlot, crop: SowCrop, sowOn: string): string | null {
  if (!plot.last) return null;
  const ready = addDays(plot.last.freeFrom, plot.restDays);
  if (sowOn < ready) return `${plot.last.growing ? `Đang có ${plot.last.cropName.toLowerCase()}, dự kiến xong ${ngay(plot.last.freeFrom)}` : `Mới thu hoạch ${ngay(plot.last.freeFrom)}`}; đất cần nghỉ ${plot.restDays} ngày, sớm nhất gieo ${ngay(ready)}.`;
  if (plot.last.family === crop.family) return `Vụ trước trồng ${plot.last.cropName.toLowerCase()}, cùng ${crop.family.toLowerCase()}; trồng lại dễ sâu bệnh.`;
  return null;
}
export const inSeason = (crop: SowCrop, sowOn: string) => crop.sow_months.includes(monthOf(sowOn));
export const harvestWeekOf = (crop: SowCrop, sowOn: string) => mondayOf(addDays(sowOn, Math.round((crop.days_min + crop.days_max) / 2)));

/** Từng con số làm nên một đề xuất, để trang hiện thành ô. note: một câu ngắn vì sao. */
export interface SowParts extends Demand { lossPercent: number; areaM2: number; note: string }
export interface SowLine { parts: SowParts; status: "proposed" | "excluded" | "unmet"; cropId: string; plotId: string | null; farmerId: string | null; sowOn: string; harvestWeek: string; areaM2: number; needKg: number; reason: string }

/** Lập đề xuất cho vài tuần liền. Tuần thứ k ưu tiên hộ thứ k, nên các hộ gieo lệch nhau một tuần. */
export function planSowing(input: { firstSowOn: string; weeks: number; lossRate: number; crops: SowCrop[]; plots: SowPlot[]; demand: (cropId: string, harvestWeek: string) => Demand }): SowLine[] {
  const lines: SowLine[] = [], used = new Set<string>();
  const farmers = [...new Set(input.plots.map((p) => p.farmerId))].sort();
  for (let k = 0; k < input.weeks; k++) {
    const sowOn = addDays(input.firstSowOn, 7 * k);
    const jobs = input.crops.map((crop) => {
      const harvestWeek = harvestWeekOf(crop, sowOn), d = input.demand(crop.id, harvestWeek);
      const needKg = needToSowKg(d, input.lossRate);
      return { crop, harvestWeek, d, needKg, area: areaFor(needKg, crop.yield_kg_m2) };
    }).filter((j) => j.area > 0).sort((a, b) => b.area - a.area || a.crop.id.localeCompare(b.crop.id));

    for (const { crop, harvestWeek, d, needKg, area } of jobs) {
      const base = { cropId: crop.id, sowOn, harvestWeek, needKg: Math.round(needKg * 100) / 100 }, parts = (note: string): SowParts => ({ ...d, lossPercent: Math.round(input.lossRate * 100), areaM2: area, note });
      const why = `Tuần ${ngay(harvestWeek)} cần ${soKg(d.weeklyPlanKg + d.wholesaleKg + d.looseAverageKg + (d.shortKg ?? 0))} (gói tuần ${soKg(d.weeklyPlanKg)}, đơn sỉ ${soKg(d.wholesaleKg)}, đơn lẻ trung bình ${soKg(d.looseAverageKg)}${d.shortKg ? `, khách đặt mà thiếu rau ${soKg(d.shortKg)}` : ""}), đang trồng ${soKg(d.growingKg)}; tính hao hụt ${Math.round(input.lossRate * 100)}% thì gieo ${area} m².`;
      if (!inSeason(crop, sowOn)) {
        lines.push({ ...base, status: "excluded", plotId: null, farmerId: null, areaM2: area, parts: parts(`Trái mùa vào tháng ${monthOf(sowOn)}.`), reason: `${crop.name} trái mùa vào tháng ${monthOf(sowOn)}. ${why}` });
        continue;
      }
      let left = area;
      const order = farmers.map((_, i) => farmers[(i + k) % farmers.length]);
      for (const f of order) for (const plot of input.plots.filter((p) => p.farmerId === f).sort((a, b) => a.id.localeCompare(b.id))) {
        if (used.has(plot.id)) continue;
        const problem = plotProblem(plot, crop, sowOn);
        if (problem) { lines.push({ ...base, status: "excluded", plotId: plot.id, farmerId: f, areaM2: plot.areaM2, parts: parts(problem), reason: problem }); continue; }
        if (left <= 0) continue;
        const m2 = Math.min(left, plot.areaM2);
        used.add(plot.id); left -= m2;
        lines.push({ ...base, status: "proposed", plotId: plot.id, farmerId: f, areaM2: m2, parts: parts("Đất đã nghỉ đủ, không trùng họ rau vụ trước."), reason: `${why} ${plot.name} của ${plot.farmerName} đã nghỉ đủ, không trùng họ rau vụ trước.` });
      }
      if (left > 0) lines.push({ ...base, status: "unmet", plotId: null, farmerId: null, areaM2: left, parts: parts("Hết luống phù hợp."), reason: `Còn thiếu ${left} m² ${crop.name.toLowerCase()} vì hết luống phù hợp. ${why}` });
    }
  }
  return lines;
}
