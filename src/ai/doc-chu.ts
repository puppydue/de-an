import "server-only";
/** Đọc chữ trong ảnh ngay trên máy chủ, không gửi ảnh ra ngoài, không cần khóa AI. Chữ in rõ thì đọc được; chữ viết tay thì không. */
import path from "node:path";
import type { Worker } from "tesseract.js";

let worker: Promise<Worker> | null = null, idle: ReturnType<typeof setTimeout> | undefined, queue: Promise<unknown> = Promise.resolve();
const MAX_MS = 25_000;
async function open(): Promise<Worker> {
  const { createWorker } = await import("tesseract.js"), langPath = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "@tesseract.js-data", "vie", "4.0.0_best_int");
  return createWorker("vie", 1, { langPath, cacheMethod: "none", gzip: true, errorHandler: () => undefined });
}
async function close() { const w = worker; worker = null; if (w) await w.then((x) => x.terminate()).catch(() => undefined); }
/** Mỗi lần một ảnh, để không ngốn hết máy. Để yên 3 phút thì tắt cho nhẹ. */
export function readText(image: Buffer): Promise<string> {
  const run = async () => {
    clearTimeout(idle);
    worker ??= open();
    let stop: ReturnType<typeof setTimeout> | undefined;
    try {
      const w = await worker, late = new Promise<never>((_, no) => { stop = setTimeout(() => no(new Error("Đọc chữ quá lâu")), MAX_MS); });
      return (await Promise.race([w.recognize(image), late])).data.text;
    } catch (e) { await close(); throw e; }
    finally { clearTimeout(stop); idle = setTimeout(close, 180_000); idle.unref(); }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => undefined);
  return p;
}
