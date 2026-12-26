/** Cho Tesseract đọc hết ảnh mẫu, chép ra từng dòng chữ kèm đáp án. tsx scripts/anh-mau/doc.ts <thư mục ảnh> <tệp ra> [--tho: đọc như bản cũ] */
import fs from "node:fs";
import path from "node:path";
import { createWorker } from "tesseract.js";
import sharp from "sharp";
import { suaAnh, type Luot } from "../../src/ai/sua-anh";
import { layDong } from "../../src/ai/dong-chu";
const [dir, out] = process.argv.slice(2), tho = process.argv.includes("--tho"), files = fs.readdirSync(dir).filter((f) => /\.(jpg|png)$/.test(f)).sort(), res: unknown[] = [];
let i = 0; const go = async () => {
  const w = await createWorker("vie", 1, { langPath: path.join("node_modules", "@tesseract.js-data", "vie", "4.0.0_best_int"), cacheMethod: "none", gzip: true });
  for (; i < files.length; ) {
    const f = files[i++], img = fs.readFileSync(path.join(dir, f)), j = path.join(dir, f.replace(/\.\w+$/, ".json")), meta = fs.existsSync(j) ? JSON.parse(fs.readFileSync(j, "utf8")) : { loai: "?", dong: [] };
    if (tho) { const nho = await sharp(img).flatten({ background: "#fff" }).resize({ width: 1100, height: 1100, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer(); res.push({ f, ...meta, chu: (await w.recognize(nho)).data.text }); continue; }
    const doc: Record<string, unknown> = {}; for (const l of (meta.loai === "nhan-thuoc" || meta.loai === "?" ? ["thuong", "dao"] : ["thuong"]) as Luot[]) doc[l] = layDong((await w.recognize(await suaAnh(img, l), {}, { blocks: true, text: false })).data);
    res.push({ f, ...meta, doc }); if (res.length % 50 === 0) console.log(res.length);
  }
  await w.terminate();
};
void Promise.all([1, 2, 3, 4].map(go)).then(() => { fs.writeFileSync(out, JSON.stringify((res as { f: string }[]).sort((a, b) => a.f.localeCompare(b.f)))); console.log("xong", res.length); });
