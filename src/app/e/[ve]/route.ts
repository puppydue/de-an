import { getDb } from "@/data";
import { openByTicket } from "@/services/email";
/** Nút trong email dẫn về đây. Vé có chữ ký, chỉ dẫn tới trang trong chợ, không tự đăng nhập hộ ai. */
export async function GET(request: Request, { params }: { params: Promise<{ ve: string }> }) {
  return new Response(null, { status: 303, headers: { Location: await openByTicket(getDb(), (await params).ve, new URL(request.url).searchParams.get("den") ?? undefined), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
