import { stopMail } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { optOutTicket } from "@/services/email";
import { ActionForm, Submit } from "@/ui/form";
import { Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Ngừng nhận tin", robots: { index: false }, referrer: "no-referrer" as const };
export default async function Page({ params }: { params: Promise<{ ve: string }> }) {
  const { ve } = await params, h = await optOutTicket(getDb(), ve);
  return (
    <Site><div className="mx-auto max-w-xl px-4 py-12">{h ? <><Title note="Bấm là ngừng ngay. Tin về đơn hàng của bạn vẫn được gửi.">Ngừng nhận tin mời mua</Title>
      {!h.email_marketing && !h.accepts_messages ? <p className="the">Bạn đã ngừng mọi tin mời mua. Không cần làm gì thêm.</p> : <ActionForm action={stopMail} hidden={{ ticket: ve }} className="grid gap-3"><Submit name="what" value="all">Ngừng mọi tin mời mua</Submit>{h.email_marketing && <Submit name="what" value="email" className="nut nut-vien w-full">Chỉ ngừng email, vẫn nhận trong ứng dụng</Submit>}</ActionForm>}</> : <Title note="Hãy mở lại từ email mới nhất, hoặc tắt trong mục Tài khoản.">Đường dẫn không đúng</Title>}</div></Site>
  );
}
