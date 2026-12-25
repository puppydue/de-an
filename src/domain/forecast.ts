import { addDays, diffDays, maxDate } from "./dates";

export interface Window { from: string; to: string }
export interface DayTemp { date: string; tmin: number; tmax: number }

/** Mức 1: đếm ngày. */
export const forecastByDays = (sownOn: string, daysMin: number, daysMax: number): Window => ({ from: addDays(sownOn, daysMin), to: addDays(sownOn, daysMax) });

/** Nhiệt hữu ích của một ngày. */
export const degreeDay = (tmin: number, tmax: number, base: number) => Math.max(0, (tmin + tmax) / 2 - base);

/**
 * Mức 2: cộng dồn nhiệt mỗi ngày tới khi đủ ngưỡng.
 * Ngày chưa có số đo thì lấy trung bình các ngày gần nhất. Không có số đo nào thì trả null (dùng mức 1).
 */
export function forecastByHeat(sownOn: string, temps: DayTemp[], crop: { base_temp: number; gdd_min: number; gdd_max: number }, averageOver = 7): Window | null {
  const sorted = [...temps].sort((a, b) => a.date.localeCompare(b.date));
  if (!sorted.length) return null;
  const last = sorted.slice(-averageOver);
  const typical = last.reduce((s, t) => s + degreeDay(t.tmin, t.tmax, crop.base_temp), 0) / last.length;
  if (typical <= 0) return null;
  const byDate = new Map(sorted.map((t) => [t.date, degreeDay(t.tmin, t.tmax, crop.base_temp)]));
  let sum = 0, from: string | null = null;
  for (let n = 1; n <= 200; n++) {
    const day = addDays(sownOn, n);
    sum += byDate.get(day) ?? typical;
    if (!from && sum >= crop.gdd_min) from = day;
    if (sum >= crop.gdd_max) return { from: from!, to: day };
  }
  return null;
}

/** Ngày hết cách ly muộn nhất trong các lần phun. Phun 22/03, cách ly 7 ngày -> 29/03. */
export function quarantineUntil(sprays: { happened_on: string; quarantine_days: number | null }[]): string | null {
  return sprays.map((s) => addDays(s.happened_on, s.quarantine_days ?? 0)).sort().at(-1) ?? null;
}

export interface ForecastResult extends Window { method: "days" | "gdd" | "manual" | "learned"; quarantine_until: string | null }

/** Chọn mức ưu tiên (sửa tay > máy học từ sổ > số ngày riêng của HTX > nhiệt giả định > số ngày chung) rồi dời theo cách ly. */
export function resolveForecast(input: { days: Window; heat: Window | null; manual: Window | null; quarantine: string | null; learned?: Window | null; /** `days` là số riêng HTX đã chọn. */ ownDays?: boolean }): ForecastResult {
  const method = input.manual ? "manual" : input.learned ? "learned" : input.heat && !input.ownDays ? "gdd" : "days";
  const base = { manual: input.manual, learned: input.learned, gdd: input.heat, days: input.days }[method] ?? input.days;
  const from = maxDate(base.from, input.quarantine);
  return { method, from, to: maxDate(base.to, from), quarantine_until: input.quarantine };
}

/** Luật số 1: chưa hết cách ly thì không được hái. */
export const canHarvest = (today: string, quarantine: string | null) => !quarantine || today >= quarantine;

/** Đã lớn bao nhiêu phần trăm, tính tới ngày hái sớm nhất. */
export function growth(sownOn: string, from: string, today: string) {
  const total = Math.max(1, diffDays(from, sownOn));
  return Math.min(1, Math.max(0, diffDays(today, sownOn) / total));
}
