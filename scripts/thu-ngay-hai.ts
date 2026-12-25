/**
 * Thử mô hình ngày hái khi chưa có sổ thật. Nhiệt độ là số đo thật ở sân bay Đà Nẵng, còn các lứa rau là GIẢ ĐỊNH, do máy dựng ra.
 * Vì vậy kết quả chỉ trả lời: nếu rau lớn theo cách này, thì cần bao nhiêu lứa để máy học được? Không phải độ đúng ngoài ruộng.
 * Dùng: npm run thu-ngay-hai            chấm và ghi docs/cham/ket_qua_ngay_hai.csv
 *       npm run thu-ngay-hai -- --lay   lấy lại nhiệt độ từ NOAA trước
 */
import fs from "node:fs";
import { CROPS, GIA_DINH } from "../src/config/gia-dinh";
import { addDays } from "../src/domain/dates";
import type { DayTemp } from "../src/domain/forecast";
import { tryHarvest, WAY_VN, type PastRow, type Way } from "../src/domain/harvest-model";
import { readCsv, toCsv } from "../src/domain/metrics";

const FILE = "src/config/nhiet-do-da-nang.json", OUT = "docs/cham/ket_qua_ngay_hai.csv", SAMPLE = "src/config/so-cu-mau.json", TO = "2025-08-24", TODAY = "2025-08-25";
/** NOAA GSOD, trạm 48855 (sân bay Đà Nẵng), số đo công khai. Đơn vị gốc là độ F. */
async function layNhietDo() {
  const day: Record<string, [number, number]> = {};
  await Promise.all([2021, 2022, 2023, 2024, 2025].map(async (y) => {
    const r = await fetch(`https://noaa-gsod-pds.s3.amazonaws.com/${y}/48855099999.csv`);
    if (!r.ok) throw new Error(`NOAA trả về ${r.status}`);
    const [head, ...rows] = readCsv(await r.text()), at = (k: string) => head.indexOf(k), c = (s: string) => Math.round(((Number(s) - 32) / 1.8) * 10) / 10;
    for (const x of rows) { const lo = Number(x[at("MIN")]), hi = Number(x[at("MAX")]); if (lo < 200 && hi < 200 && lo <= hi) day[x[at("DATE")]] = [c(x[at("MIN")]), c(x[at("MAX")])]; }
  }));
  fs.writeFileSync(FILE, `{\n"nguon": "NOAA, trạm sân bay Đà Nẵng",\n"ngay": {\n${Object.keys(day).sort().map((d) => `"${d}": ${JSON.stringify(day[d])}`).join(",\n")}\n}\n}\n`);
}
/** Số ngẫu nhiên lặp lại được: chạy lần nào cũng ra như nhau. */
function may(seed: number) { let a = seed >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { r, gauss: () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()) }; }
type World = "nhiet" | "nhiet-nong-qua" | "lich";
const WORLD: Record<World, string> = { nhiet: "Rau lớn theo nhiệt độ", "nhiet-nong-qua": "Rau lớn theo nhiệt độ, nóng quá 29 độ thì chậm lại", lich: "Rau lớn theo số ngày cố định, không theo nhiệt" };
/** Dựng sổ của một HTX. Nền và ngưỡng thật của mỗi HTX lệch ngẫu nhiên với số giả định; ngày hái lệch thêm vì lịch bán, trời mưa. */
function dungSo(c: (typeof CROPS)[number], temps: Map<string, number>, n: number, world: World, seed: number, noise: number): PastRow[] {
  const m = may(seed), base = c.base_temp + (m.r() * 8 - 4), scale = 0.85 + m.r() * 0.5, mid = (c.days_min + c.days_max) / 2, need = mid * scale * (25.5 - base), rows: PastRow[] = [];
  for (let tries = 0; rows.length < n && tries < n * 60; tries++) {
    const sownOn = addDays("2022-01-05", Math.floor(m.r() * 1290));
    if (!c.sow_months.includes(Number(sownOn.slice(5, 7)))) continue;
    let sum = 0, k = 0;
    if (world === "lich") k = mid * scale;
    else while (sum < need && k < 150) { k++; const t = temps.get(addDays(sownOn, k)); if (t === undefined) break; const x = world === "nhiet-nong-qua" && t > 29 ? 29 - (t - 29) : t; sum += Math.max(0, x - base); }
    const days = Math.max(8, Math.round(k + m.gauss() * noise)), harvestedOn = addDays(sownOn, days);
    if (harvestedOn < TO) rows.push({ sownOn, harvestedOn });
  }
  return rows.sort((a, b) => a.sownOn.localeCompare(b.sownOn));
}
async function main() {
  if (process.argv.includes("--lay")) await layNhietDo();
  const temps: DayTemp[] = Object.entries((JSON.parse(fs.readFileSync(FILE, "utf8")) as { ngay: Record<string, [number, number]> }).ngay).map(([date, [tmin, tmax]]) => ({ date, tmin, tmax })), byDay = new Map(temps.map((t) => [t.date, (t.tmin + t.tmax) / 2]));
  for (let d = temps[0].date, last = 0; d <= TO; d = addDays(d, 1)) { const t = byDay.get(d); if (t === undefined) byDay.set(d, last); else last = t; } // trạm nghỉ vài ngày thì dùng số hôm trước
  const set = { minRows: GIA_DINH.learnMinRows, holdout: GIA_DINH.calibrateHoldout, standDay: GIA_DINH.learnStandDay, pull: GIA_DINH.learnPull, averageOver: GIA_DINH.futureTempFromLastDays }, HTX = 20, NOISE = 2;
  const out: (string | number)[][] = [["Thế giới giả định", "Số lứa trong sổ", "Cách đoán", "Lứa đem thử", "Đoán đúng (%)", "Lệch trung bình (ngày)", "Khoảng đoán rộng (ngày)", "Số lần máy đề nghị dùng (%)"]];
  for (const world of ["nhiet", "nhiet-nong-qua", "lich"] as World[]) for (const n of [12, 20, 40, 80]) {
    const sum: Partial<Record<Way, { hits: number; miss: number; width: number; n: number }>> = {}; let offered = 0, runs = 0;
    for (const [ci, c] of CROPS.entries()) for (let h = 0; h < HTX; h++) {
      const t = tryHarvest(dungSo(c, byDay, n, world, 1000 * ci + h + 7, NOISE), temps, c, set, TODAY);
      if (!t) continue;
      runs++; if (t.better) offered++;
      for (const s of t.scores) { const o = (sum[s.way] ??= { hits: 0, miss: 0, width: 0, n: 0 }); o.hits += s.hits; o.miss += s.missDays * t.test; o.width += s.width * t.test; o.n += t.test; }
    }
    for (const [w, o] of Object.entries(sum)) out.push([WORLD[world], n, WAY_VN[w as Way], o.n, Math.round((o.hits / o.n) * 1000) / 10, Math.round((o.miss / o.n) * 100) / 100, Math.round((o.width / o.n) * 10) / 10, w === "may" ? Math.round((offered / runs) * 1000) / 10 : ""]);
  }
  fs.writeFileSync(OUT, "\uFEFF" + toCsv(out).replace(/^\uFEFF/, ""));
  console.table(out.slice(1).map((r) => ({ the_gioi: String(r[0]).slice(0, 40), lua: r[1], cach: r[2], thu: r[3], dung: r[4], lech: r[5], rong: r[6], de_nghi: r[7] })));
  // Sổ mẫu cho bản xem thử, ghi rõ là giả định trên màn hình.
  const vn = (d: string) => d.split("-").reverse().join("/"), mau = ["cai-ngot", "rau-muong"].flatMap((id, i) => { const c = CROPS.find((x) => x.id === id)!; return dungSo(c, byDay, 40, "nhiet", 31 + i, NOISE).map((r) => `${c.name},${vn(r.sownOn)},${vn(r.harvestedOn)}`); });
  fs.writeFileSync(SAMPLE, JSON.stringify(["Loại rau,Ngày gieo,Ngày hái", ...mau], null, 1) + "\n");
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
