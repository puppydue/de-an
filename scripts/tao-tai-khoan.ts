/**
 * Tạo tài khoản đăng nhập cho một người đã có trong bảng users.
 *   npm run tao-tai-khoan                          xem ai chưa có tài khoản
 *   npm run tao-tai-khoan -- u-HTX-TL email@...    tạo và in mật khẩu tạm (chỉ hiện một lần)
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { need } from "./moi-truong";
import { PostgresDatabase } from "@/data/postgres";

async function main() {
  const [id, email] = process.argv.slice(2), db = new PostgresDatabase(need("DATABASE_URL"));
  try {
    const users = await db.system((r) => r.list("users"));
    if (!id || !email) { for (const u of users.filter((x) => !x.auth_user_id)) console.log(`${u.id}\t${u.role}\t${u.name}`); console.log("Cách dùng: npm run tao-tai-khoan -- <mã người> <email>"); return; }
    const user = users.find((u) => u.id === id);
    if (!user) throw new Error(`Không có người mang mã ${id}`);
    if (user.auth_user_id) throw new Error(`${user.name} đã có tài khoản`);
    const admin = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } }).auth.admin;
    const password = randomBytes(12).toString("base64url"), { data, error } = await admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    try { await db.write((w) => w.update("users", id, { auth_user_id: data.user.id })); }
    catch (e) { await admin.deleteUser(data.user.id); throw e; }
    console.log(`Đã tạo tài khoản cho ${user.name} (${user.role}).\nEmail: ${email}\nMật khẩu tạm: ${password}`);
  } finally { await db.end(); }
}
main().catch((e) => { console.error("Không tạo được:", e instanceof Error ? e.message : e); process.exit(1); });
