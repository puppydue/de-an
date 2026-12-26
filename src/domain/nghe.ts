/** Dọn câu nói trước khi hiểu: sửa chữ điện thoại hay nghe nhầm, và tách một câu thành từng việc. */
import { boDau } from "./doc-may";
import { predict, type Weights } from "./learn";
import { cropIn, digits, ruleKind, type DraftKind } from "./voice";
import type { NamedCrop } from "./old-book";
const L = "(?<![\\p{L}\\p{M}])", R = "(?![\\p{L}\\p{M}])", re = (s: string) => new RegExp(L + s + R, "giu"), SO = "(?=\\s*(?:số\\s*)?(?:\\d|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười))";
/** Các chỗ nghe nhầm do chúng tôi đoán trước (giả định), theo âm gần nhau và giọng miền Trung. */
const NHAM: [RegExp, string][] = [
  [re("rau (?:rền|giền|dèn|rèn)"), "rau dền"], [re("(?:mồng|mòng|mống|mùng) (?:tới|tời|tôi|tươi)"), "mồng tơi"], [re("cải (?:ngọc|ngột|ngót)"), "cải ngọt"], [re("rau (?:mún|mướn|muốn|buống)"), "rau muống"],
  [new RegExp(`${L}(?:luốn|luông|lún|lúng|luấn|huống|xuống)${R}${SO}`, "giu"), "luống"], [re("(?:cách ni|cách li|cánh ly|cách lý|khách ly)"), "cách ly"],
  [new RegExp(`(?<=(?:\\d|mươi|mười|chục|trăm|một|hai|ba|bốn|năm|sáu|bảy|tám|chín) )(?:kí lô|ki lô gam|ký lô|kí|ky|kỳ|kỷ|kilogam|kilo)${R}`, "giu"), "ký"], [new RegExp(`${L}(?:tới|tưởi) (?=nước|cây|rau|cải|luống)`, "giu"), "tưới "], [new RegExp(`${L}(?:xích|sịt|xị) (?=thuốc|sâu|rầy|nấm|nước)`, "giu"), "xịt "], [new RegExp(`${L}(?:bốn|bóng|bống) (?=phân)`, "giu"), "bón "], [new RegExp(`${L}(?:theo|reo|gieo) (?=hạt|giống|hột)`, "giu"), "gieo "], [re("(?:phung|phum) thuốc"), "phun thuốc"],
];
export const suaNghe = (t: string) => NHAM.reduce((s, [r, v]) => s.replace(r, v), t.normalize("NFC")).replace(/\s+/g, " ").trim();

