import { getDb } from "@/data";
/** Cho nơi đặt web hỏi thăm: web và cơ sở dữ liệu còn sống không. */
export async function GET() {
  try { await getDb().system((r) => r.list("crops")); return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { console.error("[SỨC KHỎE]", e); return Response.json({ ok: false }, { status: 503 }); }
}
