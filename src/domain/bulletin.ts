/** Bản tin nhà nông: gom thời tiết, đất, giá, sức mua thành lời dễ hiểu. Chỉ gợi ý; gieo gì là do nông hộ và HTX quyết. */
import type { NewsTopic } from "@/data/types";
import { diffDays, ngay } from "./dates";
import type { ForecastDay } from "./weather";

export interface FitCrop { id: string; name: string; sow_months: number[]; /** Khoảng nhiệt trung bình ngày cây ưa, giả định. */ warm: readonly [number, number] }
export interface FitSignal { /** kg khách đặt mà chợ thiếu, 4 tuần. */ shortKg: number; /** kg bán được 4 tuần. */ soldKg: number; /** kg đang trồng cả chợ. */ growingKg: number; /** Giá ngoài chợ đổi bao nhiêu phần, vd 0.15. */ priceMove: number | null }
export interface Fit { id: string; name: string; score: number; level: "hop" | "can-nhac" | "chua-nen"; good: string[]; bad: string[] }
export function cropFit(crops: FitCrop[], month: number, days: ForecastDay[], signal: (id: string) => FitSignal, heavyRainMm: number): Fit[] {
  const mean = days.map((d) => (d.tmin + d.tmax) / 2), soonRain = days.slice(0, 4).find((d) => d.rain >= heavyRainMm);
  return crops.map((c): Fit => {
    const s = signal(c.id), good: string[] = [], bad: string[] = [];
    let score = 0;
    if (c.sow_months.includes(month)) { score += 45; good.push(`Tháng ${month} đúng vụ gieo`); } else bad.push(`Tháng ${month} trái vụ`);
    if (mean.length) {
      const inside = mean.filter((t) => t >= c.warm[0] && t <= c.warm[1]).length / mean.length;
      score += Math.round(30 * inside);
      const avg = Math.round(mean.reduce((a, b) => a + b, 0) / mean.length);
      if (inside >= 0.7) good.push(`Mấy ngày tới khoảng ${avg}°, vừa với cây`); else if (inside < 0.4) bad.push(`Mấy ngày tới khoảng ${avg}°, ${avg < c.warm[0] ? "hơi lạnh" : "hơi nóng"} với cây`);
    } else score += 15;
    if (soonRain) { score -= 10; bad.push(`Mưa to ${ngay(soonRain.date)}, hạt mới gieo dễ trôi`); }
    if (s.shortKg > 0) { score += 15; good.push("Khách đặt mà chợ từng thiếu"); }
    if (s.soldKg > 0 && s.growingKg > s.soldKg * 1.5) { score -= 10; bad.push("Cả chợ đang trồng nhiều loại này"); } else if (s.soldKg > 0 && s.growingKg < s.soldKg * 0.5) { score += 10; good.push("Sắp ít hàng, sức mua vẫn có"); }
    if (s.priceMove !== null && s.priceMove >= 0.1) { score += 5; good.push(`Giá ngoài chợ tăng ${Math.round(s.priceMove * 100)}%`); } else if (s.priceMove !== null && s.priceMove <= -0.1) { score -= 5; bad.push(`Giá ngoài chợ giảm ${Math.round(-s.priceMove * 100)}%`); }
    score = Math.max(0, Math.min(100, score));
    // Trái vụ thì không bao giờ được xếp là "hợp", dù các mặt khác tốt.
    const level = !c.sow_months.includes(month) ? "chua-nen" : score >= 65 ? "hop" : score >= 40 ? "can-nhac" : "chua-nen";
    return { id: c.id, name: c.name, score, level, good, bad };
  }).sort((a, b) => ["hop", "can-nhac", "chua-nen"].indexOf(a.level) - ["hop", "can-nhac", "chua-nen"].indexOf(b.level) || b.score - a.score);
}

