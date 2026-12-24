/**
 * Nạp dữ liệu vào Supabase (chạy sau khi đã tạo bảng).
 *   npm run nap-du-lieu-mau                    toàn bộ dữ liệu mẫu (giả định)
 *   npm run nap-du-lieu-mau -- --chi-danh-muc  chỉ loại rau, kho món và một tài khoản điều phối; dùng khi chạy thật
 * Chỉ nạp vào cơ sở dữ liệu còn trống, không bao giờ ghi đè.
 */
import { need } from "./moi-truong";
import { PostgresDatabase } from "@/data/postgres";
import { buildSeed } from "@/data/seed";
import { TABLE_NAMES } from "@/data/types";

async function main() {
  const db = new PostgresDatabase(need("DATABASE_URL")), only = process.argv.includes("--chi-danh-muc"), seed = buildSeed(new Date());
  if (only) { const keep = new Set(["crops", "dishes", "dish_ingredients", "users"]); for (const t of TABLE_NAMES) if (!keep.has(t)) seed[t].length = 0; seed.users = seed.users.filter((u) => u.role === "coordinator"); }
  try {
    await db.write(async (w) => {
      if ((await w.list("users")).length || (await w.list("crops")).length) throw new Error("Cơ sở dữ liệu đã có dữ liệu. Dừng lại, không ghi gì.");
      for (const t of TABLE_NAMES) if (seed[t].length) await w.insert(t, seed[t]);
    });
    console.log(`Đã nạp ${TABLE_NAMES.reduce((s, t) => s + seed[t].length, 0)} dòng${only ? " danh mục" : " dữ liệu mẫu (giả định)"}. Bước tiếp: npm run tao-tai-khoan -- u-dieu-phoi email@cua-ban`);
  } finally { await db.end(); }
}
main().catch((e) => { console.error("Không nạp được:", e instanceof Error ? e.message : e); process.exit(1); });
