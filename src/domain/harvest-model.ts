/**
 * Mô hình tự học ngày hái, học từ sổ cũ của chính HTX.
 * Ý tưởng: trời ấm rau lớn nhanh. Máy tự tìm hai số cho mỗi loại rau: dưới bao nhiêu độ thì rau gần như không lớn (base),
 * và cần cộng đủ bao nhiêu nhiệt thì hái được (need). Khoảng hái sớm, muộn lấy từ chính những lần máy đoán lệch.
 */
import { addDays, diffDays, ngay } from "./dates";
import { forecastByDays, forecastByHeat, type DayTemp, type Window } from "./forecast";

export interface PastRow { sownOn: string; harvestedOn: string }
/** early, late: số ngày cộng vào ngày máy đoán để ra đầu và cuối khoảng hái. */
export interface HarvestModel { base: number; need: number; early: number; late: number; rows: number; at: string; note: string }
export interface HeatCrop { base_temp: number; gdd_min: number; gdd_max: number }
export interface LearnSetup { minRows: number; holdout: number; /** Đứng ở ngày thứ mấy sau gieo để đoán. */ standDay: number; /** Giữ nhiệt nền gần số đang có, trừ khi sổ nói khác rõ ràng. */ pull: number; averageOver: number }

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const quantile = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.round((s.length - 1) * q)]; };
const LONGEST = 200;

/** Nhiệt độ các ngày. Chỉ được nhìn tới ngày `known`; ngày sau đó lấy trung bình cùng mùa các năm trước, không có thì lấy mấy ngày gần nhất. */
export class Climate {
  private day = new Map<string, number>(); private dates: string[]; private memo = new Map<string, number | null>();
  constructor(temps: DayTemp[], private averageOver = 7) {
    for (const t of temps) this.day.set(t.date, (t.tmin + t.tmax) / 2);
    this.dates = [...this.day.keys()].sort();
  }
  /** Trạm đo thỉnh thoảng nghỉ một hai ngày, nên chấp nhận thiếu tới một phần mười. */
  covers(from: string, to: string) { let all = 0, miss = 0; for (let d = from; d <= to; d = addDays(d, 1)) { all++; if (!this.day.has(d)) miss++; } return miss * 10 <= all; }
  at(date: string, known: string): number | null {
    if (date <= known) { const x = this.day.get(date); if (x !== undefined) return x; }
    const key = `${date}|${known}`, old = this.memo.get(key);
    if (old !== undefined) return old;
    const same: number[] = [];
    for (let y = 1; y <= 5; y++) for (let k = -7; k <= 7; k++) { const d = addDays(date, -365 * y + k), x = d <= known ? this.day.get(d) : undefined; if (x !== undefined) same.push(x); }
    const out = same.length >= 10 ? mean(same) : this.recent(known);
    this.memo.set(key, out);
    return out;
  }
  private recent(known: string) { const k = this.dates.findLastIndex((d) => d <= known); return k < 0 ? null : mean(this.dates.slice(Math.max(0, k + 1 - this.averageOver), k + 1).map((d) => this.day.get(d)!)); }
}
/** Bao nhiêu ngày thì cộng đủ nhiệt (có phần lẻ). Trời lạnh quá không đủ thì null. */
function daysToHeat(temp: (n: number) => number | null, base: number, need: number): number | null {
  let sum = 0;
  for (let n = 1; n <= LONGEST; n++) {
    const t = temp(n); if (t === null) return null;
    const add = Math.max(0, t - base);
    if (sum + add >= need) return n - 1 + (need - sum) / add;
    sum += add;
  }
  return null;
}
const guess = (c: Climate, sownOn: string, m: { base: number; need: number }, known: string) => daysToHeat((n) => c.at(addDays(sownOn, n), known), m.base, m.need);

/** Khoảng hái máy đoán cho một lứa, khi chỉ biết nhiệt độ tới ngày `known`. */
export function forecastByModel(sownOn: string, c: Climate, m: Pick<HarvestModel, "base" | "need" | "early" | "late">, known: string): Window | null {
  const n = guess(c, sownOn, m, known);
  return n === null ? null : { from: addDays(sownOn, Math.max(1, Math.round(n + m.early))), to: addDays(sownOn, Math.max(1, Math.round(n + m.late))) };
}

