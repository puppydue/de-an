import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseServer } from "@/auth/supabase";
import { getDb } from "@/data";
import type { Role, User } from "@/data/types";

export const DEMO_COOKIE = "nguoi_xem";
export const HOME: Record<Role, string> = { farmer: "/nong-ho", manager: "/htx", household: "/cho", coordinator: "/dieu-phoi" };

/** Người đang dùng. Bản demo: người được chọn ở trang đầu. Bản thật: tài khoản Supabase đã đăng nhập. */
export const currentUser = cache(async (): Promise<User | null> => {
  const db = getDb();
  if (db.mode === "demo") {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    return id ? db.system((r) => r.get("users", id)) : null;
  }
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user ? (await db.system((r) => r.list("users", { auth_user_id: data.user!.id })))[0] ?? null : null;
});
export async function requireUser(role: Role): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(getDb().mode === "demo" ? "/" : "/dang-nhap");
  if (u.role !== role) redirect(HOME[u.role]);
  return u;
}
