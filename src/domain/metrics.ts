/** Các phép tính ở mục 10. Mỗi hàm trả tử số, mẫu số để trang số liệu nói rõ "bao nhiêu trên bao nhiêu". */
import { diffDays, grams } from "./dates";

export interface Ratio { part: number; total: number; rate: number | null }
export const ratio = (part: number, total: number): Ratio => ({ part, total, rate: total > 0 ? part / total : null });
const sum = (xs: number[]) => xs.reduce((s, x) => s + grams(x), 0) / 1000;

/** Kg đã có người đặt trước ngày hái ÷ kg thu hoạch (lứa đã xong). */
export const preorderedRate = (batches: { actualKg: number; preorderedKg: number }[]) => ratio(sum(batches.map((b) => Math.min(b.preorderedKg, b.actualKg))), sum(batches.map((b) => b.actualKg)));
/** Kg giao đúng hẹn ÷ kg đã đặt. */
export const onTimeRate = (items: { orderedKg: number; deliveredOnTimeKg: number }[]) => ratio(sum(items.map((i) => Math.min(i.orderedKg, i.deliveredOnTimeKg))), sum(items.map((i) => i.orderedKg)));

export interface ForecastSample { actual: string; days: { from: string; to: string } | null; gdd: { from: string; to: string } | null; learned?: { from: string; to: string } | null; guess: string | null }
const inside = (d: string, w: { from: string; to: string }) => w.from <= d && d <= w.to;
export function forecastAccuracy(samples: ForecastSample[], tolerance: number) {
  const rate = <T>(pick: (s: ForecastSample) => T | null, ok: (s: ForecastSample, v: T) => boolean) => {
    const xs = samples.flatMap((s) => { const v = pick(s); return v === null ? [] : [ok(s, v)]; });
    return ratio(xs.filter(Boolean).length, xs.length);
  };
  return {
    days: rate((s) => s.days, (s, w) => inside(s.actual, w)),
    gdd: rate((s) => s.gdd, (s, w) => inside(s.actual, w)),
    learned: rate((s) => s.learned ?? null, (s, w) => inside(s.actual, w)),
    guess: rate((s) => s.guess, (s, g) => Math.abs(diffDays(s.actual, g)) <= tolerance),
  };
}
/** Lần dự báo cuối cùng cách ngày hái ít nhất `lead` ngày; không có thì lấy lần đầu tiên. */
export function forecastBefore<T extends { made_on: string }>(list: T[], actual: string, lead: number): T | null {
  const sorted = [...list].sort((a, b) => a.made_on.localeCompare(b.made_on));
  return sorted.filter((f) => diffDays(actual, f.made_on) >= lead).at(-1) ?? sorted[0] ?? null;
}
/** Tỷ lệ gia đình đặt lại: số nhà có từ 2 đơn đã giao ÷ số nhà có đơn đã giao. */
export function reorderRate(householdOfOrders: string[]) {
  const n = new Map<string, number>();
  for (const h of householdOfOrders) n.set(h, (n.get(h) ?? 0) + 1);
  return ratio([...n.values()].filter((x) => x > 1).length, n.size);
}
/** Tỷ lệ đơn có món được gợi ý. */
export const suggestedRate = (orders: { dish_ids: string[]; suggested_dish_ids: string[] }[]) => ratio(orders.filter((o) => o.dish_ids.some((d) => o.suggested_dish_ids.includes(d))).length, orders.length);

export const toCsv = (rows: (string | number | null)[][]) => "\uFEFF" + rows.map((r) => r.map((v) => {
  let s = v === null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // chặn công thức lạ khi mở bằng Excel
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}).join(",")).join("\r\n");
/** Đọc bảng CSV (dấu phẩy hoặc chấm phẩy, có hay không có dấu ngoặc kép), Excel lưu kiểu nào cũng được. */
export function readCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ""), head = t.split(/\r?\n/, 1)[0], sep = !head.includes(",") && head.includes(";") ? ";" : ",", rows: string[][] = [];
  let row: string[] = [], cell = "", quote = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quote) { if (c !== '"') cell += c; else if (t[i + 1] === '"') { cell += '"'; i++; } else quote = false; }
    else if (c === '"') quote = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") { rows.push([...row, cell.replace(/\r$/, "")]); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.replace(/\r$/, "")]);
  return rows.filter((r) => r.some((x) => x.trim()));
}
