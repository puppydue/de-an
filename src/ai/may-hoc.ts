/** Mô hình tự huấn luyện (npm run day-may). Chỉ chạy trên máy chủ, đọc tệp một lần rồi nhớ. */
import mo from "@/config/mo-hinh-noi.json";
import moHinhTu from "@/config/mo-hinh-tu.json";
import { doan, type MoHinh } from "@/domain/doc-may";
import { thuocTrongCau } from "@/domain/danh-muc";
import { suaNghe, tachViec, tenThuoc } from "@/domain/nghe";
import type { NamedCrop } from "@/domain/old-book";
import { chooseKind, predict, type Weights } from "@/domain/learn";
import { ruleKind } from "@/domain/voice";

let w: Weights | null = null, tu: MoHinh | null = null;
const moTu = () => (tu ??= { n: moHinhTu.n, k: moHinhTu.k, bias: moHinhTu.bias, scale: moHinhTu.scale, w: new Int8Array(Buffer.from(moHinhTu.w, "base64")) });
/** Tên thuốc có trong danh mục của Bộ thì lấy đúng cách viết trong đó. */
export const thuocCoTen = (text: string) => thuocTrongCau(suaNghe(text));
/** Tên thuốc trong câu nói, theo mô hình. */
export const nheThuoc = (text: string) => tenThuoc(suaNghe(text), (f) => doan(moTu(), f)[1]);
export const chiaCau = (text: string, crops: NamedCrop[]) => tachViec(text, model(), crops);
const model = () => { if (!w) { const b = Buffer.from(mo.w, "base64"); w = { w: new Int8Array(b.buffer, b.byteOffset, b.length), bias: mo.bias, scale: mo.scale }; } return w; };
export function decideKind(text: string) {
  const g = predict(model(), text), luat = ruleKind(text), k = chooseKind(luat, g);
  // Có tên thuốc trong danh mục mà máy không chắc là việc gì thì coi là phun, và nhắc người xem: sót lần phun nguy hiểm hơn ghi thừa.
  if (!luat.firm && k.kind !== "spray" && g.p < 0.8 && thuocCoTen(text)) return { kind: "spray" as const, by: "luat" as const, unsure: true, why: g.why };
  return { ...k, why: g.why };
}
/** Số liệu lần dạy gần nhất, cho trang Trợ lý AI. */
export const chamTu = { ngay: moHinhTu.ngay, ...moHinhTu.cham };
export const moHinh = { ngay: mo.ngay, cauSoan: mo.cauSoan, cauThat: mo.cauThat, cheo: mo.cheo, cham: mo.cham, khongDau: mo.khongDau, cacBo: mo.cacBo, chamThat: mo.chamThat as null | { so: number; luat: number; may: number; ghep: number } };
