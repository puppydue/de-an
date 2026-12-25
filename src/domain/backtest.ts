/** Thử lại cách đoán nhu cầu trên dữ liệu cũ: đứng ở đầu mỗi tuần, đoán bằng trung bình các tuần trước, rồi so với số thật. */
export interface BackRow { week: string; cropId: string; guessKg: number; realKg: number }
export interface Backtest { rows: BackRow[]; realKg: number; missKg: number; /** 1 - tổng lệch ÷ tổng thật; nhỏ hơn 0 là đoán rất tệ. */ fit: number | null }
export function backtest(sold: { week: string; cropId: string; kg: number }[], weeks: string[], cropIds: string[], back = 4): Backtest {
  const kg = (w: string, c: string) => sold.filter((s) => s.week === w && s.cropId === c).reduce((t, s) => t + s.kg, 0), order = [...weeks].sort(), rows: BackRow[] = [];
  for (let i = 1; i < order.length; i++) for (const c of cropIds) {
    const past = order.slice(Math.max(0, i - back), i), guessKg = Math.round((past.reduce((t, w) => t + kg(w, c), 0) / past.length) * 10) / 10, realKg = Math.round(kg(order[i], c) * 10) / 10;
    if (guessKg || realKg) rows.push({ week: order[i], cropId: c, guessKg, realKg });
  }
  const real = rows.reduce((t, r) => t + r.realKg, 0), miss = rows.reduce((t, r) => t + Math.abs(r.realKg - r.guessKg), 0);
  return { rows, realKg: Math.round(real * 10) / 10, missKg: Math.round(miss * 10) / 10, fit: real > 0 ? 1 - miss / real : null };
}
