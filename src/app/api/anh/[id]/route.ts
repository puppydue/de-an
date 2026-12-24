import { getDb } from "@/data";
import { openPhoto } from "@/services/photos";
import { currentUser } from "@/services/session";
/** Xem ảnh đã tải lên. Ảnh rau, món công khai; ảnh nhật ký, góp ý chỉ người liên quan. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Mã loại rau thay cho mã ảnh: trả ảnh hiện dùng của loại đó.
  if (/^[a-z0-9-]{1,60}$/.test(id)) { const c = await getDb().system((r) => r.get("crops", id)); return c?.photo_id ? new Response(null, { status: 302, headers: { Location: `/api/anh/${c.photo_id}` } }) : new Response(null, { status: 404 }); }
  const p = /^ANH-[A-Z0-9]{4,20}$/.test(id) ? await openPhoto(getDb(), await currentUser(), id) : null;
  if (!p) return new Response("Không thấy ảnh", { status: 404 });
  const open = p.kind === "crop" || p.kind === "dish";
  return new Response(new Uint8Array(Buffer.from(p.data, "base64")), { headers: { "Content-Type": p.mime, "Cache-Control": open ? "public, max-age=31536000, immutable" : "private, max-age=3600", "Content-Security-Policy": "default-src 'none'" } });
}
