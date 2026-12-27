/** Tra tên thuốc trong danh mục được phép dùng của Bộ (Thông tư 75/2025, bổ sung theo Thông tư 28/2026). Chỉ để sửa tên nghe nhầm, đọc nhầm; KHÔNG khuyên dùng thuốc nào, không suy ra ngày cách ly. */
import M from "@/config/danh-muc-thuoc.json";
import { HOAT_CHAT } from "@/config/hoat-chat";
import { boDau, khac, nhanThuoc, type DongChu, type HaiMo, type NhanThuoc } from "./doc-may";
export interface Thuoc { ten: string; dang: string[]; hoatChat: string; nhom: string }
/** Viết lại theo âm: "ra đi ần" và "Radiant", "ri đô min gôn" và "Ridomil Gold" ra cùng một chuỗi. Người Việt đọc cuối vần chỉ có n, m, ng, t, c, p nên bỏ r, s, l, d ở cuối vần. */
export const am = (s: string) => boDau(s).replace(/[^a-z]/g, "").replace(/ph/g, "f").replace(/c(?=[eiy])/g, "s").replace(/ch|ck|qu|[cq]/g, "k").replace(/th/g, "t").replace(/x/g, "s").replace(/z|gi(?=[aeou])/g, "d").replace(/y/g, "i").replace(/w/g, "u").replace(/n[gh](?![aeiou])/g, "n").replace(/h/g, "")
  .replace(/l(?=[^aeiou]|$)/g, "n").replace(/[rs](?=[^aeiou]|$)/g, "").replace(/(?<=n)[dt]$/, "").replace(/(.)\1+/g, "$1");
/** Viết lại theo mặt chữ: máy đọc ảnh hay lẫn 0 với O, 1 với l, 5 với S. */
const mat = (s: string) => boDau(s).replace(/0/g, "o").replace(/[1|!]/g, "l").replace(/5/g, "s").replace(/8/g, "b").replace(/[^a-z]/g, "").replace(/rn/g, "m").replace(/i/g, "l");
type Dong = { t: string; am: string; mat: string; i: number };
const DS: Dong[] = (M.thuoc as [string, string, number, number, string][]).map((x, i) => ({ t: x[0], am: am(x[0]), mat: mat(x[0]), i }));
const nhom = (k: "am" | "mat") => { const m = new Map<string, Dong[]>(), n = new Map<number, Dong[]>(); for (const d of DS) { m.set(d[k], [...(m.get(d[k]) ?? []), d]); n.set(d[k].length, [...(n.get(d[k].length) ?? []), d]); } return { m, n }; };
let AM: ReturnType<typeof nhom> | null = null, MAT: ReturnType<typeof nhom> | null = null;
const hoat = (s: string) => s.replace(/\s*\([^)]*\)/g, "").replace(/\s*\d[\d.,]*\s*(?:%|g\/kg|g\/l|w\/w|IU\/mg)?/gi, "").replace(/\s+\+\s+/g, " + ").trim();
const ra = (d: Dong): Thuoc => { const x = M.thuoc[d.i] as [string, string, number, number, string]; return { ten: x[0], dang: x[1] ? x[1].split(", ") : [], hoatChat: hoat(M.hoatChat[x[2]]), nhom: M.nhom[x[3]] }; };
/** Tên gần nhất. Hai tên khác nhau cùng gần như nhau thì không đoán. */
function gan(q: string, k: "am" | "mat", goc: string, muc: number): { d: Dong; x: number } | null {
  if (q.length < 4) return null; const b = k === "am" ? (AM ??= nhom("am")) : (MAT ??= nhom("mat")), g = boDau(goc).replace(/[^a-z]/g, ""), chon = (l: Dong[], x: number) => { const s = l.map((d) => ({ d, x, y: khac(g, boDau(d.t).replace(/[^a-z]/g, "")) })).sort((a, c) => a.y - c.y); return s.length === 1 || s[0].y < s[1].y ? { d: s[0].d, x: x + s[0].y / 1000 } : null; };
  const dung = b.m.get(q); if (dung) return chon(dung, 0); if (q.length < 5) return null;
  const cho = Math.max(1, Math.floor(q.length * muc)); let it = cho + 1, l: Dong[] = [];
  for (let n = q.length - cho; n <= q.length + cho; n++) for (const d of b.n.get(n) ?? []) { if (d[k][0] !== q[0]) continue; const z = khac(q, d[k]); if (z < it) { it = z; l = [d]; } else if (z === it && z <= cho) l.push(d); }
  return it <= cho && l.length ? chon(l, it / q.length) : null;
}
export function timThuoc(ten: string, cach: "am" | "mat" = "am"): Thuoc | null { const g = ten.replace(/\s+\d[\d.,]*\s?[A-Za-z]{2,3}$/, ""), x = gan(cach === "am" ? am(g) : mat(g), cach, g, 0.17); return x && ra(x.d); }

