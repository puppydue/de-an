/** Mô hình đọc giấy tờ tự huấn luyện (npm run day-doc-anh). Mở tệp một lần rồi nhớ. */
import mo from "@/config/mo-hinh-anh.json";
import type { HaiMo, MoHinh } from "@/domain/doc-may";
let nho: HaiMo | null = null;
const giai = (x: { n: number; k: number; bias: number[]; scale: number; w: string }): MoHinh => ({ ...x, w: new Int8Array(Buffer.from(x.w, "base64")) });
export const moHinhAnh = (): HaiMo => (nho ??= { dong: giai(mo.moDong), to: giai(mo.moTo) });
export const diemAnh = { ngay: mo.ngay, to: mo.to, dongHoc: mo.dongHoc, cham: mo.cham };
