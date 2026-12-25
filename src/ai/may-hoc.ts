/** Mô hình tự huấn luyện (npm run day-may). Chỉ chạy trên máy chủ, đọc tệp một lần rồi nhớ. */
import mo from "@/config/mo-hinh-noi.json";
import { chooseKind, predict, type Weights } from "@/domain/learn";
import { ruleKind } from "@/domain/voice";

let w: Weights | null = null;
const model = () => { if (!w) { const b = Buffer.from(mo.w, "base64"); w = { w: new Int8Array(b.buffer, b.byteOffset, b.length), bias: mo.bias, scale: mo.scale }; } return w; };
export function decideKind(text: string) { const g = predict(model(), text); return { ...chooseKind(ruleKind(text), g), why: g.why }; }
/** Số liệu lần dạy gần nhất, cho trang Trợ lý AI. */
export const moHinh = { ngay: mo.ngay, cauSoan: mo.cauSoan, cauThat: mo.cauThat, cheo: mo.cheo, cham: mo.cham, khongDau: mo.khongDau, chamThat: mo.chamThat as null | { so: number; luat: number; may: number; ghep: number } };
