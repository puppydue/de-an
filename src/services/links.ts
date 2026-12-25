/** Đường dẫn trong email: có chữ ký nên không ai sửa hay đoán ra được đường dẫn của nhà khác. */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Database } from "@/data/db";
import { getSecrets, saveSecrets } from "./settings";

/** v = xác nhận email, n = ngừng nhận tin, m = mở tin (đếm lượt bấm). */
type Kind = "v" | "n" | "m";
async function linkKey(db: Database) {
  const s = await getSecrets(db);
  return s.linkKey ?? (await saveSecrets(db, (now) => (now.linkKey ? {} : { linkKey: randomBytes(32).toString("hex") }))).linkKey!;
}
const mac = (key: string, body: string) => createHmac("sha256", key).update(body).digest().subarray(0, 18);
export async function signer(db: Database) {
  const key = await linkKey(db);
  return (kind: Kind, id: string, extra = "") => { const body = Buffer.from(JSON.stringify([kind, id, extra])).toString("base64url"); return `${body}.${mac(key, body).toString("base64url")}`; };
}
export async function readTicket(db: Database, kind: Kind, ticket: string): Promise<{ id: string; extra: string } | null> {
  const [body, sig] = ticket.split(".");
  if (!body || !sig || ticket.length > 600) return null;
  // So cả chuỗi chữ, không giải mã trước, để mỗi vé chỉ có đúng một cách viết.
  const want = Buffer.from(mac(await linkKey(db), body).toString("base64url")), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try { const [k, id, extra] = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as string[]; return k === kind ? { id, extra } : null; } catch { return null; }
}
