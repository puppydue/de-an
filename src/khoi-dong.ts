import "server-only";
import { dataDir, getDb } from "@/data";
import { needsSetup } from "@/services/accounts";
import { napKhoaAi } from "@/services/connections";
import { startScheduler } from "@/services/scheduler";
import { getSecrets } from "@/services/settings";
export async function start() {
  const db = getDb();
  try {
    await napKhoaAi(db);
    if (await needsSetup(db)) console.log(`\n  ┌──────────────────────────────────────────┐\n  │  LẦN ĐẦU CHẠY. Mã thiết lập: ${(await getSecrets(db)).setupCode}      │\n  │  Mở web, gõ mã này để tạo điều phối viên. │\n  └──────────────────────────────────────────┘\n`);
  } catch (e) { console.error("[KHỞI ĐỘNG] Chưa mở được cơ sở dữ liệu:", (e as Error).message); }
  // Vercel tắt máy sau mỗi lần trả lời nên phải gọi /api/tu-dong/tat-ca từ bên ngoài.
  if (process.env.TU_CHAY !== "tat" && !process.env.VERCEL) startScheduler(db, dataDir());
  // Tắt web thì đóng cơ sở dữ liệu cho gọn. Ctrl+C có thể báo hai lần nên chỉ làm một lần.
  let closing = false;
  for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => { if (closing) return; closing = true; void (db as { end?: () => Promise<void> }).end?.().finally(() => process.exit(0)); });
}
