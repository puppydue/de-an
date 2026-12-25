/** Sổ cũ của HTX: đọc bảng chép từ Excel, thống nhất tên rau, bỏ dòng thiếu ngày, rồi thử chỉnh số ngày hái. */
import { diffDays, isDate, ngay } from "./dates";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export interface NamedCrop { id: string; name: string; aliases: string[] }
/** "Rau mùng tơi", "CẢI NGỌT" đều về đúng một mã rau. Không chắc thì trả null. */
export function matchCrop(text: string, crops: NamedCrop[]): string | null {
  const exact = text.normalize("NFC").toLowerCase().trim(), t = plain(text);
  const hit = crops.filter((c) => [c.name, ...c.aliases].some((a) => a.normalize("NFC").toLowerCase() === exact));
  if (hit.length === 1) return hit[0].id;
  const loose = crops.filter((c) => [c.name, ...c.aliases].some((a) => plain(a) === t || plain(a) === t.replace(/^rau /, "")));
  return loose.length === 1 ? loose[0].id : null;
}
export interface OldRow { cropId: string; sownOn: string; harvestedOn: string; kg: number | null; areaM2: number | null }
export interface OldBook { rows: OldRow[]; dropped: { line: number; text: string; why: string }[] }

function cells(line: string, sep: string): string[] {
  const out: string[] = []; let cur = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted; }
    else if (c === sep && !quoted) { out.push(cur); cur = ""; } else cur += c;
  }
  return [...out, cur].map((x) => x.trim());
}
/** Nhận 5/3/2026, 05-03-26, 2026-03-05. Kiểu Việt Nam: ngày trước, tháng sau. */
export function readDate(s: string): string | null {
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s.trim()), vn = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s.trim());
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : vn ? [vn[3].length === 2 ? `20${vn[3]}` : vn[3], vn[2], vn[1]] : ["", "", ""];
  const out = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  return isDate(out) ? out : null;
}
/** "1.250,5" -> 1250.5; "12.5" -> 12.5; "2 tạ" -> 200. */
export function readNumber(s: string): number | null {
  const m = /^([\d.,]+)\s*(kg|ký|kí|tạ|tấn|yến|m2|m²|sào)?$/i.exec(s.trim());
  if (!m) return null;
  const n = Number(/,\d{1,2}$/.test(m[1]) ? m[1].replace(/\./g, "").replace(",", ".") : m[1].replace(/[.,](?=\d{3}(\D|$))/g, ""));
  const unit = ({ tạ: 100, tấn: 1000, yến: 10, sào: 500 } as Record<string, number>)[(m[2] ?? "").toLowerCase()] ?? 1;
  return Number.isFinite(n) && n >= 0 ? n * unit : null;
}
const COLS: [keyof OldRow, RegExp][] = [["cropId", /^(loai )?(rau|cay|cay trong|ten rau|loai)( rau)?$/], ["sownOn", /gieo|xuong giong|trong/], ["harvestedOn", /hai|thu hoach|cat/], ["kg", /kg|san luong|so ky|khoi luong/], ["areaM2", /dien tich|m2/]];
export function readOldBook(raw: string, crops: NamedCrop[], today: string, maxDays = 150): OldBook {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/).map((text, i) => ({ text, line: i + 1 })).filter((l) => l.text.trim());
  if (!lines.length) return { rows: [], dropped: [] };
  const sep = ["\t", ";", ","].map((c) => ({ c, n: cells(lines[0].text, c).length })).sort((a, b) => b.n - a.n)[0].c;
  const head = cells(lines[0].text, sep).map(plain), at: Partial<Record<keyof OldRow, number>> = {};
  for (const [k, re] of COLS) { const i = head.findIndex((h, n) => re.test(h) && !Object.values(at).includes(n)); if (i >= 0) at[k] = i; }
  const drop: OldBook["dropped"] = [], rows: OldRow[] = [], seen = new Set<string>();
  const missing = (["cropId", "sownOn", "harvestedOn"] as const).filter((k) => at[k] === undefined);
  if (missing.length) return { rows, dropped: [{ line: 1, text: lines[0].text.slice(0, 80), why: `Dòng đầu cần có cột ${missing.map((k) => ({ cropId: "Loại rau", sownOn: "Ngày gieo", harvestedOn: "Ngày hái" })[k]).join(", ")}` }] };
  for (const { text, line } of lines.slice(1)) {
    const c = cells(text, sep), get = (k: keyof OldRow) => (at[k] === undefined ? "" : c[at[k]!] ?? ""), no = (why: string) => { drop.push({ line, text: text.slice(0, 80), why }); };
    const cropId = matchCrop(get("cropId"), crops), sownOn = readDate(get("sownOn")), harvestedOn = readDate(get("harvestedOn"));
    if (!sownOn || !harvestedOn) { no(!sownOn ? "Thiếu hoặc sai ngày gieo" : "Thiếu hoặc sai ngày hái"); continue; }
    if (!cropId) { no(`Chưa biết "${get("cropId").slice(0, 30)}" là rau gì`); continue; }
    const n = diffDays(harvestedOn, sownOn);
    if (n < 5 || n > maxDays) { no(`Từ gieo tới hái ${n} ngày, không hợp lý`); continue; }
    if (harvestedOn > today) { no("Ngày hái ở tương lai"); continue; }
    const kg = readNumber(get("kg")), areaM2 = readNumber(get("areaM2")), key = [cropId, sownOn, harvestedOn, kg, areaM2].join("|");
    if (seen.has(key)) { no("Trùng với dòng trước"); continue; }
    seen.add(key); rows.push({ cropId, sownOn, harvestedOn, kg, areaM2: areaM2 || null });
  }
  return { rows, dropped: drop };
}

