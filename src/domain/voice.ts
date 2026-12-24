/** Hiểu câu nói của nông hộ theo luật (khi không có AI) và kiểm lại kết quả AI. Chỉ tạo BẢN NHÁP. */
import { addDays, isDate, monthOf } from "./dates";

export type DraftKind = "sow" | "water" | "fertilize" | "spray" | "harvest" | "note";
export interface VoiceDraft { kind: DraftKind; crop_id: string | null; plot_number: number | null; area_m2: number | null; kg: number | null; pesticide: string | null; quarantine_days: number | null; on: string; note: string | null }

const NUM: Record<string, number> = { một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
/** "hai mươi lăm" -> "25", "mười" -> "10", "luống ba" -> "luống 3". */
export function digits(input: string): string {
  const w = input.normalize("NFC").toLowerCase().replace(/m²/g, "m2").split(/\s+/), out: string[] = [];
  for (let i = 0; i < w.length; i++) {
    const [, core, tail] = /^(.*?)([.,;!?]*)$/.exec(w[i])!;
    const next = w[i + 1]?.replace(/[.,;!?]+$/, ""), n2 = w[i + 2]?.replace(/[.,;!?]+$/, "");
    if (NUM[core] && !tail && (next === "mươi" || next === "chục")) { const u = next === "mươi" ? NUM[n2] ?? 0 : 0; out.push(String(NUM[core] * 10 + u)); i += u ? 2 : 1; }
    else if (core === "mười" && !tail) { const u = NUM[next] ?? 0; out.push(String(10 + u)); if (u) i++; }
    else if (NUM[core] && !(core === "năm" && /^(nay|ngoái|sau)$/.test(next ?? "")) && !(core === "ba" && /^(chỉ)$/.test(next ?? ""))) out.push(NUM[core] + tail);
    else out.push(w[i]);
  }
  return out.join(" ");
}
const num = (s: string) => (s === "nửa" ? 0.5 : Number(s.replace(",", ".")));

export function parseVoice(input: string, today: string): VoiceDraft {
  const s = ` ${digits(input)} `, has = (r: RegExp) => r.test(s);
  const crop_id = has(/m[ồùô]ng tơi/) ? "mong-toi" : has(/muống/) ? "rau-muong" : has(/dền/) ? "rau-den" : has(/cải/) ? "cai-ngot" : null;
  const kind: DraftKind = has(/\s(phun|xịt)\s/) ? "spray" : has(/\s(bón|rải phân|vãi phân)/) ? "fertilize" : has(/\s(hái|thu hoạch|cắt|thu được)\s/) ? "harvest" : has(/\s(gieo|xuống giống|trồng|sạ)\s/) ? "sow" : has(/\stưới\s/) ? "water" : "note";
  const area = /(\d+(?:[.,]\d+)?)\s*(m2|mét vuông|mét)/.exec(s), weight = /(\d+(?:[.,]\d+)?|nửa)\s*(kg|ký|kí|ki-lô|ki lô|cân|yến|tạ)/.exec(s);
  const unit = weight && (weight[2] === "tạ" ? 100 : weight[2] === "yến" ? 10 : 1);
  const plot = /luống\s*(?:số\s*)?(\d+)/.exec(s), quarantine = /cách ly\s*(?:là\s*|trong\s*)?(\d+)\s*ngày/.exec(s);
  const med = kind === "spray" ? /\s(?:phun|xịt)\s+(?:thuốc\s+)?(.+?)(?=\s+(?:cho|luống|ở|lên|trên|cách ly|hôm|sáng|chiều|ngày|rau|cải)\s|[,.;]|\s*$)/.exec(s)?.[1]?.trim() ?? null : null;
  let on = today;
  const dm = /ngày\s*(\d{1,2})\s*(?:\/|tháng\s*)(\d{1,2})/.exec(s);
  if (dm) { const year = Number(today.slice(0, 4)) - (Number(dm[2]) > monthOf(today) ? 1 : 0), d = `${year}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}`; if (isDate(d)) on = d; }
  else if (has(/hôm kia/)) on = addDays(today, -2); else if (has(/(hôm qua|chiều qua|sáng qua|tối qua)/)) on = addDays(today, -1);
  return { kind, crop_id, plot_number: plot ? Number(plot[1]) : null, area_m2: area ? num(area[1]) : null, kg: weight ? num(weight[1]) * unit! : null, pesticide: med && !/^(sâu|bệnh|rầy|\d)/.test(med) ? med : null, quarantine_days: quarantine ? Number(quarantine[1]) : null, on, note: kind === "note" || kind === "fertilize" ? input.trim() : null };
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
