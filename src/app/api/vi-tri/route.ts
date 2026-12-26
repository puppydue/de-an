import { getDb } from "@/data";
import { courierAt } from "@/services/delivery";
/** Điện thoại người giao báo vị trí khi đang cầm giỏ. Chợ chỉ nhớ điểm cuối. */
export async function POST(request: Request) {
  try { const x = (await request.json()) as { token?: unknown; lat?: unknown; lng?: unknown }; return Response.json({ ok: typeof x.token === "string" && (await courierAt(getDb(), x.token, { lat: x.lat, lng: x.lng })) }); } catch { return Response.json({ ok: false }, { status: 400 }); }
}
