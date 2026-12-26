/** Sợi lạt dẫn đường ở trang Cách hoạt động: đi mềm qua các điểm neo, có chỗ thắt vòng. Chỉ tính đường, không vẽ. */
export interface Neo { x: number; y: number; /** Bán kính vòng thắt ở điểm này. */ vong?: number }
const s = (n: number) => String(Math.round(n * 10) / 10);
export function duongLat(ds: Neo[]): string {
  if (!ds.length) return "";
  let d = `M${s(ds[0].x)} ${s(ds[0].y)}`;
  for (let i = 1; i < ds.length; i++) {
    const a = ds[i - 1], b = ds[i], k = Math.max(40, Math.abs(b.y - a.y) * 0.5), r = b.vong ?? 0;
    d += `C${s(a.x)} ${s(a.y + k)} ${s(b.x)} ${s(b.y - k)} ${s(b.x)} ${s(b.y)}`;
    if (r) d += `c0 ${s(r * 1.1)} ${s(-r * 2)} ${s(r * 1.1)} ${s(-r * 2)} 0s${s(r * 2)} ${s(-r * 1.1)} ${s(r * 2)} 0`;
  }
  return d;
}
/** Bảng "tới độ sâu y thì sợi lạt đã dài bao nhiêu". Vòng thắt đi ngược lên thì vẫn tính là đã qua. */
export function doDai(diem: { y: number; dai: number }[], y: number): number { let r = 0; for (const p of diem) { if (p.y > y) break; r = p.dai; } return r; }

/** Ngày của lứa mẫu ở đoạn "rau lớn": phun ngày 12, cách ly 7 ngày, hái được từ ngày 25 (giả định). */
export const MAU_LUA = { phun: 12, cachLy: 7, hai: 25, cuoi: 28 };
export function luaNgay(p: number): { ngay: number; khoa: boolean; haiDuoc: boolean; con: number } { const ngay = Math.round(Math.min(1, Math.max(0, p)) * MAU_LUA.cuoi), het = MAU_LUA.phun + MAU_LUA.cachLy, khoa = ngay >= MAU_LUA.phun && ngay < het; return { ngay, khoa, haiDuoc: ngay >= MAU_LUA.hai, con: khoa ? het - ngay : 0 }; }
