/** Biến sổ ghi chữ thành dòng thời gian: gom theo ngày, tính vị trí từng việc trên đời một lứa rau. Chỉ tính, không vẽ. */
import { addDays, diffDays, ngay } from "./dates";

/** "Hôm nay", "Hôm qua", "6 ngày trước", "Còn 3 ngày". */
export function cachNay(d: string, today: string): string { const n = diffDays(today, d); return n === 0 ? "Hôm nay" : n === 1 ? "Hôm qua" : n > 1 ? `${n} ngày trước` : n === -1 ? "Ngày mai" : `Còn ${-n} ngày`; }
/** Gom theo ngày, ngày mới đứng trước. */
export function nhomNgay<T>(ds: T[], ngayCua: (x: T) => string): [string, T[]][] { const m = new Map<string, T[]>(); for (const x of ds) { const d = ngayCua(x); m.set(d, [...(m.get(d) ?? []), x]); } return [...m].sort((a, b) => b[0].localeCompare(a[0])); }

export interface DoiLua<K> { dau: string; cuoi: string; /** Vị trí hôm nay, phần trăm từ trái sang. */ nay: number; hai: [number, number]; cachLy: [number, number][]; viec: { on: string; x: number; kinds: K[] }[]; moc: { on: string; x: number }[]; tuoi: number }
/** Trải một lứa rau từ ngày gieo tới hết khoảng hái lên một dải ngang. Mỗi lần phun kéo theo một khoảng cách ly. */
export function doiLua<K extends string>(b: { sownOn: string; from: string; to: string }, logs: { kind: K; on: string; quarantine?: number | null }[], today: string): DoiLua<K> {
  const cuoi = [b.to, today, ...logs.map((l) => l.on)].sort().at(-1)!, dau = [b.sownOn, ...logs.map((l) => l.on)].sort()[0], tong = Math.max(1, diffDays(cuoi, dau)), x = (d: string) => Math.min(100, Math.max(0, (diffDays(d, dau) / tong) * 100));
  const buoc = tong <= 21 ? 7 : tong <= 50 ? 10 : 15, viec = nhomNgay(logs, (l) => l.on).reverse().map(([on, ds]) => ({ on, x: x(on), kinds: [...new Set(ds.map((l) => l.kind))] }));
  return { dau, cuoi, nay: x(today), hai: [x(b.from), x(b.to)], cachLy: logs.filter((l) => l.quarantine).map((l) => [x(l.on), x(addDays(l.on, l.quarantine!))]), viec, moc: Array.from({ length: Math.floor(tong / buoc) + 1 }, (_, i) => addDays(dau, i * buoc)).map((on) => ({ on, x: x(on) })), tuoi: Math.max(0, diffDays(today, b.sownOn)) };
}

/** So lần dự báo đang dùng mới nhất với lần đầu, nói bằng một câu. */
export function lechDuBao(ds: { made_on: string; harvest_from: string; is_chosen: boolean }[]): { cau: string; lech: number } | null {
  const c = ds.filter((d) => d.is_chosen).sort((a, b) => a.made_on.localeCompare(b.made_on)); if (!c.length) return null;
  const lech = diffDays(c.at(-1)!.harvest_from, c[0].harvest_from);
  return { lech, cau: c.length < 2 ? "Mới tính một lần" : lech === 0 ? `Không đổi từ ngày ${ngay(c[0].made_on)}` : lech > 0 ? `Muộn hơn ${lech} ngày so với lần tính đầu` : `Sớm hơn ${-lech} ngày so với lần tính đầu` };
}
/** Các thanh dự báo trên cùng một trục ngày, để nhìn là biết lần nào sớm, lần nào muộn. */
export function trucDuBao(ds: { harvest_from: string; harvest_to: string }[], today: string): { dau: string; tong: number; x: (d: string) => number } {
  const all = ds.flatMap((d) => [d.harvest_from, d.harvest_to]).concat(today).sort(), dau = addDays(all[0], -1), tong = Math.max(4, diffDays(all.at(-1)!, dau) + 2); return { dau, tong, x: (d) => (diffDays(d, dau) / tong) * 100 };
}