export interface NowWeather { temp: number; humidity: number; rain: number; wind: number }
export interface FieldNote { kind: "am" | "kho" | "gio" | "mua" | "tot"; title: string; body: string }
/** Nhắc ra vườn xem gì. Ngưỡng ở config/gia-dinh.ts, không khuyên thuốc hay phân. */
export function fieldNotes(days: (ForecastDay & { humidity?: number | null; wind?: number | null })[], limit: { dampHumidity: number; dryTmax: number; dryRainMm: number; strongWindKmh: number; heavyRainMm: number }): FieldNote[] {
  const out: FieldNote[] = [], next = days.slice(0, 3), day = (d: string) => (d === days[0]?.date ? "hôm nay" : ngay(d));
  const wet = next.find((d) => d.rain >= limit.heavyRainMm), damp = next.filter((d) => (d.humidity ?? 0) >= limit.dampHumidity), dry = next.filter((d) => d.tmax >= limit.dryTmax && d.rain < limit.dryRainMm), gust = next.find((d) => (d.wind ?? 0) >= limit.strongWindKmh);
  if (wet) out.push({ kind: "mua", title: `Mưa to ${day(wet.date)}, khoảng ${Math.round(wet.rain)} mm`, body: "Xem lại rãnh thoát nước. Lứa đã tới ngày thì cân nhắc hái sớm." });
  if (damp.length >= 2) out.push({ kind: "am", title: `Trời ẩm ${damp.length} ngày liền`, body: "Ẩm lâu thì lá dễ sinh nấm. Mỗi sáng nên đi xem mặt dưới lá, thấy lạ thì chụp vào sổ để HTX xem." });
  if (dry.length) out.push({ kind: "kho", title: `Nắng khô ${dry.map((d) => day(d.date)).join(", ")}`, body: "Ít mưa mà nóng, luống mau khô. Nhớ xem đất và ghi lần tưới." });
  if (gust) out.push({ kind: "gio", title: `Gió mạnh ${day(gust.date)}, tới ${Math.round(gust.wind!)} km/giờ`, body: "Xem lại giàn, lưới che." });
  return out.length ? out : [{ kind: "tot", title: "Ba ngày tới trời yên", body: "Không có mưa to, nắng gắt hay gió mạnh." }];
}

export interface PriceLine { cropId: string; latest: number; low: number; high: number; on: string; place: string; count: number; move: number | null; points: { on: string; price: number }[] }
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Giá mỗi loại: lấy số ở giữa của các lần ghi trong 7 ngày cuối, để một người ghi nhầm không kéo lệch. */
export function priceLines(rows: { crop_id: string; price: number; place: string; seen_on: string }[]): PriceLine[] {
  return [...new Set(rows.map((r) => r.crop_id))].map((cropId) => {
    const mine = rows.filter((r) => r.crop_id === cropId).sort((a, b) => a.seen_on.localeCompare(b.seen_on)), last = mine.at(-1)!, days = [...new Set(mine.map((r) => r.seen_on))];
    const recent = mine.filter((r) => diffDays(last.seen_on, r.seen_on) < 7), before = mine.filter((r) => { const n = diffDays(last.seen_on, r.seen_on); return n >= 7 && n < 21; }), latest = median(recent.map((r) => r.price));
    return { cropId, latest, low: Math.min(...recent.map((r) => r.price)), high: Math.max(...recent.map((r) => r.price)), on: last.seen_on, place: last.place, count: recent.length, move: before.length ? latest / median(before.map((r) => r.price)) - 1 : null, points: days.map((on) => ({ on, price: median(mine.filter((r) => r.seen_on === on).map((r) => r.price)) })) };
  });
}

