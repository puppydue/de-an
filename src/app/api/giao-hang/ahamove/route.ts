import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getDb } from "@/data";
import { readAhamove } from "@/domain/giao-hang";
import { ahamoveNews } from "@/services/delivery";
import { getSecrets } from "@/services/settings";
const hash = (s: string) => createHash("sha256").update(s).digest();
/** Ahamove gọi mỗi khi chuyến đổi trạng thái. Đầu mục "apikey: <khóa trong trang Kết nối>", hoặc "Authorization: Bearer <khóa>". */
export async function POST(request: Request) {
  const db = getDb(), key = (await getSecrets(db)).aha?.hookKey ?? "", got = request.headers.get("apikey") ?? (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (key.length < 24 || !timingSafeEqual(hash(got), hash(key))) return Response.json({ error: "Sai khóa" }, { status: 401 });
  try { const n = readAhamove(await request.json()); if (!n) return Response.json({ error: "Không đọc được tin" }, { status: 400 }); const known = await ahamoveNews(db, n); revalidatePath("/", "layout"); return Response.json({ ok: true, known }); } catch (e) { if (e instanceof SyntaxError) return Response.json({ error: "Nội dung không phải JSON" }, { status: 400 }); console.error("[AHAMOVE]", e); return Response.json({ error: "Lỗi máy chủ" }, { status: 500 }); }
}
