/** Lăn chuột một nhịp thì qua một cảnh. Bàn di chuột gửi cả tràng tín hiệu tắt dần sau một lần vuốt, nên phải biết đâu là nhịp mới. */
export interface Nhip { /** Khóa tới lúc nào, tính bằng mili giây. */ khoa: number; /** Tín hiệu trước đến lúc nào, mạnh bao nhiêu. */ truoc: number; luc: number }
export const NHIP_DAU: Nhip = { khoa: -Infinity, truoc: -Infinity, luc: 0 };
/** Thời gian đi từ cảnh này sang cảnh kia. */
export const DI = 760;
export function lan(s: Nhip, d: number, now: number): [Nhip, -1 | 0 | 1] {
  const m = Math.abs(d), sau: Nhip = { khoa: s.khoa, truoc: now, luc: m };
  if (m < 2 || now < s.khoa) return [sau, 0];
  // nhịp mới: đã ngừng tay một chút, hoặc mạnh hẳn lên, hoặc chuột bánh răng vẫn đang lăn đều
  const moi = now - s.truoc > 150 || m > s.luc * 1.6 + 4 || (m >= 50 && Math.abs(m - s.luc) < 1 && now > s.khoa + 120);
  return moi ? [{ ...sau, khoa: now + DI + 60 }, d > 0 ? 1 : -1] : [sau, 0];
}
/** Mốc kế tiếp theo chiều đi. Không còn mốc nào thì trả về null. */
export function mocKe(moc: number[], y: number, chieu: -1 | 1): number | null { const ds = chieu > 0 ? moc.filter((m) => m > y + 4) : moc.filter((m) => m < y - 4); return ds.length ? (chieu > 0 ? Math.min(...ds) : Math.max(...ds)) : null; }
