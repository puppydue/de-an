import { getDb } from "@/data";
import { gateForCourier } from "@/services/delivery";
/** Ảnh cổng nhà cho đúng người đang cầm giỏ của nhà đó. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params, p = await gateForCourier(getDb(), token, id);
  return p ? new Response(new Uint8Array(Buffer.from(p.data, "base64")), { headers: { "Content-Type": p.mime, "Cache-Control": "private, no-store" } }) : new Response("Không thấy ảnh", { status: 404 });
}
