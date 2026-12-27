/** Dạy máy hiểu câu nói: npm run day-may. Có tệp du-lieu-hoc/cau-that.csv (cột: Câu nói, Việc) thì học thêm câu thật. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import { CAU_KHO, CAU_NOI } from "@/ai/bo-cham";
import { chooseKind, KIND_VN, KINDS, plain, predict, random, SURE, tokens, train, type Example, type Guess, type Weights } from "@/domain/learn";
import { readCsv, toCsv } from "@/domain/metrics";
import { ruleKind, type DraftKind } from "@/domain/voice";
import { soanCau, soanThem } from "./cau-day";

const TEN = KIND_VN;
const doc = (f: string): Example[] => readCsv(fs.readFileSync(f, "utf8")).slice(1).filter((r) => r[0]?.trim()).map((r, i) => { const v = r[1]?.trim().toLowerCase() ?? "", kind = KINDS.find((k) => k === v || TEN[k] === v); if (!kind) throw new Error(`${f}, dòng ${i + 2}: cột Việc phải là ${Object.values(TEN).join(", ")}`); return { text: r[0], kind }; });
const khoa = (t: string) => plain(tokens(t).join(" ")), pct = (a: number, b: number) => `${a}/${b} (${Math.round((a / b) * 1000) / 10}%)`;

const CHAM = "docs/cham/cau_cham_noi.csv", THAT = "du-lieu-hoc/cau-that.csv", chi = process.argv.includes("--thu");
const cham = doc(CHAM), khoaBo = [2, 3, 4, 5].map((i) => ({ i, ds: doc(`docs/cham/cau_cham_noi_${i}.csv`) })), that = fs.existsSync(THAT) ? doc(THAT) : [];
// Giữ riêng một phần ba câu thật để chấm. Chia theo mã băm của câu nên lần nào cũng chia giống nhau.
const rieng = (t: string) => createHash("sha1").update(khoa(t)).digest()[0] % 3 === 0, thatCham = that.filter((x) => rieng(x.text)), thatHoc = that.filter((x) => !rieng(x.text)).map((x) => ({ ...x, weight: 3 }));
const cam = new Set([...cham, ...khoaBo.flatMap((b) => b.ds), ...thatCham].map((x) => khoa(x.text))), rnd = random(2026), soan = [...soanCau(rnd, 6, plain), ...soanThem(rnd, 22, plain)].filter((x) => !cam.has(khoa(x.text)));

type Row = { text: string; kind: DraftKind; g: Guess };
const dem = (rows: Row[], f: (r: Row) => DraftKind) => rows.filter((r) => f(r) === r.kind).length, luat = (r: Row) => ruleKind(r.text).kind, may = (r: Row) => r.g.kind, ghep = (sure: number) => (r: Row) => chooseKind(ruleKind(r.text), r.g, sure).kind;
// Bước 1: chia năm phần theo KHUNG câu (không để một khung nằm ở cả hai bên), chọn mức chắc chắn.
const nhom = [...new Set(soan.map((x) => x.khung))], thu = new Map(nhom.map((k, i) => [k, i % 5])), cheo: Row[] = [];
for (let i = 0; i < 5; i++) { const m = train(soan.filter((x) => thu.get(x.khung) !== i), { rounds: 15 }); for (const x of soan.filter((y) => thu.get(y.khung) === i)) cheo.push({ ...x, g: predict(m, x.text) }); }
console.log(`Câu dạy: ${soan.length} câu soạn (giả định), ${thatHoc.length} câu thật.\n\nThử chéo trên câu dạy, khung câu chưa từng thấy:`);
console.log(`  Luật ${pct(dem(cheo, luat), cheo.length)}   Mô hình ${pct(dem(cheo, may), cheo.length)}`);
for (const s of [0.2, 0.3, 0.4, 0.5, 0.6]) console.log(`  Ghép, mức chắc ${s}: ${pct(dem(cheo, ghep(s)), cheo.length)}`);
// Mô hình tuyến tính nên trung bình trọng số của ba lần dạy cũng là một mô hình: ổn định hơn mà không nặng thêm.
const ba = [7, 71, 713].map((seed) => train([...soan, ...thatHoc], { seed })), full = { scale: 1, bias: ba[0].bias.map((_, k) => ba.reduce((s, x) => s + x.bias[k], 0) / 3), w: Float64Array.from(ba[0].w, (_, i) => ba.reduce((s, x) => s + x.w[i], 0) / 3) }, max = (full.w as Float64Array).reduce((a, b) => Math.max(a, Math.abs(b)), 0), nen = Int8Array.from(full.w, (x) => Math.round((x / max) * 127)), m: Weights = { w: nen, bias: full.bias.map((x) => Math.round(x * 1e4) / 1e4), scale: max / 127 };
const cu = [...CAU_NOI, ...CAU_KHO].map((x) => ({ text: x.cau, kind: x.dung.kind, g: predict(m, x.cau) }));
console.log(`\n42 câu cũ (luật từng được sửa theo chính các câu này): luật ${pct(dem(cu, luat), 42)}, mô hình ${pct(dem(cu, may), 42)}, ghép ${pct(dem(cu, ghep(SURE)), 42)}`);
for (const r of cu) if (ghep(SURE)(r) !== r.kind) console.log(`  sai: ${r.text} → ${TEN[ghep(SURE)(r)]} (${r.g.p.toFixed(2)})`);
if (chi) process.exit(0);

// Bước 2: chấm trên câu đã khóa từ trước khi soạn câu dạy.
const bang = (ten: string, ds: Example[]) => {
  const rows = ds.map((x) => ({ text: x.text, kind: x.kind, g: predict(m, x.text) })), n = rows.length;
  console.log(`\n${ten}:\n  Luật ${pct(dem(rows, luat), n)}\n  Mô hình ${pct(dem(rows, may), n)}\n  Ghép ${pct(dem(rows, ghep(SURE)), n)}`);
  const a = rows.map((r) => [luat(r) === r.kind, ghep(SURE)(r) === r.kind]); console.log(`  Ghép sửa đúng ${a.filter(([x, y]) => !x && y).length} câu luật sai, làm hỏng ${a.filter(([x, y]) => x && !y).length} câu luật đúng`);
  for (const k of KINDS) { const r = rows.filter((x) => x.kind === k); if (r.length) console.log(`  ${TEN[k].padEnd(8)} luật ${dem(r, luat)}/${r.length}, mô hình ${dem(r, may)}/${r.length}, ghép ${dem(r, ghep(SURE))}/${r.length}`); }
  return { rows, tom: { so: n, luat: dem(rows, luat), may: dem(rows, may), ghep: dem(rows, ghep(SURE)) } };
};
const a = bang(`${cham.length} câu chấm (giả định, cùng một người soạn với câu dạy nên điểm cao hơn thực tế)`, cham), khongDau = bang("Cùng các câu đó, gõ không dấu", cham.map((x) => ({ ...x, text: plain(x.text.toLowerCase()) }))), cacBo = khoaBo.map(({ i, ds }) => ({ bo: i, ...bang(`Bộ câu ${i}, ${ds.length} câu${i === 5 ? ", soạn sau cùng, không dùng để chỉnh" : ", đã dùng để tìm chỗ yếu"}`, ds).tom })), t = thatCham.length ? bang("Câu thật giữ riêng", thatCham) : null;
fs.writeFileSync("docs/cham/ket_qua_may_hoc.csv", toCsv([["STT", "Câu nói", "Đáp án", "Luật", "Mô hình", "Độ chắc", "Sau khi ghép", "Đúng"], ...a.rows.map((r, i) => [i + 1, r.text, TEN[r.kind], TEN[luat(r)], TEN[may(r)], r.g.p.toFixed(2), TEN[ghep(SURE)(r)], ghep(SURE)(r) === r.kind ? "đúng" : "sai"])]));
fs.writeFileSync("src/config/mo-hinh-noi.json", JSON.stringify({ ngay: new Date().toISOString().slice(0, 10), cauSoan: soan.length, cauThat: thatHoc.length, cheo: { so: cheo.length, luat: dem(cheo, luat), may: dem(cheo, may), ghep: dem(cheo, ghep(SURE)) }, cham: a.tom, khongDau: khongDau.tom, cacBo, chamThat: t?.tom ?? null, scale: m.scale, bias: m.bias, w: Buffer.from(nen.buffer).toString("base64") }));
console.log("\nĐã ghi src/config/mo-hinh-noi.json và docs/cham/ket_qua_may_hoc.csv. Dựng lại web để dùng.");
