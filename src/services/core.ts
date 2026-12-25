import { randomBytes } from "node:crypto";
import type { Reader, Writer } from "@/data/db";
import type { AuditLog, Notice, Role, User } from "@/data/types";

/** Lỗi có lời giải thích cho người dùng. Các lỗi khác chỉ hiện câu chung chung. */
export class AppError extends Error {}
export const fail = (message: string): never => { throw new AppError(message); };

export type Actor = Pick<User, "id" | "name"> & Partial<Pick<User, "role" | "household_id">>;
export const SYSTEM: Actor = { id: "he-thong", name: "Hệ thống" };

const CHARS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
export const newId = (prefix: string) => `${prefix}-${[...randomBytes(8)].map((b) => CHARS[b % CHARS.length]).join("")}`;
export const newToken = () => randomBytes(18).toString("base64url");

export function requireRole(user: User, ...roles: Role[]) {
  if (!roles.includes(user.role)) fail("Bạn không có quyền làm việc này.");
}
/** HTX và nông hộ chỉ được đụng vào dữ liệu của mình; điều phối được xem tất cả. */
export function requireOwn(user: User, row: { cooperative_id: string; farmer_id?: string }) {
  if (user.role === "manager" && row.cooperative_id === user.cooperative_id) return;
  if (user.role === "farmer" && row.farmer_id !== undefined && row.farmer_id === user.farmer_id) return;
  fail("Bạn không có quyền với dữ liệu này.");
}

/** Nhật ký không xóa được, nên không ghi tên khách vào đó: khách đòi xóa dữ liệu thì chỉ còn mã. */
const actorName = (a: Actor) => (a.role === "household" ? `Khách ${a.household_id}` : a.name);
/** Luật 6: ghi lại ai, lúc nào, vì sao, số kg trước và sau. */
let auditSeq = 0;
export async function audit(w: Writer, now: Date, actor: Actor, e: Pick<AuditLog, "entity" | "entity_id" | "action" | "reason"> & Partial<Pick<AuditLog, "cooperative_id" | "kg_before" | "kg_after">>) {
  await w.insert("audit_logs", { id: `NKH-${now.getTime().toString(36)}-${String(++auditSeq % 1e6).padStart(6, "0")}-${newId("X").slice(2, 6)}`, at: now.toISOString(), actor_id: actor.id, actor_name: actorName(actor), cooperative_id: e.cooperative_id ?? null, entity: e.entity, entity_id: e.entity_id, action: e.action, reason: e.reason, kg_before: e.kg_before ?? null, kg_after: e.kg_after ?? null });
}
/** Tạo thông báo trong ứng dụng, không gửi trùng cùng một việc. */
export async function notify(w: Writer, now: Date, n: Pick<Notice, "kind" | "ref" | "title" | "body"> & { household_id?: string; cooperative_id?: string; farmer_id?: string; for_role?: "coordinator"; link?: string; status?: Notice["status"]; marketing?: boolean; why?: string }): Promise<boolean> {
  const to = { household_id: n.household_id ?? null, cooperative_id: n.cooperative_id ?? null, farmer_id: n.farmer_id ?? null, for_role: n.for_role ?? null };
  if ((await w.list("notices", { kind: n.kind, ref: n.ref, ...to })).length) return false;
  await w.insert("notices", { id: newId("TB"), ...to, kind: n.kind, ref: n.ref, title: n.title, body: n.body, status: n.status ?? "sent", link: n.link ?? null, read_at: null, pushed_at: null, marketing: n.marketing ?? false, why: n.why ?? null, clicked_at: null, mailed_at: null, created_at: now.toISOString() });
  return true;
}
export async function must<T>(p: Promise<T | null>, what: string): Promise<T> { return (await p) ?? fail(`Không tìm thấy ${what}.`); }
export async function nameMaps(r: Reader) {
  const [coops, crops] = [await r.list("cooperatives"), await r.list("crops")];
  const c = new Map(coops.map((x) => [x.id, x.name])), k = new Map(crops.map((x) => [x.id, x.name]));
  return { cooperative: (id: string) => c.get(id) ?? id, crop: (id: string) => k.get(id) ?? id };
}
