/** Gọi thử một việc tự động như n8n: npm run kich-hoat-viec -- khoa-don (web phải đang chạy). */
import { need } from "./moi-truong";
const base = process.env.DIA_CHI_WEB?.trim() || "http://localhost:3000";
fetch(`${base}/api/tu-dong/${encodeURIComponent(process.argv[2] ?? "")}`, { method: "POST", headers: { Authorization: `Bearer ${need("KHOA_TU_DONG")}` } })
  .then(async (r) => { console.log(r.status, await r.text()); if (!r.ok) process.exit(1); })
  .catch((e) => { console.error("Không gọi được web:", e.message); process.exit(1); });
