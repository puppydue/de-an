/**
 * Nạp lại một bản sao lưu: npm run khoi-phuc -- .data/sao-luu/ten-tep.json.gz
 * Dữ liệu trong máy đang có được cất sang thư mục khác, không xóa. PostgreSQL ở ngoài thì phải trống sẵn. Tắt web trước.
 */
import "./moi-truong";
import fs from "node:fs";
import path from "node:path";
import { dataDir, openReal } from "@/data/open";
import { readBackup } from "@/services/backup";
(async () => {
  const file = process.argv[2];
  if (!file || !fs.existsSync(file)) throw new Error("Hãy ghi đường dẫn tệp sao lưu, ví dụ: npm run khoi-phuc -- .data/sao-luu/cho-luong-20260101-0200.json.gz");
  const state = readBackup(file), dir = path.join(dataDir(), "csdl");
  if (!process.env.DATABASE_URL?.trim() && fs.existsSync(dir)) {
    const old = openReal(); await old.system(async () => undefined); await old.end(); // mở thử để chắc web đã tắt
    const moved = `${dir}-cu-${Date.now()}`; fs.renameSync(dir, moved); console.log(`Dữ liệu đang có được cất ở ${moved}`);
  }
  const db = openReal();
  try { await db.restore(state); } finally { await db.end(); }
  console.log(`Đã nạp lại: ${state.users.length} người dùng, ${state.preorders.length} đơn, ${state.crop_batches.length} lứa rau. Mọi người cần đăng nhập lại.`);
})().catch((e) => { console.error((e as Error).message); process.exitCode = 1; });
