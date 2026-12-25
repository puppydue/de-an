/** Hiểu câu nói của nông hộ theo luật (khi không có AI) và kiểm lại kết quả AI. Chỉ tạo BẢN NHÁP. */
import { CROPS } from "@/config/gia-dinh";
import { addDays, isDate, monthOf, toUtc } from "./dates";
import type { NamedCrop } from "./old-book";

export type DraftKind = "sow" | "water" | "fertilize" | "spray" | "harvest" | "note";
export interface VoiceDraft { kind: DraftKind; crop_id: string | null; plot_number: number | null; area_m2: number | null; kg: number | null; pesticide: string | null; quarantine_days: number | null; on: string; note: string | null }

const NUM: Record<string, number> = { một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
/** "hai mươi lăm" -> "25", "mười" -> "10", "một trăm hai mươi" -> "120", "luống ba" -> "luống 3". */
export function digits(input: string): string {
  const w = input.normalize("NFC").toLowerCase().replace(/m²/g, "m2").split(/\s+/), out: string[] = [], bare = (i: number) => (w[i] ?? "").replace(/[.,;!?]+$/, ""), stop = (i: number) => /[.,;!?]$/.test(w[i] ?? "");
  /** Đọc số từ 1 tới 99 bắt đầu ở từ thứ i. Trả về [số, số từ đã dùng]. */
  const small = (i: number): [number, number] => {
    const n = NUM[bare(i)];
    if (bare(i) === "mười") { const u = stop(i) ? 0 : NUM[bare(i + 1)] ?? 0; return [10 + u, u ? 2 : 1]; }
    if (!n) return [0, 0];
    if (!stop(i) && (bare(i + 1) === "mươi" || bare(i + 1) === "chục")) { const u = bare(i + 1) === "mươi" && !stop(i + 1) ? NUM[bare(i + 2)] ?? 0 : 0; return [n * 10 + u, u ? 3 : 2]; }
    if (!stop(i) && /^(hai|ba|bốn|năm|sáu|bảy|tám|chín)$/.test(bare(i)) && bare(i + 1) === "lăm") return [n * 10 + 5, 2];
    return [n, 1];
  };
  for (let i = 0; i < w.length; i++) {
    const tail = /[.,;!?]*$/.exec(w[i])![0], word = bare(i), next = bare(i + 1);
    if ((word === "năm" && /^(nay|ngoái|sau)$/.test(next)) || (word === "ba" && next === "chỉ")) { out.push(w[i]); continue; }
    let [n, used] = small(i);
    if (n && used === 1 && !tail && next === "trăm") {
      used = 2; n *= 100;
      if (!stop(i + 1)) { const skip = /^(linh|lẻ)$/.test(bare(i + 2)) ? 1 : 0, [m, k] = small(i + 2 + skip); n += m; used += k ? k + skip : 0; }
    }
    if (!n) { out.push(w[i]); continue; }
    out.push(String(n) + /[.,;!?]*$/.exec(w[i + used - 1])![0]); i += used - 1;
  }
  return out.join(" ");
}
/** Các loại cải khác, để "cải thìa" không bị ghi nhầm thành cải ngọt. */
const OTHER = /(?:bắp|su|củ) cải|cải (?:thìa|bẹ|xanh|cúc|thảo|xoong|làn|rổ|mầm|kale|đông dư|bó xôi)/;
/** Tìm loại rau trong câu. Tên dài được xét trước; tên trùng nhiều loại thì để người chọn. */
export function cropIn(text: string, crops: NamedCrop[]): string | null {
  const s = ` ${text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `, names = crops.flatMap((c) => [c.name, ...c.aliases].map((n) => ({ id: c.id, n: n.normalize("NFC").toLowerCase() }))).sort((a, b) => b.n.length - a.n.length);
  const hit = names.find((x) => s.includes(` ${x.n} `) && !(x.n === "cải" && OTHER.test(s)));
  return hit ? (names.some((x) => x.n === hit.n && x.id !== hit.id) ? null : hit.id) : null;
}
const num = (s: string) => (s === "nửa" ? 0.5 : Number(s.replace(",", ".")));

/** Loại việc theo luật. firm = luật chắc chắn đây chỉ là ghi chú: việc chưa làm, sắp làm, hay việc nghe giống mà khác. */
export function ruleKind(input: string): { kind: DraftKind; firm: boolean } {
  const s = ` ${digits(input)} `, has = (r: RegExp) => r.test(s);
  const notYet = has(/\s(chưa|khoan|đừng|không|khỏi|quên)\s+(?:kịp\s+|có\s+|cần\s+)?(phun|xịt|tưới|bón|hái|cắt|gieo|thu hoạch)/) || has(/\s(mai|ngày mốt|tuần sau|sắp|dự định|định|tính|chuẩn bị)\s+(?:sẽ\s+|là\s+)?(phun|xịt|tưới|bón|hái|cắt|gieo|trồng|thu hoạch|mai)/), other = has(/\s(cắt cỏ|cắt tỉa|cắt lá|tỉa cành|trồng dặm|gieo dặm|hái lá)\s/);
  if (notYet || other) return { kind: "note", firm: true };
  return { firm: false, kind: has(/\s(phun|xịt) (nước|sương)/) ? "water" : has(/\s(phun|xịt)\s/) ? "spray" : has(/\s(bón|rải phân|vãi phân|rắc phân)/) ? "fertilize" : has(/\s(hái|thu hoạch|cắt|thu được|nhổ bán)\s/) ? "harvest" : has(/\s(gieo|xuống giống|trồng|sạ|vãi hạt)\s/) ? "sow" : has(/\stưới[\s,.]/) ? "water" : "note" };
}
/** `as`: loại việc đã được mô hình hoặc người chọn; bỏ trống thì theo luật. */
export function parseVoice(input: string, today: string, crops: NamedCrop[] = CROPS, as?: DraftKind): VoiceDraft {
  const s = ` ${digits(input)} `, has = (r: RegExp) => r.test(s);
  const crop_id = cropIn(input, crops), kind = as ?? ruleKind(input).kind;
  const area = /(\d+(?:[.,]\d+)?)\s*(m2|mét vuông|mét)/.exec(s), weight = /(\d+(?:[.,]\d+)?|nửa)\s*(kg|ký|kí|ki-lô|ki lô|cân|yến|tạ)(?:\s+(rưỡi|\d)(?=\s*(?:$|[.,;!?]|rau|cải|dền|muống|mồng|mùng)))?/.exec(s);
  const unit = weight && (weight[2] === "tạ" ? 100 : weight[2] === "yến" ? 10 : 1);
  const plot = /luống\s*(?:số\s*)?(\d+)/.exec(s), quarantine = /cách ly\s*(?:là\s*|trong\s*)?(\d+)\s*(ngày|tuần)/.exec(s);
  const med = kind === "spray" ? /\s(?:phun|xịt)\s+(?:thuốc\s+)?(.+?)(?=\s+(?:cho|luống|ở|lên|trên|cách ly|hôm|sáng|chiều|ngày|rau|cải)\s|[,.;]|\s*$)/.exec(s)?.[1]?.trim() ?? null : null;
  let on = today;
  // "thứ hai vừa rồi", "chủ nhật tuần trước": lấy ngày đó gần nhất đã qua.
  const weekday = /(?:thứ\s*([2-7])|chủ nhật)(?=\s*(?:vừa rồi|vừa qua|tuần trước|hôm trước))/.exec(s);
  const dm = /ngày\s*(\d{1,2})\s*(?:\/|tháng\s*)(\d{1,2})/.exec(s);
  if (dm) { const year = Number(today.slice(0, 4)) - (Number(dm[2]) > monthOf(today) ? 1 : 0), d = `${year}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}`; if (isDate(d)) on = d; }
  else if (weekday) { const want = weekday[1] ? Number(weekday[1]) - 1 : 0, back = (new Date(toUtc(today)).getUTCDay() - want + 7) % 7; on = addDays(today, -(back || 7)); }
  else if (has(/hôm kia/)) on = addDays(today, -2); else if (has(/(hôm qua|chiều qua|sáng qua|tối qua)/)) on = addDays(today, -1);
  return { kind, crop_id, plot_number: plot ? Number(plot[1]) : null, area_m2: area ? num(area[1]) : null, kg: weight ? Math.round((num(weight[1]) + (weight[3] === "rưỡi" ? 0.5 : Number(weight[3] ?? 0) / 10)) * unit! * 10) / 10 : null, pesticide: med && !/^(sâu|bệnh|rầy|\d)/.test(med) ? med : null, quarantine_days: quarantine ? Number(quarantine[1]) * (quarantine[2] === "tuần" ? 7 : 1) : null, on, note: kind === "note" || kind === "fertilize" ? input.trim() : null };
}

/** Kết quả AI cũng phải qua cửa này: sai loại rau, ngày tương lai, số âm đều bị bỏ trống để người điền. */
export function sanitizeDraft(d: VoiceDraft, cropIds: string[], today: string): VoiceDraft {
  const pos = (n: number | null, max: number) => (n !== null && Number.isFinite(n) && n > 0 && n <= max ? n : null);
  return {
    kind: d.kind, crop_id: d.crop_id && cropIds.includes(d.crop_id) ? d.crop_id : null, plot_number: pos(d.plot_number, 999), area_m2: pos(d.area_m2, 10000), kg: pos(d.kg, 20000),
    pesticide: d.pesticide?.trim().slice(0, 120) || null, quarantine_days: d.quarantine_days !== null && Number.isInteger(d.quarantine_days) && d.quarantine_days >= 0 && d.quarantine_days <= 90 ? d.quarantine_days : null,
    on: isDate(d.on) && d.on <= today && d.on >= addDays(today, -120) ? d.on : today, note: d.note?.trim().slice(0, 300) || null,
  };
}
/** Tìm lứa đang nói tới. Không chắc thì trả null để người chọn. */
export function guessBatch(d: VoiceDraft, batches: { id: string; crop_id: string; plot_number: number | null }[]): string | null {
  const c = batches.filter((b) => (!d.crop_id || b.crop_id === d.crop_id) && (!d.plot_number || b.plot_number === d.plot_number));
  return c.length === 1 ? c[0].id : null;
}
