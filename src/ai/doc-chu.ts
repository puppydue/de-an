import "server-only";
/** Đọc chữ trong ảnh ngay trên máy chủ, không gửi ảnh ra ngoài, không cần khóa AI. Chữ in rõ thì đọc được; chữ viết tay thì không. */
import path from "node:path";
import type { Worker } from "tesseract.js";
import { docTo, soCachLy, type DongChu } from "@/domain/doc-may";
import { moHinhAnh } from "./may-doc";
import { layDong } from "./dong-chu";
import { suaAnh, type Luot } from "./sua-anh";

let worker: Promise<Worker> | null = null, idle: ReturnType<typeof setTimeout> | undefined, queue: Promise<unknown> = Promise.resolve();
const MAX_MS = 28_000;
async function open(): Promise<Worker> {
  const { createWorker } = await import("tesseract.js"), langPath = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "@tesseract.js-data", "vie", "4.0.0_best_int");
  return createWorker("vie", 1, { langPath, cacheMethod: "none", gzip: true, errorHandler: () => undefined });
}
async function close() { const w = worker; worker = null; if (w) await w.then((x) => x.terminate()).catch(() => undefined); }
/** Đọc được nhiều chữ và chắc thì điểm cao. */
const diem = (l: DongChu[]) => l.reduce((s, d) => s + (d.p > 50 ? (d.p / 100) * Math.min(40, d.t.length) : 0), 0);
/** Mỗi lần một ảnh, để không ngốn hết máy. Để yên 3 phút thì tắt cho nhẹ. Ảnh chụp ngang, chụp ngược thì tự xoay; nhãn thuốc chữ sáng nền tối thì đọc thêm một lượt. */
export function docAnh(image: Buffer, nhan: boolean): Promise<DongChu[]> {
  const run = async () => {
    clearTimeout(idle); worker ??= open();
    let stop: ReturnType<typeof setTimeout> | undefined; const tu = Date.now(), con = () => MAX_MS - (Date.now() - tu);
    try {
      const w = await worker, late = new Promise<never>((_, no) => { stop = setTimeout(() => no(new Error("Đọc chữ quá lâu")), MAX_MS); });
      const doc = async (l: Luot) => layDong((await Promise.race([suaAnh(image, l).then((b) => w.recognize(b, {}, { blocks: true, text: false })), late])).data);
      let tot = await doc("thuong");
      if (diem(tot) < 90) for (const l of ["xoay90", "xoay270", "xoay180"] as const) { if (con() < 9000) break; const x = await doc(l); if (diem(x) > diem(tot) * 1.3) tot = x; if (diem(tot) > 200) break; }
      if (nhan) for (const l of ["dao", "xanh"] as const) { if (con() < 8000 || (tot.some((d) => soCachLy(d.t)) && docTo(moHinhAnh(), tot).o.thuoc)) break; const co = new Set(tot.map((d) => d.t.toLowerCase())); tot = [...tot, ...(await doc(l)).filter((d) => !co.has(d.t.toLowerCase()))]; }
      return tot;
    } catch (e) { await close(); throw e; }
    finally { clearTimeout(stop); idle = setTimeout(close, 180_000); idle.unref(); }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => undefined);
  return p;
}
