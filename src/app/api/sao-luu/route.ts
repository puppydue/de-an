import { getDb } from "@/data";
import { throttle, verifyOwn } from "@/services/accounts";
import { dump } from "@/services/backup";
import { AppError } from "@/services/core";
import { currentUser, sameOrigin } from "@/services/session";
/** Điều phối tải bản sao lưu, phải gõ lại mật khẩu. */
export async function POST(request: Request) {
  const u = await currentUser(), db = getDb();
  if (!sameOrigin(request) || u?.role !== "coordinator" || db.mode !== "that") return new Response("Không có quyền", { status: 403 });
  try { throttle(`sao-luu:${u.id}`, 5, 15); await verifyOwn(db, u, String((await request.formData()).get("password") ?? "")); }
  catch (e) { return new Response(e instanceof AppError ? e.message : "Không đọc được biểu mẫu", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
  return new Response(new Uint8Array(await dump(db)), { headers: { "Content-Type": "application/gzip", "Content-Disposition": `attachment; filename="cho-luong-${new Date().toISOString().slice(0, 10)}.json.gz"`, "Cache-Control": "no-store" } });
}