export interface Calibration { train: number; test: number; now: { min: number; max: number; hits: number }; next: { min: number; max: number; hits: number }; better: boolean; testLines: { sownOn: string; harvestedOn: string; days: number; now: boolean; next: boolean }[]; note: string }
/**
 * Chỉnh khoảng ngày theo sổ của chính HTX. Lứa cũ hơn dùng để tính, lứa mới hơn giữ riêng để kiểm tra,
 * nên con số "đúng bao nhiêu lứa" không phải tự khen mình.
 */
export function calibrate(rows: { sownOn: string; harvestedOn: string }[], now: { min: number; max: number }, minRows: number, holdout: number): Calibration | null {
  if (rows.length < minRows) return null;
  const list = [...rows].sort((a, b) => a.sownOn.localeCompare(b.sownOn)).map((r) => ({ ...r, days: diffDays(r.harvestedOn, r.sownOn) })), cut = list.length - Math.max(2, Math.round(list.length * holdout));
  const train = list.slice(0, cut), test = list.slice(cut), d = train.map((r) => r.days).sort((a, b) => a - b), at = (q: number) => d[Math.round((d.length - 1) * q)];
  // Bỏ 10% lứa nhanh nhất và 10% lứa chậm nhất, để một vụ mưa lạnh bất thường không kéo khoảng ngày ra quá rộng.
  const min = at(0.1), max = Math.max(min + 3, at(0.9)), inside = (x: number, w: { min: number; max: number }) => x >= w.min && x <= w.max;
  const lines = test.map((r) => ({ sownOn: r.sownOn, harvestedOn: r.harvestedOn, days: r.days, now: inside(r.days, now), next: inside(r.days, { min, max }) })), hit = (k: "now" | "next") => lines.filter((l) => l[k]).length;
  const better = hit("next") > hit("now") || (hit("next") === hit("now") && max - min < now.max - now.min);
  return { train: train.length, test: test.length, now: { ...now, hits: hit("now") }, next: { min, max, hits: hit("next") }, better, testLines: lines, note: `Tính từ ${train.length} lứa gieo trước ${ngay(test[0].sownOn)}/${test[0].sownOn.slice(0, 4)}, kiểm trên ${test.length} lứa sau đó.` };
}
