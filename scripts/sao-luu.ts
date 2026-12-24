/** Sao lưu ngay: npm run sao-luu (tắt web trước nếu dùng dữ liệu trong máy). */
import "./moi-truong";
import path from "node:path";
import { dataDir, openReal } from "@/data/open";
import { saveBackup } from "@/services/backup";
const db = openReal();
saveBackup(db, dataDir()).then((f) => console.log(`Đã lưu ${path.join(dataDir(), "sao-luu", f)}`)).catch((e) => { console.error((e as Error).message); process.exitCode = 1; }).finally(() => db.end());
