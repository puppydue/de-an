import "server-only";
import { supabaseServer } from "@/auth/supabase";
import type { Database } from "@/data/db";
import { fail, newId } from "./core";

export const DISTRICTS = ["Hải Châu", "Thanh Khê", "Sơn Trà", "Ngũ Hành Sơn", "Liên Chiểu", "Cẩm Lệ", "Hòa Vang"];
/** Chỉ gia đình được tự đăng ký. Nông hộ, HTX, điều phối do người quản trị tạo bằng lệnh. */
export async function registerHousehold(db: Database, i: { email: string; password: string; name: string; size: number; district: string }) {
  if (db.mode !== "supabase") fail("Bản xem thử không cần đăng ký.");
  if (!i.name || i.name.length > 80) fail("Hãy ghi tên nhà mình.");
  if (i.password.length < 8) fail("Mật khẩu cần ít nhất 8 ký tự.");
  if (!Number.isInteger(i.size) || i.size < 1 || i.size > 20) fail("Số người từ 1 tới 20.");
  if (!DISTRICTS.includes(i.district)) fail("Hiện chỉ giao trong Đà Nẵng.");
  const { data, error } = await (await supabaseServer()).auth.signUp({ email: i.email, password: i.password });
  if (error) fail("Chưa đăng ký được. Hãy kiểm tra lại email và mật khẩu.");
  const done = "Đã gửi đăng ký. Nếu được yêu cầu, hãy mở email để xác nhận rồi đăng nhập.";
  if (!data.user || !data.user.identities?.length) return done; // email đã có tài khoản: không tiết lộ
  const id = newId("GD"), auth = data.user.id;
  await db.write(async (w) => {
    if ((await w.list("users", { auth_user_id: auth })).length) return;
    await w.insert("households", { id, name: i.name, size: i.size, tastes: [], avoid: [], meals_per_week: 5, district: i.district, accepts_messages: false });
    await w.insert("users", { id: `u-${id}`, name: i.name, role: "household", cooperative_id: null, farmer_id: null, household_id: id, auth_user_id: auth });
  });
  return done;
}
