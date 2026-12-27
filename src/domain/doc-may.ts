/** Mô hình tự huấn luyện đọc giấy tờ: mỗi dòng chữ là thứ gì (tên HTX, địa chỉ, thuốc, cách ly…), và cả tờ là loại giấy nào. Chịu được chữ đọc sai vài ký tự. Chỉ điền NHÁP. */
import { HOAT_CHAT } from "@/config/hoat-chat";
import { cropsIn, findPhone, readApplication, readLabel, readSeed, type ApplicationDraft, type LabelDraft, type SeedDraft } from "./doc-reader";
import { random } from "./learn";

/** h: cao gấp mấy lần dòng thường. p: máy đọc chữ chắc bao nhiêu phần trăm. */
export interface DongChu { t: string; h: number; p: number }
export const NHAN = ["khac", "ten", "diachi", "sdt", "daidien", "chungnhan", "han", "soho", "rau", "thuoc", "hoatchat", "cachly", "giong"] as const;
export type Nhan = (typeof NHAN)[number];
export const LOAI_GIAY = ["dang-ky", "chung-nhan", "nhan-thuoc", "goi-hat", "khac"] as const;
export type LoaiGiay = (typeof LOAI_GIAY)[number];
export const TEN_LOAI: Record<LoaiGiay, string> = { "dang-ky": "giấy đăng ký hợp tác xã", "chung-nhan": "giấy chứng nhận", "nhan-thuoc": "nhãn thuốc", "goi-hat": "gói hạt giống", khac: "giấy tờ khác" };
export const boDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
const chuan = (s: string) => boDau(s).replace(/\d/g, "0").replace(/[^a-z0-9:%/.]+/g, " ").trim();
const o = (s: string, n: number) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % n; };
const manh = (t: string, tag: string, out: Set<string>) => { const w = t.split(" "); w.forEach((x, i) => { out.add(`${tag}${x}`); if (w[i + 1]) out.add(`${tag}${x} ${w[i + 1]}`); const y = `_${x}_`; if (x.length > 3) for (let k = 0; k + 4 <= y.length; k++) out.add(`${tag}~${y.slice(k, k + 4)}`); }); };
/** Đặc trưng của một dòng: từ, mảnh từ, chữ hoa, cỡ chữ, chỗ đứng trên tờ và dòng ngay trước. */
export function netDong(ds: DongChu[], i: number): string[] {
  const d = ds[i], t = chuan(d.t), out = new Set<string>(), chu = d.t.replace(/[^\p{L}]/gu, ""), hoa = chu.replace(/[^\p{Lu}]/gu, "").length / (chu.length || 1);
  manh(t, "", out); if (i) manh(chuan(ds[i - 1].t).split(" ").slice(0, 7).join(" "), "<", out); else out.add("<dau");
  out.add(`#hoa${hoa > 0.75 ? 2 : hoa > 0.3 ? 1 : 0}`); out.add(`#cao${d.h >= 2.2 ? 3 : d.h >= 1.6 ? 2 : d.h >= 1.25 ? 1 : 0}`); out.add(`#cho${Math.min(5, Math.floor((i / ds.length) * 6))}`); out.add(`#dai${Math.min(6, Math.floor(d.t.length / 14))}`);
  if (/(?:\d[ .\-]?){9,}/.test(d.t)) out.add("#dt"); if (/\d{1,2}[/.\-]\d{1,2}[/.\-]20\d{2}/.test(d.t)) out.add("#ngay"); if (/:/.test(d.t)) out.add("#haicham"); if (/\d\s?(?:EC|SC|WP|WG|SL|WDG|SP|GR|EW|ME|SG|OD|CS|DP|AS|DC)\b/i.test(d.t)) out.add("#dang");
  return [...out];
}
export function netTo(ds: DongChu[]): string[] { const out = new Set<string>(); for (const d of ds.slice(0, 24)) manh(chuan(d.t), "", out); return [...out]; }

export interface MoHinh { n: number; k: number; w: ArrayLike<number>; bias: number[]; scale: number }
const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
export function doan(m: MoHinh, f: string[]): number[] { const u = m.scale / Math.sqrt(f.length || 1), z = [...m.bias]; for (const x of f) { const b = o(x, m.n) * m.k; for (let k = 0; k < m.k; k++) z[k] += m.w[b + k] * u; } return softmax(z); }
export function day(rows: { f: string[]; y: number }[], k: number, n: number, { vong = 14, buoc = 0.6, co = 2e-5, seed = 7 } = {}): MoHinh {
  const w = new Float64Array(n * k), bias = Array<number>(k).fill(0), rnd = random(seed), ds = rows.map((r) => ({ f: r.f.map((x) => o(x, n) * k), y: r.y, u: 1 / Math.sqrt(r.f.length || 1) }));
  for (let v = 0; v < vong; v++) { for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; } const s = buoc / (1 + v * 0.25);
    for (const { f, y, u } of ds) { const z = [...bias]; for (const b of f) for (let c = 0; c < k; c++) z[c] += w[b + c] * u; const p = softmax(z); for (let c = 0; c < k; c++) { const e = (p[c] - (c === y ? 1 : 0)) * s; bias[c] -= e * 0.1; for (const b of f) w[b + c] -= e * u + s * co * w[b + c]; } } }
  return { n, k, w, bias, scale: 1 };
}

