import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/data";
import type { Role, User } from "@/data/types";
import { readSession, type SessionInfo } from "./accounts";

export const DEMO_COOKIE = "nguoi_xem", COOKIE = "phien";
export const HOME: Record<Role, string> = { farmer: "/nong-ho", manager: "/htx", household: "/cho", coordinator: "/dieu-phoi" };

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value ?? "";
/** Phiên của bản thật, kể cả khi người đó còn phải đổi mật khẩu tạm. */
export const currentSession = cache(async (): Promise<SessionInfo | null> => { const db = getDb(), t = await sessionToken(); return db.mode === "that" && t ? readSession(db, t) : null; });
/** Người đang dùng. Bản xem thử: người được chọn ở trang đăng nhập. Còn phải đổi mật khẩu tạm thì coi như chưa vào. */
export const currentUser = cache(async (): Promise<User | null> => {
  const db = getDb();
  if (db.mode === "demo") { const id = (await cookies()).get(DEMO_COOKIE)?.value; return id ? db.system((r) => r.get("users", id)) : null; }
  const s = await currentSession();
  return s && !s.mustChange ? s.user : null;
});
export async function requireAny(): Promise<User> {
  const u = await currentUser();
  if (u) return u;
  redirect((await currentSession())?.mustChange ? "/doi-mat-khau" : "/dang-nhap");
}
export async function requireUser(role: Role): Promise<User> {
  const u = await requireAny();
  if (u.role !== role) redirect(HOME[u.role]);
  return u;
}
export async function setSession(token: string) {
  const h = await headers(), secure = h.get("x-forwarded-proto")?.split(",")[0] === "https" || (process.env.DIA_CHI_WEB ?? "").startsWith("https://");
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 30 * 86400 });
}
/** Địa chỉ mạng và tên máy của người gọi, để chặn dò mật khẩu và ghi tên thiết bị. */
export async function caller() {
  const h = await headers(), ua = h.get("user-agent") ?? "";
  const os = /iPhone|iPad/.test(ua) ? "iPhone, iPad" : /Android/.test(ua) ? "Điện thoại Android" : /Windows/.test(ua) ? "Máy Windows" : /Mac OS/.test(ua) ? "Máy Mac" : "Thiết bị khác";
  return { ip: h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "khong-ro", device: os };
}
/** Các đường /api nhận POST từ trang của mình: chặn trang khác gọi hộ. */
export function sameOrigin(req: Request) { const o = req.headers.get("origin"); try { return !!o && new URL(o).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; } }