/** Dạy: thử từng nhiệt nền 0–16 độ, giữ số cho tổng lệch nhỏ nhất. */
export function fitHarvest(rows: PastRow[], c: Climate, priorBase: number, set: LearnSetup): Omit<HarvestModel, "at" | "note"> | null {
  const list = rows.map((r) => { const days = diffDays(r.harvestedOn, r.sownOn); return { ...r, days, temps: Array.from({ length: days }, (_, i) => c.at(addDays(r.sownOn, i + 1), r.harvestedOn) ?? NaN) }; }).filter((r) => r.temps.every(Number.isFinite));
  if (!list.length) return null;
  let best: { base: number; need: number; cost: number } | null = null;
  for (let base = 0; base <= 16; base++) {
    const heat = list.map((r) => r.temps.reduce((s, t) => s + Math.max(0, t - base), 0)), need = mean(heat);
    if (need <= 0) continue;
    // Lệch nhiệt đổi ra lệch ngày: chia cho nhiệt mỗi ngày của chính lứa đó.
    const cost = list.reduce((s, r, i) => s + ((heat[i] - need) / Math.max(0.5, heat[i] / r.days)) ** 2, 0) + set.pull * (base - priorBase) ** 2;
    if (!best || cost < best.cost) best = { base, need, cost };
  }
  if (!best) return null;
  const off = list.flatMap((r) => { const n = guess(c, r.sownOn, best, addDays(r.sownOn, set.standDay)); return n === null ? [] : [r.days - n]; });
  if (!off.length) return null;
  // Bỏ 10% lứa lệch sớm nhất và 10% lệch muộn nhất; khoảng hái rộng ít nhất 3 ngày, như cách chỉnh theo sổ.
  const early = quantile(off, 0.1), late = Math.max(early + 3, quantile(off, 0.9)), r1 = (x: number) => Math.round(x * 10) / 10;
  return { base: best.base, need: Math.round(best.need), early: r1(early), late: r1(late), rows: list.length };
}

export type Way = "chung" | "nhiet" | "so" | "may";
export const WAY_VN: Record<Way, string> = { chung: "Số ngày chung", nhiet: "Nhiệt độ, số giả định", so: "Số ngày theo sổ HTX", may: "Máy học từ sổ HTX" };
export interface WayScore { way: Way; hits: number; /** Trung bình lệch mấy ngày so với giữa khoảng đoán. */ missDays: number; width: number }
export interface Trial { train: number; test: number; skipped: number; scores: WayScore[]; model: HarvestModel; better: boolean; lines: { sownOn: string; harvestedOn: string; days: number; guess: Partial<Record<Way, Window>> }[]; note: string }

/**
 * Chấm công bằng: học trên các lứa cũ hơn, thử trên các lứa mới hơn. Khi thử, máy đứng ở ngày thứ `standDay` sau gieo
 * và không được nhìn nhiệt độ của những ngày sau đó. Bốn cách cùng làm trên đúng các lứa đó.
 */
export function tryHarvest(rows: PastRow[], temps: DayTemp[], crop: HeatCrop & { days_min: number; days_max: number }, set: LearnSetup, today: string): Trial | null {
  const c = new Climate(temps, set.averageOver), list = rows.filter((r) => c.covers(r.sownOn, r.harvestedOn)).sort((a, b) => a.sownOn.localeCompare(b.sownOn));
  if (list.length < set.minRows) return null;
  const cut = list.length - Math.max(2, Math.round(list.length * set.holdout)), test = list.slice(cut);
  // Lứa học phải hái xong trước khi lứa thử đầu tiên được gieo, kẻo máy biết trước chuyện chưa xảy ra.
  const train = list.slice(0, cut).filter((r) => r.harvestedOn < test[0].sownOn), days = train.map((r) => diffDays(r.harvestedOn, r.sownOn));
  if (train.length < 5) return null;
  const m = fitHarvest(train, c, crop.base_temp, set), full = fitHarvest(list, c, crop.base_temp, set);
  if (!m || !full) return null;
  const lo = quantile(days, 0.1), hi = Math.max(lo + 3, quantile(days, 0.9));
  const lines = test.map((r) => {
    const known = addDays(r.sownOn, set.standDay), w: Partial<Record<Way, Window>> = { chung: forecastByDays(r.sownOn, crop.days_min, crop.days_max), so: forecastByDays(r.sownOn, lo, hi) };
    const nhiet = forecastByHeat(r.sownOn, temps.filter((t) => t.date <= known), crop, set.averageOver), may = forecastByModel(r.sownOn, c, m, known);
    if (nhiet) w.nhiet = nhiet; if (may) w.may = may;
    return { ...r, days: diffDays(r.harvestedOn, r.sownOn), guess: w };
  });
  const scores = (["chung", "nhiet", "so", "may"] as const).flatMap((way): WayScore[] => {
    const xs = lines.flatMap((l) => { const w = l.guess[way]; return w ? [{ w, on: l.harvestedOn }] : []; });
    if (xs.length < lines.length) return [];
    return [{ way, hits: xs.filter((x) => x.w.from <= x.on && x.on <= x.w.to).length, missDays: mean(xs.map((x) => Math.abs(diffDays(x.on, x.w.from) - diffDays(x.w.to, x.w.from) / 2))), width: mean(xs.map((x) => diffDays(x.w.to, x.w.from) + 1)) }];
  });
  const may = scores.find((s) => s.way === "may"), other = scores.filter((s) => s.way !== "may");
  // Phải lệch ít hơn mọi cách kia, và không trúng ít hơn cách nào, thì mới đề nghị.
  const better = !!may && other.every((o) => may.missDays < o.missDays && may.hits >= o.hits);
  const note = `Học ${train.length} lứa cũ, thử ${test.length} lứa gieo từ ${ngay(test[0].sownOn)}/${test[0].sownOn.slice(0, 4)}.`;
  return { train: train.length, test: test.length, skipped: rows.length - list.length, scores, better, lines, note, model: { ...full, at: today, note } };
}
