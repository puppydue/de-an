import { revalidatePath } from "next/cache";
import { getDb } from "@/data";
import type { LogKind } from "@/data/types";
import { AppError } from "@/services/core";
import { addLog } from "@/services/farm";
import { currentUser, sameOrigin } from "@/services/session";
/** Nhận các việc nông hộ ghi lúc mất mạng. Mã riêng (client_key) giúp gửi lại không trùng. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Không được phép" }, { status: 403 });
  const u = await currentUser();
  if (!u) return Response.json({ error: "Cần đăng nhập lại" }, { status: 401 });
  try {
    const b = (await request.json()) as Record<string, unknown>, s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : ""), n = (k: string) => (s(k) === "" ? null : Number(s(k).replace(",", ".")));
    const id = await addLog(getDb(), u, { batchId: s("batch"), kind: s("kind") as LogKind, on: s("on") || undefined, pesticide: s("pesticide"), quarantineDays: n("quarantine"), kg: n("kg"), note: s("note"), photo: s("photo") || null, source: s("source") === "voice" ? "voice" : "tap", clientKey: s("client_key") });
    revalidatePath("/", "layout");
    return Response.json({ ok: true, id });
  } catch (e) {
    if (e instanceof AppError || e instanceof SyntaxError) return Response.json({ error: e instanceof AppError ? e.message : "Nội dung hỏng" }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}