/** Khoảng cách sửa chữ, dừng sớm khi quá xa. */
export function khac(a: string, b: string): number { let d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = e; } return d[b.length]; }
/** Tìm tên hoạt chất dù chữ đọc sai một, hai ký tự. */
export function timHoatChat(t: string): string | null {
  const w = boDau(t).replace(/[^a-z\- ]+/g, " ").split(/\s+/).filter(Boolean); let best: [number, string] | null = null;
  for (const h of HOAT_CHAT) { const x = boDau(h), n = x.split(" ").length; for (let i = 0; i + n <= w.length; i++) { const y = w.slice(i, i + n).join(" "), k = khac(y, x) / x.length; if (k <= 0.2 && (!best || k < best[0])) best = [k, h]; } }
  return best?.[1] ?? null;
}
const DAU: Partial<Record<Nhan, string[]>> = {
  ten: ["ten hop tac xa viet bang tieng viet (ghi bang chu in hoa)", "ten hop tac xa viet bang tieng viet", "ten hop tac xa", "ten htx", "ten co so", "ten to hop tac", "chung nhan co so", "chung nhan"],
  diachi: ["dia chi tru so chinh", "dia chi tru so", "tru so chinh", "dia diem san xuat", "dia chi san xuat", "dia chi"], sdt: ["so dien thoai", "dien thoai", "dt"], daidien: ["ho, chu dem va ten", "ho va ten", "nguoi dai dien theo phap luat", "dai dien theo phap luat", "nguoi dai dien", "giam doc", "ho ten"],
  thuoc: ["ten thuong pham", "ten thuoc", "ten san pham"], giong: ["ten giong", "giong cay trong", "giong"], rau: ["cho san pham", "san pham", "pham vi", "cay trong"],
};
/** Bỏ phần nhãn ở đầu dòng ("2. Địa chỉ trụ sở chính:"), kể cả khi nhãn bị đọc sai vài chữ. */
export function boNhan(tag: Nhan, t: string): string {
  let s = tag === "sdt" && /^\D{0,3}0/.test(t) ? t : t.replace(/^[^\p{L}\d]*(?:\d{1,2}\s*(?=\d[.)]))?(?:\d{1,2}[.)]\s*)?[^\p{L}\d]*/u, ""); const p = boDau(s);
  for (const d of DAU[tag] ?? []) { let hop = -1, it = 99; for (let l = Math.max(3, d.length - 3); l <= d.length + 3 && l <= p.length; l++) if ((l === p.length || /[^a-z]/.test(p[l])) && khac(p.slice(0, l), d) <= Math.min(it, Math.max(d.length > 5 ? 1 : 0, Math.floor(d.length * 0.2)))) { hop = l; it = khac(p.slice(0, l), d); } if (hop > 0) { s = s.slice(hop); break; } }
  const c = s.indexOf(":"); if (c >= 0 && c < 4) s = s.slice(c + 1); s = s.replace(/^[\s:.,;\-–|]+|[\s:,;\-–|]+$/g, "").replace(/[®™©]/g, "").trim(); return GON[tag]?.(s) ?? s;
}
/** Gọt chữ rác quanh từng loại ô. */
const GON: Partial<Record<Nhan, (s: string) => string>> = {
  ten: (s) => { const p = boDau(s), at = [...p.matchAll(/hop t[a-z]c x[a-z]|htx|to hop tac/g)].filter((m) => p.length - m.index >= 10).at(-1); let v = at ? s.slice(at.index) : s; v = v.replace(/\s+(?:[^\s]*[\]\[|{}~][^\s]*|\p{Ll}{1,3})(?:\s+[^\s]{1,3}){0,2}$/u, (m) => (/[\]\[|{}~]/.test(m) ? "" : m)); return v.replace(/^h[ợơọo]p t[áàóoaạ]c x[ãõâaàáo]/i, (m) => (m === m.toUpperCase() ? "HỢP TÁC XÃ" : "Hợp tác xã")); },
  diachi: (s) => s.replace(/Đ[àờớôoơaá] N[ẵăẳôốo]ng/giu, "Đà Nẵng").replace(/^[^\p{L}\d]+/u, ""),
  daidien: (s) => { const w = s.split(/\s+/); let best: string[] = [], cur: string[] = []; for (const x of [...w, ""]) if (/^\p{Lu}\p{L}*[.,]?$/u.test(x) && x.length > 1) cur.push(x.replace(/[.,]$/, "")); else { if (cur.length > best.length) best = cur; cur = []; } return best.length >= 2 ? best.slice(0, 5).join(" ") : ""; },
  thuoc: (t) => { const s = t.replace(/['`ˆ*®"“”’]+/g, " ").replace(/\s+/g, " ").replace(/^(?:(?:[^\s]{1,2}|[^\p{L}\s]+)\s+)+(?=\p{L}{3})/u, "").trim(); return /^(.*?\p{L}.*?\d[\d.,]*\s?(?:EC|SC|WP|WG|SL|WDG|SP|GR|EW|ME|SG|OD|CS|DP|AS|DC))(?![\p{L}])/iu.exec(s)?.[1] ?? s; },
};
const hoaDau = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(\-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : s).replace(/\b(htx|ubnd|tp)\b/gi, (x) => x.toUpperCase());
/** Số ngày cách ly. Phải thấy chữ "cách ly" (hoặc viết tắt, hoặc "trước khi thu hoạch") cạnh con số và chữ "ngày", đọc sai một hai chữ vẫn nhận. Không thấy thì để trống. */
export function soCachLy(t: string): number | null {
  const s = boDau(t).replace(/\s+/g, " "); if (!/c[a-z]{1,2}ch ?[l1i|]|tgcl|\bphi\b|ngung (?:phun|su dung)|truoc khi (?:thu hoach|hai)/.test(s) || /phun lai/.test(s)) return null;
  const so = [...s.matchAll(/(\d{1,2})\s*(?:[-–]\s*(\d{1,2})\s*)?n[gq][a-z]{1,2}[yuvj]?\b/g)].flatMap((m) => [Number(m[1]), Number(m[2] ?? 0)]).filter((n) => n > 0 && n <= 90); return so.length ? Math.max(...so) : null;
}
const THIEU_SO = /(?:c[a-z]{1,2}ch ?[l1i|][a-z]?|tgcl)[^\d]*$/;
const suaSo = (t: string) => t.replace(/(?<=^|[\d. ])[OoQ](?=[\d. ]|$)/g, "0").replace(/(?<=^|[\d. ])[lI|](?=[\d. ]|$)/g, "1");

export interface HaiMo { dong: MoHinh; to: MoHinh }
export interface DocMay { loai: LoaiGiay; chac: number; o: Partial<Record<Nhan, { v: string; p: number }>> }
/** Ô hay bị xuống dòng. */
const DAI = new Set<Nhan>(["ten", "diachi", "thuoc"]);
/** Đọc cả tờ: mỗi ô lấy dòng máy chắc nhất. */
export function docTo(m: HaiMo, ds: DongChu[]): DocMay {
  const pt = doan(m.to, netTo(ds)), b = pt.indexOf(Math.max(...pt)), p = ds.map((_, i) => doan(m.dong, netDong(ds, i))), nhat = p.map((x) => x.indexOf(Math.max(...x))), out: DocMay["o"] = {};
  NHAN.forEach((tag, k) => {
    if (!k) return; const at = ds.map((_, i) => i).filter((i) => p[i][k] >= 0.4).sort((i, j) => p[j][k] - p[i][k]);
    for (const x of at) { let i = x; if (DAI.has(tag)) while (i > 0 && nhat[i - 1] === k && x - i < 2 && !/:/.test(ds[i].t)) i--;
      let g = ds[i].t; if (DAI.has(tag)) for (let j = i + 1; j < ds.length && nhat[j] === k && j <= i + 2 && !/:/.test(ds[j].t); j++) g += ` ${ds[j].t}`; const v = boNhan(tag, g); if (v.length < 2 && tag !== "cachly") continue; if (tag === "ten" && v.length < 5) continue; out[tag] = { v: v.slice(0, 200), p: p[x][k] }; break; }
  });
  return { loai: LOAI_GIAY[b], chac: pt[b], o: out };
}
/** Ngày đứng sau "hiệu lực đến" là ngày hết hạn. Không thấy chữ đó thì lấy ngày xa nhất. */
const ngayXa = (ds: DongChu[]) => { const s = ds.map((x) => boDau(x.t)).join(" \n "), k = /(?:hieu luc|gia tri|co han|thoi han|han)[^\n]{0,60}?d[ea]n\D{0,14}(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d{2})|(?:het han|ngay het)\D{0,16}(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d{2})/.exec(s), v = k?.slice(1).filter(Boolean); if (v && +v[0] <= 31 && +v[1] <= 12) return `${v[0].padStart(2, "0")}/${v[1].padStart(2, "0")}/${v[2]}`; const d = ds.flatMap((x) => [...x.t.matchAll(/(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d{2})/g)].filter((m) => +m[1] <= 31 && +m[2] <= 12).map((m) => `${m[3]}${m[2].padStart(2, "0")}${m[1].padStart(2, "0")}`)); if (d.length < 2) return null; const x = d.sort().at(-1)!; return `${x.slice(6)}/${x.slice(4, 6)}/${x.slice(0, 4)}`; };
const chuCua = (ds: DongChu[]) => ds.map((d) => d.t).join("\n");
type Named = { id: string; name: string; aliases: string[] };
export function giayHtx(m: HaiMo, ds: DongChu[], crops: Named[]): ApplicationDraft {
  const luat = readApplication(chuCua(ds), crops), { o: x, loai } = docTo(m, ds), ten = x.ten?.v ?? null, ngay = loai === "chung-nhan" || x.han ? ngayXa(ds) : null, phone = x.sdt ? findPhone(suaSo(x.sdt.v)) : null, so = /(\d{1,4})/.exec(x.soho?.v.replace(/^[^:]*:/, "") ?? "");
  const cn = luat.certificate?.split(",")[0] ?? null, nguoi = x.daidien?.v.replace(/\s*(?:giới tính|sinh ngày|chức danh).*$/i, "") ?? null;
  return { name: ten ? hoaDau(ten).slice(0, 80) : luat.name, area: x.diachi?.v.replace(/\s*(?:điện thoại|email|fax)\s*:.*$/i, "") ?? luat.area, contact: nguoi ? hoaDau(nguoi) /* Giấy chứng nhận thì người ký là bên cấp giấy, không phải HTX. */ : loai === "chung-nhan" ? null : (GON.daidien!(luat.contact ?? "") || null), phone: phone ?? luat.phone, certificate: cn && (ngay ? `${cn}, hạn tới ${ngay}` : luat.certificate), farmers: luat.farmers ?? (so ? Number(so[1]) || null : null), crops: cropsIn(chuCua(ds), crops).map((c) => c.name) };
}
export interface NhanThuoc extends LabelDraft { active: string | null }
export function nhanThuoc(m: HaiMo, ds: DongChu[]): NhanThuoc {
  const luat = readLabel(chuCua(ds)), { o: x } = docTo(m, ds), ten = x.thuoc && /\p{L}{2}/u.test(x.thuoc.v) ? x.thuoc.v.slice(0, 60) : luat.pesticide, active = timHoatChat(x.hoatchat?.v ?? "") ?? ds.map((d) => timHoatChat(d.t)).find(Boolean) ?? null;
  // Chữ "thời gian cách ly" ở cuối dòng trên, con số ở đầu dòng dưới: ghép lại rồi đọc. Nhiều số thì lấy số lớn nhất cho an toàn.
  const so = [luat.quarantineDays, ...ds.flatMap((d, i) => [soCachLy(d.t), i && /^\D{0,14}\d/.test(d.t) && THIEU_SO.test(boDau(ds[i - 1].t)) ? soCachLy(`${ds[i - 1].t} ${d.t}`) : null])].filter((n): n is number => n !== null);
  return { pesticide: ten ? (active && !boDau(ten).includes(boDau(active).split(" ")[0]) ? `${ten} (${active})` : ten) : active, quarantineDays: so.length ? Math.max(...so) : null, active };
}
/** Tên rau in to trên gói hạt hay bị đọc mất dấu, rời chữ: "RAU MUÔNG", "Rau cải n gọt". So không dấu, không cách; đọc sai một chữ vẫn nhận. Ra hai loại rau thì bỏ. */
function rauMatDau(ds: DongChu[], crops: Named[]): string | null {
  const co = new Set<string>(); for (const d of ds.slice(0, 8)) { const q = boDau(d.t).replace(/[^a-z]/g, ""); if (q.length > 18 || q.length < 5) continue; for (const c of crops) for (const a of [c.name, `rau ${c.name}`, ...c.aliases]) { const x = boDau(a).replace(/[^a-z]/g, ""); if (x.length >= 5 && (q === x || (x.length >= 6 && khac(q, x) <= 1))) co.add(c.id); } }
  return co.size === 1 ? [...co][0] : null;
}
export function goiHat(m: HaiMo, ds: DongChu[], crops: Named[]): SeedDraft { const luat = readSeed(chuCua(ds), crops), { o: x } = docTo(m, ds), c = x.rau ? cropsIn(x.rau.v, crops) : []; return { cropId: c.length === 1 ? c[0].id : luat.cropId ?? rauMatDau(ds, crops), variety: luat.variety ?? (x.giong ? x.giong.v.replace(/^.*:\s*/, "").slice(0, 60) : null) }; }
