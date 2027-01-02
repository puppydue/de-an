/**
 * Người gác giờ: mỗi phút xem việc nào tới giờ thì làm. Bản thật tự chạy cùng web, không cần n8n.
 * Mỗi việc trong ngày chỉ chạy một lần (ghi ở bảng job_runs); hỏng thì nửa giờ sau thử lại; web tắt qua giờ đó thì mở lên làm bù.
 */
import type { Database } from "@/data/db";
import { vnDate } from "@/domain/dates";
import { saveBackup } from "./backup";
import { napKhoaAi } from "./connections";
import { newId, notify } from "./core";
import { JOBS } from "./jobs";
import { getSecrets } from "./settings";

interface Plan { job: string; from: number; to: number; weekday?: number; run: (db: Database, dir: string) => Promise<unknown> }
export const PLANS: Plan[] = [
  { job: "sao-luu", from: 2, to: 24, run: saveBackup },
  { job: "don-dep", from: 3, to: 24, run: (db) => JOBS["don-dep"](db) },
  { job: "du-bao", from: 5, to: 24, run: (db) => JOBS["du-bao"](db, null) },
  { job: "mo-dot", from: 7, to: 24, run: (db) => JOBS["mo-dot"](db) },
  { job: "tong-ket-tuan", from: 7, to: 24, weekday: 1, run: (db) => JOBS["tong-ket-tuan"](db) },
  { job: "nhac-khach", from: 8, to: 21, run: (db) => JOBS["nhac-khach"](db) },
  { job: "cham-soc", from: 9, to: 21, run: (db) => JOBS["cham-soc"](db) },
  { job: "tin-tuc", from: 5, to: 24, run: (db) => JOBS["tin-tuc"](db) },
  { job: "ke-hoach-gieo", from: 6, to: 24, weekday: 0, run: (db) => JOBS["ke-hoach-gieo"](db) },
];
const RETRY = 30 * 60000;
/** Giành quyền chạy, để hai máy chủ không cùng làm một việc. */
async function claim(db: Database, job: string, now: Date) {
  const day = vnDate(now), id = `${job}:${day}`;
  return db.write(async (w) => {
    const x = await w.get("job_runs", id);
    if (x && (x.ok || now.getTime() - Date.parse(x.created_at) < RETRY)) return null;
    const row = { ok: false, detail: "đang chạy", created_at: now.toISOString() };
    if (x) await w.update("job_runs", id, row); else await w.insert("job_runs", { id, job, ran_on: day, ...row });
    return id;
  });
}
export async function tick(db: Database, dir: string): Promise<string[]> {
  const now = await db.now(), vn = new Date(now.getTime() + 7 * 3600000), hour = vn.getUTCHours(), did: string[] = [];
  const step = async (job: string, work: () => Promise<unknown>, id: string | null) => {
    let ok = true, detail = "";
    try { detail = JSON.stringify(await work()) ?? ""; } catch (e) { ok = false; detail = (e as Error).message; console.error(`[VIỆC TỰ ĐỘNG] ${job}:`, e); }
    if (id || !ok) await db.write(async (w) => {
      if (id) await w.update("job_runs", id, { ok, detail: detail.slice(0, 500) }); else await w.insert("job_runs", { id: newId("VIEC"), job, ran_on: vnDate(now), ok, detail: detail.slice(0, 500), created_at: now.toISOString() });
      if (!ok) await notify(w, now, { for_role: "coordinator", kind: "job_failed", ref: `${job}:${vnDate(now)}`, title: `Việc tự động "${job}" bị lỗi`, body: detail.slice(0, 160), link: "/dieu-phoi/quan-ly/may-chu" });
    }).catch((e) => console.error("[VIỆC TỰ ĐỘNG] không ghi được kết quả:", e));
    did.push(job);
  };
  await napKhoaAi(db).catch(() => undefined);
  // Đọc tiền vào trước khi khóa, để đơn vừa chuyển tiền không bị hủy oan.
  if ((await getSecrets(db)).sepay) await step("doc-tien", () => JOBS["doc-tien"](db), null);
  // Khóa đơn phải đúng giờ nên phút nào cũng xem.
  if ((await db.system((r) => r.list("sale_rounds", { status: "open" }))).some((r) => r.lock_at <= now.toISOString())) await step("khoa-don", () => JOBS["khoa-don"](db), null);
  const done = new Map((await db.system((r) => r.list("job_runs", { ran_on: vnDate(now) }))).map((x) => [x.id, x]));
  for (const p of PLANS) {
    if (p.job === "sao-luu" && process.env.VERCEL) continue; // Vercel không có ổ đĩa để giữ tệp sao lưu
    if (hour < p.from || hour >= p.to || (p.weekday !== undefined && vn.getUTCDay() !== p.weekday) || done.get(`${p.job}:${vnDate(now)}`)?.ok) continue;
    const id = await claim(db, p.job, now);
    if (id) await step(p.job, () => p.run(db, dir), id);
  }
  const auto = await JOBS["lam-thay"](db).catch((e) => { console.error("[VIỆC TỰ ĐỘNG] lam-thay:", e); return { did: [] }; });
  if (auto.did.length) did.push("lam-thay");
  await step("giao-hang", () => JOBS["giao-hang"](db), null);
  await step("khieu-nai", () => JOBS["khieu-nai"](db), null);
  await step("chuyen-tien", () => JOBS["chuyen-tien"](db), null);
  await step("gui-thong-bao", () => JOBS["gui-thong-bao"](db), null);
  await step("gui-email", () => JOBS["gui-email"](db), null);
  return did;
}
/** Bật đồng hồ. Lần sau chỉ chạy khi lần trước đã xong. */
export function startScheduler(db: Database, dir: string) {
  let busy = false;
  const go = async () => { if (busy) return; busy = true; try { await tick(db, dir); } catch (e) { console.error("[VIỆC TỰ ĐỘNG]", e); } finally { busy = false; } };
  setTimeout(go, 5000).unref();
  setInterval(go, 60000).unref();
}
