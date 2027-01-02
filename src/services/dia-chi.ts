/** Địa chỉ web đang dùng. Chạy trên máy mình thì có thể mượn tạm một địa chỉ công khai bằng lệnh npm run mo-ra-mang. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { dataDir } from "@/data/open";
const TEP = "dia-chi-mang.json", CON_SONG = 90_000;
let nho = { at: 0, url: "" };
/** Địa chỉ tạm, chỉ tính khi lệnh mở ra mạng còn đang chạy (nó ghi lại giờ mỗi 30 giây). */
export function diaChiTam(): string {
  if (Date.now() - nho.at < 5000) return nho.url; let url = "";
  try { const x = JSON.parse(readFileSync(path.join(/* turbopackIgnore: true */ dataDir(), TEP), "utf8")) as { url?: string; at?: number }; if (x.url && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(x.url) && Date.now() - (x.at ?? 0) < CON_SONG) url = x.url; } catch { /* chưa mở ra mạng */ }
  nho = { at: Date.now(), url }; return url;
}
export const laMayMinh = (u: string) => !u || /^https?:\/\/(localhost|127\.)/.test(u);
/** Địa chỉ khai trong .env.local thắng; chưa khai hoặc khai localhost thì dùng địa chỉ tạm nếu có. */
export function siteUrl(): string { const e = (process.env.DIA_CHI_WEB ?? "").replace(/\/+$/, ""); return laMayMinh(e) ? diaChiTam() || e || "http://localhost:3000" : e; }