// ----- Giá trong bài báo và bảng giá dán vào -----
export interface FoundPrice { cropId: string; low: number; high: number; quote: string }
const VND = /(\d{1,3}(?:[.,]\d{3})+|\d{2,3}(?=\s*(?:-|–|đến|tới)?\s*[\d.,]*\s*(?:nghìn|ngàn|k\b)))/;
const toVnd = (s: string) => { const n = Number(s.replace(/[.,]/g, "")); return n < 1000 ? n * 1000 : n; };
/** Tìm "rau X … 35.000 - 37.000 đồng/kg" trong một câu. Chỉ nhận giá theo kg, bỏ giá theo bó, và chỉ nhận khi tên rau đứng ngay trước giá. */
export function pricesInText(text: string, crops: { id: string; name: string }[]): FoundPrice[] {
  const out: FoundPrice[] = [], t = text.normalize("NFC").replace(/\s+/g, " ");
  const re = new RegExp(`${VND.source}(?:\\s*(?:đồng)?\\s*(?:-|–|đến|tới)\\s*${VND.source})?\\s*(?:nghìn|ngàn|k)?\\s*(?:đồng|đ)?\\s*(?:/|một |mỗi )\\s*(?:kg|ký|kí|kilogam|kilôgam)`, "gi");
  let from = 0;
  for (const m of t.matchAll(re)) {
    // Chỉ nhìn đoạn từ giá trước đó tới giá này, trong cùng câu.
    const before = t.slice(from, m.index).split(/[.;!?] |:(?= )/).at(-1)!.toLowerCase(), low = toVnd(m[1]), high = m[2] ? toVnd(m[2]) : low;
    from = m.index + m[0].length;
    if (low < 2000 || high > 300000 || high < low || before.length > 160) continue;
    for (const c of crops) { const n = c.name.toLowerCase(), short = n.replace(/^rau /, ""); if (before.includes(n) || (short !== n && before.includes(`rau ${short}`)) || (short !== n && new RegExp(`(^|[ ,])${short}($|[ ,])`).test(before))) if (!out.some((o) => o.cropId === c.id)) out.push({ cropId: c.id, low, high, quote: `${before.trim()} ${m[0]}`.slice(-200) }); }
  }
  return out;
}
/** Bảng giá dán từ Zalo hoặc Excel: mỗi dòng một loại, "Cải ngọt 22.000" hay "cải ngọt<tab>22". Dòng không hiểu thì trả lại nguyên văn. */
export function readPriceSheet(text: string, crops: { id: string; name: string; aliases: string[] }[]): { rows: { cropId: string; price: number }[]; skipped: string[] } {
  const rows: { cropId: string; price: number }[] = [], skipped: string[] = [], names = crops.flatMap((c) => [c.name, ...c.aliases].map((n) => ({ id: c.id, n: n.normalize("NFC").toLowerCase() }))).sort((a, b) => b.n.length - a.n.length);
  for (const line of text.normalize("NFC").split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 80)) {
    const low = line.toLowerCase(), crop = names.find((x) => low.includes(x.n)), nums = [...(crop ? low.replace(crop.n, " ") : low).matchAll(/\d{1,3}(?:[.,]\d{3})+|\d+/g)].map((m) => Number(m[0].replace(/[.,]/g, ""))).map((n) => (n >= 1 && n < 500 ? n * 1000 : n)).filter((n) => n >= 1000 && n <= 500000);
    if (!crop || !nums.length || /\/ ?bó|một bó/.test(low)) { skipped.push(line.slice(0, 60)); continue; }
    if (!rows.some((r) => r.cropId === crop.id)) rows.push({ cropId: crop.id, price: nums.length > 1 ? (nums[0] + nums[1]) / 2 : nums[0] });
  }
  return { rows, skipped };
}

