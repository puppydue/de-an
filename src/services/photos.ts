/** Ảnh người dùng tải lên: lưu trong cơ sở dữ liệu, xem qua /api/anh. */
import type { Database, Writer } from "@/data/db";
import type { Photo, User } from "@/data/types";
import { fail, newId } from "./core";

const SIGN: Record<string, (b: Buffer) => boolean> = { "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8, "image/png": (b) => b.subarray(1, 4).toString("latin1") === "PNG", "image/webp": (b) => b.subarray(8, 12).toString("latin1") === "WEBP" };
/** Mỗi thứ chỉ giữ một ảnh, ảnh mới thay ảnh cũ. */
const ONE = new Set<Photo["kind"]>(["crop", "dish", "coop", "gate", "logo", "cert"]);
/** Ai cũng xem được: ảnh rau, món, vườn, logo và giấy chứng nhận HTX tự đưa lên, ảnh khách kèm đánh giá. */
export const PUBLIC = new Set<Photo["kind"]>(["crop", "dish", "coop", "review", "logo", "cert"]);
export function openDataUrl(dataUrl: string) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) ?? fail("Ảnh không đúng định dạng.");
  if (m[2].length > 800_000) fail("Ảnh quá lớn.");
  if (!SIGN[m[1]](Buffer.from(m[2].slice(0, 64), "base64"))) fail("Tệp này không phải ảnh.");
  return { mime: m[1], data: m[2] };
}
export async function savePhoto(w: Writer, now: Date, user: Pick<User, "id">, kind: Photo["kind"], ref: string, dataUrl: string): Promise<string> {
  const { mime, data } = openDataUrl(dataUrl);
  if (ONE.has(kind)) for (const old of await w.list("photos", { kind, ref })) await w.remove("photos", old.id);
  const id = newId("ANH");
  await w.insert("photos", { id, kind, ref, mime, data, created_by: user.id, created_at: now.toISOString() });
  return id;
}
/** Ảnh nhật ký, góp ý, hồ sơ HTX, cổng nhà: chỉ người được xem dòng đó mới thấy. */
export async function openPhoto(db: Database, user: User | null, id: string): Promise<Photo | null> {
  const p = await db.system((r) => r.get("photos", id));
  if (!p || PUBLIC.has(p.kind)) return p;
  if (!user) return null;
  const own = await db.read(user, (r) => r.get(({ log: "farm_logs", complaint: "complaints", apply: "coop_applications", gate: "households", proof: "shipments" } as const)[p.kind as "log"], p.ref));
  if (!own) return null;
  // Ảnh cổng nhà: chủ nhà luôn xem được; người của chợ chỉ xem được trong lúc đang giao đơn của nhà đó.
  if (p.kind === "gate" && user.role !== "household" && !(await db.read(user, (r) => r.list("preorders", { household_id: p.ref, status: "delivering" }))).length) return null;
  return p;
}
export const itemPhoto = (db: Database, ref: string) => db.system(async (r) => (await r.list("photos", { kind: ["crop", "dish"], ref })).at(-1) ?? null);
