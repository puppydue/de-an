/** Từ chữ đọc được trong ảnh (giấy đăng ký, chứng nhận, nhãn thuốc, gói hạt) lấy ra các ô để điền NHÁP. Người dùng luôn xem lại rồi mới gửi. */
export interface ApplicationDraft { name: string | null; area: string | null; contact: string | null; phone: string | null; certificate: string | null; farmers: number | null; crops: string[] }
export interface LabelDraft { pesticide: string | null; quarantineDays: number | null; /** Khớp một tên trong danh mục của Bộ. */ trongDanhMuc?: boolean }
export interface SeedDraft { cropId: string | null; variety: string | null }
type Named = { id: string; name: string; aliases: string[] };

const tidy = (s: string) => s.normalize("NFC").replace(/[|_~*•·]+/g, " ").replace(/\s+/g, " ").replace(/^[\s:.,;\-–]+|[\s:,;\-–]+$/g, "").trim();
const linesOf = (text: string) => text.normalize("NFC").split(/\r?\n/).map(tidy).filter(Boolean);
/** Phần sau dấu hai chấm của dòng có nhãn; nhãn đứng một mình thì lấy dòng kế. */
function after(lines: string[], label: RegExp, max = 120): string | null {
  for (let i = 0; i < lines.length; i++) {
    const m = label.exec(lines[i]);
    if (!m) continue;
    const rest = tidy(lines[i].slice(m.index + m[0].length)), v = rest.length > 2 ? rest : lines[i + 1] ?? "";
    if (v.length > 2) return v.slice(0, max);
  }
  return null;
}
const title = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : s).replace(/\b(htx|ubnd)\b/gi, (x) => x.toUpperCase());
/** Lặp lại số điện thoại Việt Nam từ chữ có dấu chấm, dấu cách. */
export const findPhone = (text: string) => { const m = /(?<!\d)(?:\+?84|0)(?:[ \t.\-]?\d){9}(?!\d)/.exec(text); return m ? m[0].replace(/\D/g, "").replace(/^84/, "0") : null; };
const CERTS: [RegExp, string][] = [[/global\s?g\.?a\.?p/i, "GlobalGAP"], [/viet\s?g\.?a\.?p/i, "VietGAP"], [/\bPGS\b/i, "PGS"], [/hữu cơ|organic/i, "Hữu cơ"], [/\bOCOP\b/i, "OCOP"], [/an toàn thực phẩm/i, "Đủ điều kiện an toàn thực phẩm"]];
export const cropsIn = (text: string, crops: Named[]) => { const t = ` ${text.normalize("NFC").toLowerCase()} `; return crops.filter((c) => [c.name, ...c.aliases].map((a) => a.toLowerCase()).filter((a) => a.length > 4 || a.includes(" ")).some((a) => new RegExp(`(?<!\\p{L})${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u").test(t))); };

export function readApplication(text: string, crops: Named[]): ApplicationDraft {
  const lines = linesOf(text), joined = lines.join("\n");
  const label = after(lines, /tên (?:hợp tác xã|htx|tổ hợp tác|cơ sở|tổ chức)(?: viết bằng tiếng việt| \(ghi bằng chữ in hoa\))?/i, 80), alone = lines.find((l) => /^(hợp tác xã|htx|tổ hợp tác)\s+\S/i.test(l) && !/giấy|đăng ký|luật/i.test(l));
  const raw = label && !/^(viết|bằng)/i.test(label) ? label : alone ?? null, date = /\d{1,2}[/.\-]\d{1,2}[/.\-](20\d{2})/.exec(after(lines, /(?:có giá trị|hiệu lực|hết hạn)(?: đến| tới)?(?: ngày)?/i) ?? "");
  const cert = CERTS.find(([re]) => re.test(joined))?.[1] ?? null, hoTrong = /(\d{1,4})\s*(?:hộ|thành viên|xã viên)/i.exec(joined);
  const contact = after(lines, /(?:người đại diện(?: theo pháp luật)?|đại diện|giám đốc|chủ tịch hội đồng quản trị|họ và tên|người liên hệ)/i, 80)?.replace(/^(?:của htx|ông|bà|ông\/bà)\s*:?\s*/i, "").replace(/\s*(?:giới tính|sinh ngày|chức danh).*$/i, "") ?? null;
  const area = after(lines, /(?:địa chỉ(?: trụ sở(?: chính)?)?|địa điểm sản xuất|vùng trồng|trụ sở chính)/i, 200)?.replace(/\s*(?:điện thoại|email|fax).*$/i, "") ?? null;
  return { name: raw && title(raw), area, contact: contact && /\p{L}{2}/u.test(contact) && !/\d{4}/.test(contact) ? title(contact) : null, phone: findPhone(joined), certificate: cert && date ? `${cert}, hạn tới ${date[0].replace(/[.\-]/g, "/")}` : cert, farmers: hoTrong ? Number(hoTrong[1]) || null : null, crops: cropsIn(joined, crops).map((c) => c.name) };
}
/** Nhãn thuốc: số ngày cách ly chỉ lấy khi đứng ngay cạnh chữ "cách ly", không đoán. */
export function readLabel(text: string): LabelDraft {
  const lines = linesOf(text), all = lines.join(" "), q = /(?:thời gian )?cách ly[^\d]{0,40}(\d{1,2})\s*(?:-\s*(\d{1,2})\s*)?ngày/i.exec(all) ?? /ngừng (?:phun|sử dụng) thuốc[^\d]{0,30}(\d{1,2})\s*(?:-\s*(\d{1,2})\s*)?ngày trước khi (?:thu hoạch|hái)/i.exec(all);
  const n = q ? Math.max(Number(q[1]), Number(q[2] ?? 0)) : null, named = after(lines, /(?:tên thương phẩm|tên thuốc|tên sản phẩm)/i, 80);
  const brand = lines.find((l) => /\b[A-Z][A-Za-z]{2,}[\w-]*\s?\d+(?:[.,]\d+)?\s?(?:EC|SC|WP|WG|SL|WDG|SP|GR|EW|ME|SG|OD|CS|DP|AS)\b/i.test(l));
  return { pesticide: (named ?? brand ?? null)?.slice(0, 80) ?? null, quarantineDays: n !== null && n <= 90 ? n : null };
}
export function readSeed(text: string, crops: Named[]): SeedDraft {
  const lines = linesOf(text), hit = cropsIn(lines.join("\n"), crops);
  return { cropId: hit.length === 1 ? hit[0].id : null, variety: after(lines, /(?:tên giống|giống cây trồng|giống)\s*:/i, 60) };
}
