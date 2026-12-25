import { getDb } from "@/data";
import { openNotice } from "@/services/email";
import { currentUser } from "@/services/session";
/** Bấm vào tin trong ứng dụng: ghi lại là đã mở, rồi đưa tới trang cần xem. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  return new Response(null, { status: 303, headers: { Location: u ? await openNotice(getDb(), (await params).id, u) : "/dang-nhap", "Cache-Control": "no-store" } });
}