const CAT = /\s*(?:[,;.]|(?<![\p{L}])(?:rồi thì|xong rồi|xong thì|sau đó|với lại|rồi|xong|còn|và|thêm nữa là)(?![\p{L}]))\s*/giu, VIEC = /(?<![\p{L}])(?:tưới|bơm|xả|tát|bón|bỏ phân|rải|rắc|vãi|vô phân|phun|xịt|đánh|hái|thu|cắt|nhổ|bứt|bẻ|lặt|gom|cân|gieo|xuống|trồng|sạ|tra|ươm|nhổ cỏ|làm cỏ|cuốc|xới|tỉa|mua|sửa|che|phủ)(?![\p{L}])/iu;
const CAN = /\d\s*(?:kg|ký|kí|cân|yến|tạ)/, LAT = /(?<![\p{L}])(?:nhổ cỏ|làm cỏ|cắt cỏ|cuốc|xới|tỉa lá|che lưới|phủ rơm|bắt sâu)(?![\p{L}])/iu;
/** "Hái 20 ký cải luống 1 rồi tưới nước" thành hai việc. Việc sau không nói rau, luống nào thì hiểu là cùng chỗ. Không chắc là việc riêng thì giữ nguyên trong câu. */
export function tachViec(text: string, m: Weights, crops: NamedCrop[]): string[] {
  const t = suaNghe(text), p: string[] = []; let at = 0;
  for (const c of [...t.matchAll(CAT), null]) { const s = t.slice(at, c ? c.index : undefined).trim(); if (c) at = c.index + c[0].length; if (!s) { continue; } const g = predict(m, s), k = ruleKind(s), rieng = VIEC.test(s) && s.split(" ").length >= 2 && (k.firm || (k.kind !== "note" && (k.kind === g.kind || g.p > 0.45)) || (g.kind !== "note" && g.p > 0.75)); const truoc = p.at(-1), them = truoc && !VIEC.test(s) ? (/^luống\s*(?:số\s*)?\S+$/i.test(s) && /luống\s*(?:số\s*)?\S+/i.test(truoc) ? truoc.replace(/luống\s*(?:số\s*)?\S+/i, s) : cropIn(s, crops) && CAN.test(digits(s)) && CAN.test(digits(truoc)) && ruleKind(truoc).kind === "harvest" ? `hái ${s}` : null) : null;
    if (them) p.push(them); else if (rieng || !p.length || LAT.test(s)) p.push(s); else p[p.length - 1] += `${/[,;.]/.test(c?.[0] ?? ",") ? "," : ""} ${s}`; }
  if (p.length < 2 || p.length > 5) return [t];
  const luong = (s: string) => /luống\s*(?:số\s*)?\d+/.exec(digits(s))?.[0], ngay = (s: string) => /(?<![\p{L}])(?:hôm qua|hôm kia|chiều qua|sáng qua|tối qua|bữa qua|hôm nay|sáng nay|chiều nay)(?![\p{L}])/iu.exec(s)?.[0]; let l = "", r = "", d = "";
  // Việc đầu không nói chỗ nào ("tưới xong rồi bón phân luống 2") thì mượn chỗ của việc ngay sau.
  if (!luong(p[0]) && !cropIn(p[0], crops)) { const x = luong(p[1]), y = cropIn(p[1], crops); p[0] += `${y ? ` ${crops.find((c) => c.id === y)!.name.toLowerCase()}` : ""}${x ? ` ${x}` : ""}`; }
  return p.map((s, i) => { const l1 = luong(s), r1 = cropIn(s, crops), d1 = ngay(s); let out = s; if (i) { if (!l1 && !r1) out += `${r ? ` ${r}` : ""}${l ? ` ${l}` : ""}`; if (!d1 && d) out += ` ${d}`; } if (l1 || r1) { l = l1 ?? (r1 ? "" : l); r = r1 ? crops.find((c) => c.id === r1)!.name.toLowerCase() : l1 ? "" : r; } if (d1) d = d1; return out; });
}

// ----- Từ nào trong câu là tên thuốc -----
export const O_TU = 4096;
export function netTu(w: string[], i: number): string[] { const x = (k: number) => (w[k] ?? (k < 0 ? "^" : "$")).toLowerCase(), y = boDau(x(i)), out = [`0${x(i)}`, `-${x(i - 1)}`, `=${x(i - 2)} ${x(i - 1)}`, `+${x(i + 1)}`, `*${x(i + 1)} ${x(i + 2)}`, `~${y.slice(-3)}`, `^${y.slice(0, 3)}`, `!${x(i - 1)} ${x(i)}`, `?${/^[a-z]{5,}$/.test(y) && y === x(i) ? "la" : "viet"}${/\d/.test(y) ? "so" : ""}`, `:${/[aeiouy]{3}|[bcdfghjklmnpqrstvwxz]{3}/.test(y) || y.length > 7 ? 1 : 0}`]; return out; }
export const tuCua = (t: string) => t.replace(/([,.;:!?])(?=\s|$)/g, " $1 ").split(/\s+/).filter(Boolean);
const DUNG = /^(?:cho|ở|lên|trên|luống|cách|đợt|trừ|trị|xong|rồi|cải|rau|muống|dền|mồng|bữa|hôm|sáng|chiều|hai|[,.;:!?])$/i;
/** Lấy cụm từ liền nhau mà máy cho là tên thuốc. */
export function tenThuoc(t: string, chac: (f: string[]) => number, muc = 0.42): string | null {
  const w = tuCua(t); let best: [number, string] | null = null; for (let i = 0; i < w.length; i++) { let j = i, s = 0; while (j < w.length && j - i < 6) { const p = chac(netTu(w, j)); if (p < (j > i ? 0.12 : muc) || (j > i && DUNG.test(w[j]))) break; s += p; j++; } if (j > i) { if (!best || s > best[0]) best = [s, w.slice(i, j).join(" ")]; i = j; } }
  const v = best?.[1].replace(/^(?:thuốc|cái|loại)\s+(?=\S)/i, (m) => (/^thuốc (?:sinh|trừ|sâu|rầy|nấm|bệnh)/i.test(best![1]) ? m : "")).trim() ?? ""; return v.length > 1 && !/^(?:thuốc|sâu|rầy|nấm|bệnh)$/i.test(v) ? v : null;
}
export type { DraftKind };
