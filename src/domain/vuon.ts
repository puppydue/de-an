import { diffDays } from "./dates";
/** Kịch bản mảnh vườn trên trang chủ: cuộn tới đâu thì vườn ở lúc nào của vụ rau. Chỉ tính số, không vẽ. */
export interface CanhVuon { lon: number; tuoi: number; cachLy: number; dat: number; hai: number; chieu: number; cam: [number, number, number]; nhin: [number, number, number]; goc: number }
export interface Luong { kieu: number; /** Phần cây còn trên luống, 0 tới 1. */ day: number; /** Luống thật của một hộ: cây lớn tới đâu (0 tới 1), có đang cách ly không. Bỏ trống thì theo cảnh chung. */ lon?: number; cachLy?: boolean }
/** Bốn dáng cây dựng được. Loại rau khác mượn dáng cây cải. */
const KIEU_CAY = ["cai-ngot", "mong-toi", "rau-den", "rau-muong"];
export const kieuCay = (cropId: string) => Math.max(0, KIEU_CAY.indexOf(cropId));

/** Sáu cảnh: mở đầu, gieo, lớn, cách ly, đặt trước, hái. */
export const KICH_BAN: CanhVuon[] = [
  { lon: 1, tuoi: 0, cachLy: 0, dat: 0, hai: 0, chieu: 0, cam: [0.35, 1.2, 4.35], nhin: [0.05, 0.72, 0], goc: 38 },
  { lon: 0.14, tuoi: 0, cachLy: 0, dat: 0, hai: 0, chieu: 0.16, cam: [0.62, 0.66, 2.5], nhin: [-0.32, 0.24, 0.4], goc: 37 },
  { lon: 0.72, tuoi: 1, cachLy: 0, dat: 0, hai: 0, chieu: 0.36, cam: [-0.92, 0.78, 2.6], nhin: [-0.35, 0.36, 0], goc: 38 },
  { lon: 1, tuoi: 0, cachLy: 1, dat: 0, hai: 0, chieu: 0.5, cam: [0.5, 1.22, 3.7], nhin: [-0.35, 0.46, 0.3], goc: 37 },
  { lon: 1, tuoi: 0, cachLy: 0, dat: 1, hai: 0, chieu: 0.7, cam: [-1.0, 1.25, 3.2], nhin: [-0.35, 0.42, 0], goc: 37 },
  { lon: 1, tuoi: 0, cachLy: 0, dat: 1, hai: 1, chieu: 1, cam: [-0.2, 1.75, 4.3], nhin: [-0.35, 0.66, 0], goc: 39 },
];
/** Ngày của vụ ở mỗi cảnh. Vụ mẫu: phun ngày 12, cách ly 7 ngày, hái ngày 28 (giả định). */
const NGAY = [0, 3, 12, 19, 23, 28];
const kep = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), muot = (x: number) => x * x * (3 - 2 * x), tron = (a: number, b: number, f: number) => a + (b - a) * f;
const chan = (t: number): [number, number] => { const k = kep(Number.isFinite(t) ? t : 0, 0, KICH_BAN.length - 1), i = Math.min(Math.floor(k), KICH_BAN.length - 2); return [i, k - i]; };

/** Vườn tại vị trí t (0 tới 5). Gần mỗi cảnh thì đứng yên một nhịp để kịp đọc chữ. */
export function canhTai(t: number): CanhVuon {
  const [i, f] = chan(t), a = KICH_BAN[i], b = KICH_BAN[i + 1], e = muot(kep((f - 0.12) / 0.78, 0, 1)), m = (k: "lon" | "tuoi" | "cachLy" | "dat" | "hai" | "chieu" | "goc") => tron(a[k], b[k], e), v = (k: "cam" | "nhin") => a[k].map((x, j) => tron(x, b[k][j], e)) as [number, number, number];
  return { lon: m("lon"), tuoi: m("tuoi"), cachLy: m("cachLy"), dat: m("dat"), hai: m("hai"), chieu: m("chieu"), goc: m("goc"), cam: v("cam"), nhin: v("nhin") };
}
export const ngayVu = (t: number): number => { const [i, f] = chan(t); return Math.round(tron(NGAY[i], NGAY[i + 1], f)); };

/** Xếp rau của đợt vào bảy luống: loại còn nhiều nằm giữa. Luống thưa là loại còn ít, nhưng không bao giờ trống hẳn. */
export function xepLuong(rau: { id: string; leftKg: number }[]): { luong: Luong[]; cho: { i: number; id: string }[] } {
  const con = rau.filter((r) => r.leftKg > 0).sort((a, b) => b.leftKg - a.leftKg).slice(0, 5), top = con[0]?.leftKg ?? 1, thu = [3, 4, 2, 5, 1], cho = con.map((r, k) => ({ i: thu[k], id: r.id }));
  const luong = Array.from({ length: 7 }, (_, i): Luong => { const k = cho.findIndex((c) => c.i === i); return k >= 0 ? { kieu: kieuCay(con[k].id), day: kep(0.45 + 0.55 * (con[k].leftKg / top), 0.45, 1) } : { kieu: [0, 2, 3, 0, 1, 2, 3][i], day: 0.92 }; });
  return { luong, cho: cho.sort((a, b) => a.i - b.i) };
}

export interface LuaTrongVuon { id: string; cropId: string; sownOn: string; from: string; quarantine: string | null }
/** Vườn thật của một hộ hay một HTX: mỗi lứa một luống, cây cao đúng tuổi, luống đang cách ly có dây đỏ. Lứa sắp hái nằm giữa; luống trống để đất. */
export function vuonThat(lua: LuaTrongVuon[], trong: number, today: string): { luong: Luong[]; cho: { i: number; id: string }[] } {
  const ds = [...lua].sort((a, b) => a.from.localeCompare(b.from)).slice(0, 7), n = Math.min(7, Math.max(3, ds.length + Math.min(trong, 7 - ds.length))), giua = Math.floor((n - 1) / 2), thu = Array.from({ length: n }, (_, k) => giua + (k % 2 ? 1 : -1) * Math.ceil(k / 2)).filter((i) => i >= 0 && i < n);
  for (let i = 0; i < n; i++) if (!thu.includes(i)) thu.push(i);
  const luong = Array.from({ length: n }, (): Luong => ({ kieu: 0, day: 0, lon: 0 })), cho = ds.map((b, k) => { const tong = Math.max(1, diffDays(b.from, b.sownOn)), tuoi = diffDays(today, b.sownOn); luong[thu[k]] = { kieu: kieuCay(b.cropId), day: 0.96, lon: tuoi < 0 ? 0 : kep(0.12 + 0.88 * (tuoi / tong), 0.12, 1), cachLy: !!b.quarantine && b.quarantine > today }; return { i: thu[k], id: b.id }; });
  return { luong, cho: cho.sort((a, b) => a.i - b.i) };
}