/** Chữ thường gặp trong câu, không thể nằm trong tên thuốc nghe được. */
const THUONG = new Set("cho,ở,lên,trên,luống,cách,ly,đợt,trừ,trị,xong,rồi,cải,rau,muống,dền,mồng,tơi,ngọt,bữa,hôm,sáng,chiều,trưa,tối,nay,qua,hai,ba,bốn,năm,sáu,bảy,tám,chín,mười,một,ngày,tuần,thuốc,sâu,rầy,bệnh,rệp,bọ,nhện,ngừa,phòng,phun,xịt,đánh,dùng,lấy,pha,bơm,rải,bằng,với,và,nước,gừng,tỏi,ớt,chế,phẩm,dầu,nấm,xanh,trắng,sinh,học,vi,vôi,xà,phòng,loãng,lá,rễ,cây,hết,mới,vừa,tui,tôi,hồi,bình,nắp,gốc,vườn,nhà,sau,trước,vì,bị,nhiều,đỏ,vàng,rượu,khoáng,hạt,na,thối,đốm,sương,mai,tơ,khoang,đục,cuốn,trĩ,nhảy,lứa,cả,mấy,ngoài,trong,được,có,không,chưa,cái,loại,chai,gói,hữu,cơ,sát,bờ,rào,phân,gà,tro,trấu,chuồng,tuyến,trùng,giao,hợp,tác,xã".split(",")), SO_DEM = new Set("một,hai,ba,bốn,năm,sáu,bảy,tám,chín,mười".split(","));
/** Tên thuốc chỉ đứng ngay sau các chữ này. */
const DAN = /^(?:phun|xịt|đánh|pha|dùng|lấy|rải|bơm|thuốc|bằng|nắp|gói|chai|bình|ngừa|sâu|bệnh|rầy|nấm|với)$/i;
/** Nói tên hoạt chất (Abamectin) thì giữ nguyên, không đổi sang tên thương phẩm nào. */
const HC = new Set([...HOAT_CHAT, ...M.hoatChat.map((x) => x.split(/[\d(+]/)[0])].map(am).filter((x) => x.length > 4));
/** Tìm tên thuốc trong câu nói, kể cả khi điện thoại ghi rời từng âm: "a ba ti méc". */
export function thuocTrongCau(t: string): { ten: string; thuoc: Thuoc; tu: number; den: number } | null {
  const w = t.replace(/([,.;:!?])(?=\s|$)/g, " $1 ").split(/\s+/).filter(Boolean), moc = w.findIndex((x) => /^(?:phun|xịt|đánh|pha|dùng|lấy|rải|bơm|thuốc|bằng)$/i.test(x)); let tot: { i: number; n: number; d: Dong; s: number } | null = null; if (moc < 0) return null;
  for (let i = moc + 1; i < w.length; i++) if (DAN.test(w[i - 1])) for (let n = 1; n <= 5 && i + n <= w.length; n++) {
    const c = w.slice(i, i + n); if (c.some((x, k) => (THUONG.has(x.toLowerCase()) && !(k && SO_DEM.has(x.toLowerCase()))) || /\d|^[^\p{L}]+$/u.test(x))) break; const g = c.join(" "), q = am(g); if (q.length < 5) continue;
    if (HC.has(q)) return null; const x = gan(q, "am", g, 0.17); if (!x) continue; const s = q.length * (1 - 3 * x.x); if (s > 0 && (!tot || s > tot.s)) tot = { i, n, d: x.d, s };
  }
  if (!tot) return null; const sau = w[tot.i + tot.n] ?? "", dang = /^\d[\d.,]*[A-Za-z]{2,3}$/.test(sau) ? ` ${sau.toUpperCase()}` : "", x = ra(tot.d); return { ten: x.ten + dang, thuoc: x, tu: tot.i, den: tot.i + tot.n };
}
const HCM = new Set([...HOAT_CHAT, ...M.hoatChat.map((x) => x.split(/[\d(+]/)[0])].map(mat).filter((x) => x.length > 4));
const DANG = /(\d[\d.,]*)\s?(EC|SC|WP|WG|SL|WDG|SP|GR|EW|ME|SG|OD|CS|DP|AS|DC)(?![\p{L}])/iu;
/** Tìm tên thuốc trên các dòng đọc từ nhãn. Chữ càng to càng đáng tin; `uu` là dòng mô hình cho là tên. Tên chỉ GẦN giống thì phải có thêm bằng chứng trên chính nhãn đó: đúng dạng thuốc (2.5EC) hoặc đúng hoạt chất. Sửa nhầm thành thuốc khác tệ hơn để trống. */
export function thuocTrenNhan(ds: DongChu[], uu: string | null): Thuoc | null {
  const chu = boDau(ds.map((d) => d.t).join(" \n ")); if (/phan bon|ph[a-z]n b[a-z]n la/.test(chu)) return null;
  const dang = new Set([...`${uu ?? ""} ${ds.map((d) => d.t).join(" ")}`.matchAll(new RegExp(DANG, "giu"))].map((x) => `${x[1].replace(",", ".")}${x[2].toUpperCase()}`));
  const chung = (d: Dong) => { const x = ra(d); return x.dang.some((y) => dang.has(y)) || x.hoatChat.split(" + ").some((h) => h.length > 5 && chu.includes(boDau(h).split(/[ -]/)[0])); };
  let tot: [number, Dong] | null = null;
  for (const { t, h, m } of [...(uu ? [{ t: uu, h: 4, m: 1 }] : []), ...ds.filter((d) => !/(?:hoat|thanh|hop) ?(?:chat|phan)|chua hoat|[%]|g\/l|g\/kg/.test(boDau(d.t))).map((d) => ({ ...d, m: 0 }))]) { const w = t.split(/[^\p{L}\d|!.-]+/u).filter(Boolean); for (let i = 0; i < w.length; i++) for (let n = 1; n <= 3 && i + n <= w.length; n++) {
    const g = w.slice(i, i + n).join(" "), q = mat(g); if (q.length < 5 || HCM.has(q) || /[à-ỹđ]/i.test(g.normalize("NFC")) || !/\p{Lu}/u.test(g)) continue;
    const x = gan(q, "mat", g, 0.17); if (!x || ((x.x > 0.002 || q.length < 7) && !chung(x.d)) || (!m && h < 1.25 && !chung(x.d))) continue;
    const s = Math.min(h, 4) * 2 + q.length * (1 - 3 * x.x) + (n > 1 ? 1 : 0); if (!tot || s > tot[0]) tot = [s, x.d];
  } }
  return tot && ra(tot[1]);
}
export const nguonDanhMuc = { nguon: M.nguon, so: DS.length };
/** Đọc nhãn rồi đối chiếu danh mục: sửa tên đọc sai, điền hoạt chất đúng theo danh mục. Hoạt chất đọc được mà khác hẳn danh mục thì không sửa, vì có thể là thuốc khác. */
export function nhanDoiChieu(m: HaiMo, ds: DongChu[]): NhanThuoc & { trongDanhMuc: boolean } {
  const g0 = nhanThuoc(m, ds), tho0 = g0.pesticide?.replace(/ \([^)]*\)$/, "") ?? null, tho = tho0 && /^(?:tên|thương|phẩm|sản phẩm|thuốc|công ty)(?!\p{L})/iu.test(tho0) ? null : tho0, g = tho ? g0 : { ...g0, pesticide: g0.active }, t = thuocTrenNhan(ds, tho), dau = (s: string) => boDau(s).split(/[ -]/)[0];
  if (!t || (g.active && !boDau(t.hoatChat).includes(dau(g.active)) && am(tho ?? "") !== am(t.ten))) return { ...g, trongDanhMuc: false };
  const d = DANG.exec(tho ?? "") ?? ds.map((x) => DANG.exec(x.t)).find(Boolean), doc = d ? `${d[1].replace(",", ".")}${d[2].toUpperCase()}` : "", dang = t.dang.includes(doc) ? doc : t.dang.length === 1 ? t.dang[0] : doc, hc = t.hoatChat || g.active;
  return { ...g, pesticide: `${t.ten}${dang ? ` ${dang}` : ""}${hc ? ` (${hc})` : ""}`, active: hc, trongDanhMuc: true };
}