// ----- Tin báo -----
const TOPICS: [NewsTopic, RegExp][] = [
  ["thoi-tiet", /mưa|bão|el nino|la nina|áp thấp|lũ|ngập|nắng nóng|không khí lạnh|rét|thời tiết|thiên tai|hạn hán|xâm nhập mặn|sạt lở/i],
  ["gia", /giá (rau|nông sản|cải|củ|thực phẩm|phân|vật tư)|tăng giá|giảm giá|rớt giá|được giá|được mùa|thị trường nông sản|tiêu thụ (rau|nông sản)|giải cứu|chợ đầu mối/i],
  ["dat", /đất (nông nghiệp|trồng|đai|canh tác)|thổ nhưỡng|bạc màu|phân bón|phân hữu cơ|cải tạo đất|luân canh/i],
  ["chinh-sach", /hỗ trợ (nông dân|htx|hợp tác xã|sản xuất)|vay vốn|nghị định|nghị quyết|thông tư|ocop|mã số vùng trồng|truy xuất nguồn gốc|vietgap/i],
  ["trong-trot", /trồng rau|rau (sạch|an toàn|xanh|màu|củ|ăn lá)|vùng rau|vụ (đông|hè|xuân)|sâu bệnh|bảo vệ thực vật|khuyến nông|hợp tác xã|nông dân|nhà nông|nông sản|mùa màng|đông xuân|hè thu|trồng trọt|nông nghiệp/i],
];
const FARM = /rau|nông|mùa màng|cánh đồng|đông xuân|hè thu|el nino|trồng|htx|hợp tác xã|vườn|vụ mùa|phân bón|mưa|bão|lũ|rét|không khí lạnh|nắng nóng|ngập/i;
/** Việc của ngành khác, không giúp gì cho hộ trồng rau. */
const OTHER = /thủy sản|thuỷ sản|kiểm ngư|ngư dân|lâm nghiệp|rừng|chăn nuôi|dịch tả|lợn|gia cầm|cao su|dược liệu|nông thôn mới|giải ngân|chỉ tiêu/i;
/** Tin thuộc mục nào. Không dính tới nhà nông thì trả về null và bỏ qua. */
export function topicOf(title: string, summary = ""): NewsTopic | null {
  const t = title.normalize("NFC"), all = `${t} ${summary.normalize("NFC")}`;
  if (!FARM.test(t) || OTHER.test(t)) return null;
  return (TOPICS.find(([, re]) => re.test(t)) ?? TOPICS.find(([k, re]) => k !== "thoi-tiet" && re.test(all)))?.[0] ?? null;
}
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, n) => { const c = d ? Number(d) : h ? parseInt(h, 16) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : "") : ENT[String(n).toLowerCase()] ?? m; });
/** Chỉ giữ chữ: bỏ thẻ, kịch bản, giải mã ký tự. */
export const plain = (s: string) => decode(decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>|\]\]>/g, " ")).replace(/\s+/g, " ").trim();
/** Cắt ở khoảng trắng, không cắt ngang chữ. */
export const short = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, "").replace(/[\s,.;:]+$/, "")}…`);
export interface RssItem { title: string; summary: string; url: string; at: string }
/** Đọc RSS 2.0 hoặc Atom. Chỉ nhận đường dẫn http(s) và có ngày đăng. */
export function parseRss(xml: string): RssItem[] {
  return [...xml.slice(0, 3_000_000).matchAll(/<(item|entry)[\s>]([\s\S]*?)<\/\1>/gi)].slice(0, 100).flatMap(([, , body]) => {
    const tag = (n: string) => new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i").exec(body)?.[1] ?? "";
    const title = plain(tag("title")).slice(0, 200), url = plain(tag("link")) || decode(/<link[^>]*href="([^"]+)"/i.exec(body)?.[1] ?? ""), when = Date.parse(plain(tag("pubDate") || tag("published") || tag("updated")).replace(/GMT\+(\d)$/, "+0$100"));
    return title && /^https?:\/\/[^\s"<>]+$/.test(url) && !Number.isNaN(when) ? [{ title, url: url.slice(0, 500), summary: short(plain(tag("description") || tag("summary")), 200), at: new Date(when).toISOString() }] : [];
  });
}
/** AI viết tóm tắt thì mọi con số trong đó phải có sẵn trong dữ liệu đưa vào. */
export function numbersKnown(text: string, facts: string): boolean {
  const nums = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/[.,]/g, "").replace(/^0+(?=\d)/, "")), have = new Set(nums(facts));
  return nums(text).every((n) => have.has(n));
}
