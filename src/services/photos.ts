/** Ảnh người dùng tải lên: lưu trong cơ sở dữ liệu, xem qua /api/anh. */
import type { Database, Writer } from "@/data/db";
import type { Photo, User } from "@/data/types";
import { fail, newId } from "./core";

const SIGN: Record<string, (b: Buffer) => boolean> = { "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8, "image/png": (b) => b.subarray(1, 4).toString("latin1") === "PNG", "image/webp": (b) => b.subarray(8, 12).toString("latin1") === "WEBP" };
export async function savePhoto(w: Writer, now: Date, user: Pick<User, "id">, kind: Photo["kind"], ref: string, dataUrl: string): Promise<string> {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) ?? fail("Ảnh không đúng định dạng.");
  if (m[2].length > 800_000) fail("Ảnh quá lớn.");
  if (!SIGN[m[1]](Buffer.from(m[2].slice(0, 64), "base64"))) fail("Tệp này không phải ảnh.");
  if (kind === "crop" || kind === "dish") for (const old of await w.list("photos", { kind, ref })) await w.remove("photos", old.id);
  const id = newId("ANH");
  await w.insert("photos", { id, kind, ref, mime: m[1], data: m[2], created_by: user.id, created_at: now.toISOString() });
  return id;
}
/** Ảnh rau, món thì ai cũng xem được. Ảnh nhật ký, góp ý chỉ người được xem dòng đó mới thấy. */
export async function openPhoto(db: Database, user: User | null, id: string): Promise<Photo | null> {
  const p = await db.system((r) => r.get("photos", id));
  if (!p || p.kind === "crop" || p.kind === "dish") return p;
  if (!user) return null;
  const own = await db.read(user, (r) => r.get(p.kind === "log" ? "farm_logs" : "complaints", p.ref));
  return own ? p : null;
}
export const itemPhoto = (db: Database, ref: string) => db.system(async (r) => (await r.list("photos", { kind: ["crop", "dish"], ref })).at(-1) ?? null);
