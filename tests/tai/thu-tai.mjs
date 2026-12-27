/**
 * Thử tải bản thật. WEB, DU_LIEU (tệp JSON từ chuan-bi.ts), VIEC (server-reference-manifest.json của bản đang chạy).
 * Dùng: node tests/tai/thu-tai.mjs tranh          60 nhà cùng đặt một loại rau trong một lúc
 *       node tests/tai/thu-tai.mjs chay 30 3600   30 người, 3600 giây, vào rải rác 4 người mỗi giây, mỗi người nghỉ 2 tới 8 giây giữa hai việc
 */
import fs from "node:fs";
const [, , kieu, nguoi = "30", giay = "60"] = process.argv, WEB = process.env.WEB, D = JSON.parse(fs.readFileSync(process.env.DU_LIEU, "utf8"));
const M = Object.values(JSON.parse(fs.readFileSync(process.env.VIEC, "utf8")).node), ID = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(process.env.VIEC, "utf8")).node).map(([id, v]) => [v.exportedName, id]));
if (!M.length || !ID.checkout) throw new Error("Không đọc được danh sách việc.");
const do_ = {}, hong = {}, bao = {}, nghi = (ms) => new Promise((r) => setTimeout(r, ms)), chon = (a) => a[Math.floor(Math.random() * a.length)];
const ghi = (ten, ms) => (do_[ten] ??= []).push(ms), loi = (x) => (hong[x] = (hong[x] ?? 0) + 1);
class Nguoi {
  constructor(i) { this.ip = `10.9.${i >> 8}.${i & 255}`; this.phien = ""; }
  async goi(ten, duong, o = {}) {
    const t = performance.now();
    try {
      const r = await fetch(WEB + duong, { redirect: "manual", signal: AbortSignal.timeout(30000), ...o, headers: { "x-forwarded-for": this.ip, "x-forwarded-proto": "https", ...(this.phien ? { cookie: this.phien } : {}), ...o.headers } }), chu = await r.text();
      ghi(ten, performance.now() - t); const c = r.headers.getSetCookie().find((x) => x.startsWith("phien=")); if (c) this.phien = c.split(";")[0];
      if (r.status >= 400) loi(`${ten} ${r.status}`); if (this.phien && !o.method && r.status >= 300 && r.status < 400) loi(`${ten} bị đẩy sang ${r.headers.get("location")}`);
      return { r, chu };
    } catch (e) { ghi(ten, performance.now() - t); loi(`${ten} ${e.name} ${e.cause?.code ?? ""}`); return { chu: "" }; }
  }
  async viec(ten, viec, duong, o) {
    const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(`_1_${k}`, String(v)); f.append("0", '[{},"$K1"]');
    const x = await this.goi(ten, duong, { method: "POST", body: f, headers: { "next-action": ID[viec], accept: "text/x-component", origin: WEB } }), e = /"error":"(?!\$)([^"]+)"/.exec(x.chu)?.[1];
    if (e) { const gon = e.replace(/[\d,.]+/g, "N"); bao[`${ten}: ${gon}`] = (bao[`${ten}: ${gon}`] ?? 0) + 1; if (/Có lỗi/.test(e)) loi(`${ten} lỗi trong máy`); } else if (x.r && !/^\d+:/m.test(x.chu) && x.r.status === 200) loi(`${ten} trả lời lạ`);
    return { ...x, e };
  }
  vao(phone) { return this.viec("đăng nhập", "signIn", "/dang-nhap", { phone, password: D.mk }); }
}
const cho = D.dau.kho.filter((k) => k.con > 0), bang = () => Object.entries(do_).map(([k, a]) => { const s = a.toSorted((x, y) => x - y), p = (q) => Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))]); return { viec: k, lan: s.length, p50: p(0.5), p95: p(0.95), p99: p(0.99), lau_nhat: p(1) }; }).sort((a, b) => b.lan - a.lan);
const ma = (chu) => /DON-[A-Z0-9]+/.exec(/"done":"([^"]*)"/.exec(chu)?.[1] ?? "")?.[0];
async function khach(p, phone, het) {
  await p.vao(phone); const don = [];
  while (Date.now() < het) {
    await p.goi("chợ", "/cho"); await nghi(2000 + Math.random() * 6000); await p.goi("trang rau", `/rau/${chon(cho).rau}`); await nghi(2000 + Math.random() * 6000);
    const k = chon(cho), x = await p.viec("đặt rau", "checkout", "/cho/thanh-toan", { [`kg|${k.dot}|${k.rau}`]: 0.5, way: "home" }), id = ma(x.chu);
    if (id) { don.push(id); await p.goi("xem đơn", `/cho/don/${id}`); } await nghi(2000 + Math.random() * 6000); await p.goi("danh sách đơn", "/cho/don");
    if (don.length && (don.length > 1 || Math.random() < 0.6)) { const d = don.shift(); await p.viec("hủy đơn", "cancelOrder", `/cho/don/${d}`, { id: d }); } await nghi(2000 + Math.random() * 6000);
  }
}
const xem = (ds) => async (p, het) => { while (Date.now() < het) { const d = chon(ds); await p.goi(d === "/" ? "trang chủ" : d, d); await nghi(2000 + Math.random() * 6000); } };
async function nong(p, x, het) {
  await p.vao(x.phone);
  while (Date.now() < het) { await p.goi("/nong-ho", "/nong-ho"); await nghi(3000 + Math.random() * 9000); await p.viec("ghi sổ", "addLog", "/nong-ho/mua-vu", { batch: chon(x.lua), kind: "water", note: "thử tải", client_key: crypto.randomUUID() }); await nghi(3000 + Math.random() * 9000); await p.goi("/nong-ho/nhat-ky", "/nong-ho/nhat-ky"); await nghi(3000 + Math.random() * 9000); }
}
const t0 = Date.now();
if (kieu === "tranh") {
  const k = cho.find((x) => x.rau === "rau-muong") ?? cho[0], ds = D.nha.slice(0, 60).map((s, i) => [new Nguoi(i), s]); await Promise.all(ds.map(([p, s]) => p.vao(s)));
  const kq = await Promise.all(ds.map(([p]) => p.viec("đặt rau cùng lúc", "checkout", "/cho/thanh-toan", { [`kg|${k.dot}|${k.rau}`]: 2, way: "home" }))), duoc = kq.filter((x) => ma(x.chu)).length;
  console.log(JSON.stringify({ rau: k.rau, con_truoc: k.con, nha: ds.length, moi_nha: 2, dat_duoc: duoc, dung_ra: Math.floor(k.con / 2) }));
} else {
  const n = Number(nguoi), vaoHet = n * 250, het = Date.now() + vaoHet + Number(giay) * 1000, ql = D.lam.filter((x) => x.role === "manager"), nh = D.lam.filter((x) => x.role === "farmer"), dp = D.lam.find((x) => x.role === "coordinator"), v = [];
  const dem = { khach: 0, xem: 0, nong: 0, ql: 0, dp: 0 };
  for (let i = 0; i < n; i++) v.push((async () => {
    await nghi(Math.random() * vaoHet); const p = new Nguoi(200 + i);
    if (i === 0) { dem.dp++; await p.vao(dp.phone); return xem(["/dieu-phoi", "/dieu-phoi/giao", "/dieu-phoi/tien", "/dieu-phoi/dot"])(p, het); }
    if (i % 10 === 1) { dem.ql++; const q = ql[Math.floor(i / 10) % ql.length]; await p.vao(q.phone); return xem(["/htx", "/htx/lua", "/htx/phieu", "/htx/gieo"])(p, het); }
    if (i % 5 === 2) { dem.nong++; return nong(p, nh[Math.floor(i / 5) % nh.length], het); }
    if (i % 4 === 3) { dem.xem++; return xem(["/", "/rau", "/mon", "/cach-hoat-dong", "/hop-tac-xa"])(p, het); }
    dem.khach++; return khach(p, D.nha[60 + (i % (D.nha.length - 60))], het);
  })());
  const nhip = setInterval(() => fs.writeFileSync(process.env.KET_QUA ?? "/dev/null", JSON.stringify({ giay: Math.round((Date.now() - t0) / 1000), bang: bang(), hong, bao })), 20000);
  await Promise.all(v); clearInterval(nhip); console.log(JSON.stringify(dem));
}
const tong = Object.values(do_).flat().length; console.log(`${tong} lượt trong ${Math.round((Date.now() - t0) / 1000)} giây`); console.table(bang()); console.log("HỎNG", hong); console.log("Máy từ chối đúng luật", bao);
if (Object.keys(hong).length) process.exitCode = 1;
