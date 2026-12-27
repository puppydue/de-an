/** Mô hình tự huấn luyện: đọc câu nói, đoán loại việc. Hồi quy softmax trên từ và cụm từ, chạy ngay trong web, không gọi ra ngoài. */
import { digits, ruleKind, type DraftKind } from "./voice";

export const KINDS: DraftKind[] = ["sow", "water", "fertilize", "spray", "harvest", "note"];
/** Tên loại việc trong bảng CSV. */
export const KIND_VN: Record<DraftKind, string> = { sow: "gieo", water: "tưới", fertilize: "bón", spray: "phun", harvest: "hái", note: "ghi chú" };
/** Số ô nhớ. Cụm từ được băm vào ô nên tệp mô hình không chứa chữ nào của người nói. */
export const BUCKETS = 16384;
const CROP = /(?:rau )?(?:cải ngọt|cải thìa|cải bẹ|cải xanh|mồng tơi|mùng tơi|rau muống|rau dền|dền đỏ|dền xanh|xà lách|muống|dền|cải)(?= |$)/g;
/** Bỏ dấu tiếng Việt, để câu gõ không dấu vẫn đọc được. */
export const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
/** Tên rau thành "_rau", con số thành "_so": mô hình học cách nói, không học thuộc tên rau hay số kg. */
export function tokens(text: string): string[] {
  return digits(text).replace(/\d+(?:[.,/]\d+)*/g, " _so ").replace(/[^\p{L}_]+/gu, " ").trim().replace(CROP, "_rau").split(/\s+/).filter(Boolean);
}
const DONG_TU = new Set("tuoi,doi,ruoi,xa,bom,dan,tat,bon,thuc,rai,rac,vai,phun,xit,danh,hai,thu,cat,nho,be,ngat,lat,gom,can,gieo,trong,cay,dam,xuong,sa,tra,uom,uong,giam,cam".split(","));
/** Từ đơn, cụm 2 và 3 từ (có dấu), cộng từ đơn và cụm 2 từ bỏ dấu. */
export function features(text: string): string[] {
  const w = ["^", ...tokens(text), "$"], p = w.map(plain), out = new Set<string>();
  const add = (list: string[], tag: string, max: number) => { for (let n = 1; n <= max; n++) for (let i = 0; i + n <= list.length; i++) { const g = list.slice(i, i + n); if (n > 1 || !/^[\^$]$/.test(g[0])) out.add(tag + g.join(" ")); } };
  add(w, "", 3); add(p, "~", 2);
  // Ý kiến của luật cũng là một dấu hiệu: máy tự học lúc nào nên nghe luật.
  const r = ruleKind(text); for (const x of ["a", "b", "c"]) out.add(`#${x}${r.kind}${r.firm ? "!" : ""}`);
  // Động từ đứng đầu, và chữ đứng trước động từ, thường quyết định việc đã làm hay chưa.
  const v = p.findIndex((x) => DONG_TU.has(x)); if (v > 0) { out.add(`@${p[v]}`); out.add(`@${p[v - 1]}>${p[v]}`); for (let i = Math.max(1, v - 4); i < v; i++) out.add(`<${p[i]}`); } else out.add("@khong");
  return [...out];
}
export function bucket(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % BUCKETS; }

export interface Weights { /** BUCKETS × 6 số, xếp theo loại việc. */ w: ArrayLike<number>; bias: number[]; scale: number }
export interface Guess { kind: DraftKind; /** Độ chắc, từ 0 tới 1. */ p: number; /** Cụm từ làm máy nghiêng về loại việc đó. */ why: string[] }
const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
const K = KINDS.length;
export function predict(m: Weights, text: string): Guess {
  const f = features(text), unit = m.scale / Math.sqrt(f.length || 1), z = KINDS.map((_, k) => f.reduce((s, x) => s + m.w[bucket(x) * K + k] * unit, m.bias[k])), p = softmax(z), best = p.indexOf(Math.max(...p));
  const why = f.filter((x) => !/^~|[\^$_]/.test(x) && !/^(cho|rồi|xong|được|nay|qua|hôm|sáng|chiều|ở|của|lại|thêm)$/.test(x)).map((x) => { const b = bucket(x) * K; let mean = 0; for (let k = 0; k < K; k++) mean += m.w[b + k] / K; return [x, m.w[b + best] - mean] as const; }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
  return { kind: KINDS[best], p: p[best], why };
}

export interface Example { text: string; kind: DraftKind; /** Câu thật thì nặng hơn câu soạn sẵn. */ weight?: number }
/** Bộ sinh số ngẫu nhiên có hạt giống: huấn luyện lại thì ra đúng mô hình cũ. */
export function random(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Học bằng cách đọc từng câu, đoán, sai chỗ nào chỉnh trọng số chỗ đó, lặp nhiều vòng. */
export function train(data: Example[], o: { rounds?: number; rate?: number; shrink?: number; seed?: number } = {}): Weights {
  const { rounds = 30, rate = 0.5, shrink = 1e-4, seed = 7 } = o, w = new Float64Array(BUCKETS * K), bias = KINDS.map(() => 0), rnd = random(seed);
  const rows = data.map((d) => { const f = features(d.text).map(bucket); return { f, y: KINDS.indexOf(d.kind), u: 1 / Math.sqrt(f.length || 1), g: d.weight ?? 1 }; });
  for (let r = 0; r < rounds; r++) {
    for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
    const step = rate / (1 + r * 0.15);
    for (const { f, y, u, g } of rows) {
      const p = softmax(KINDS.map((_, k) => f.reduce((s, b) => s + w[b * K + k] * u, bias[k])));
      for (let k = 0; k < K; k++) { const e = (p[k] - (k === y ? 1 : 0)) * g * step; bias[k] -= e * 0.1; for (const b of f) w[b * K + k] -= e * u + step * shrink * w[b * K + k]; }
    }
  }
  return { w, bias, scale: 1 };
}

/** Dưới mức này thì theo luật. Chọn bằng bộ câu dạy, không chọn bằng bộ câu chấm. */
export const SURE = 0.3;
/** Luật thấy chữ "phun" thì máy phải chắc từng này mới được nói là việc khác ("phun mưa", "phun sương" là tưới). */
const CAI_PHUN = 0.8;
/** Ghép luật với mô hình. Việc CHƯA làm thì luật luôn thắng, máy không được biến thành đã làm. Phun thuốc thì máy phải rất chắc mới được đổi, và luôn nhắc người xem kỹ, vì bỏ sót lần phun là sai ngày cách ly. */
export function chooseKind(rule: { kind: DraftKind; firm: boolean }, g: Guess | null, sure = SURE): { kind: DraftKind; by: "luat" | "may-hoc"; /** Hai bên nói khác nhau: nhắc người xem kỹ. */ unsure: boolean } {
  if (!g) return { kind: rule.kind, by: "luat", unsure: rule.kind === "note" && !rule.firm };
  const differ = g.kind !== rule.kind;
  if (rule.firm || g.p < (rule.kind === "spray" && differ ? CAI_PHUN : sure)) return { kind: rule.kind, by: "luat", unsure: differ };
  return { kind: g.kind, by: "may-hoc", unsure: g.p < 0.8 || (differ && rule.kind === "spray") };
}
