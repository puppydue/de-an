import { getDb } from "@/data";
import { AppError } from "@/services/core";
import { optOut } from "@/services/email";
/** Nút "Hủy đăng ký" có sẵn trong Gmail gọi vào đây (chuẩn List-Unsubscribe một chạm). */
export async function POST(_: Request, { params }: { params: Promise<{ ve: string }> }) {
  try { await optOut(getDb(), (await params).ve, "email"); return Response.json({ ok: true }); }
  catch (e) { if (e instanceof AppError) return Response.json({ error: e.message }, { status: 400 }); console.error(e); return Response.json({ error: "Lỗi" }, { status: 500 }); }
}
