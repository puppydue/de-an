import Link from "next/link";
import { confirmEmail } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { verifyTicket } from "@/services/email";
import { ActionForm, Submit } from "@/ui/form";
import { Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Xác nhận email", robots: { index: false }, referrer: "no-referrer" as const };
export default async function Page({ params }: { params: Promise<{ ve: string }> }) {
  const { ve } = await params, v = await verifyTicket(getDb(), ve);
  return (
    <Site><div className="mx-auto max-w-xl px-4 py-12">{!v ? <><Title note="Có thể đã quá ba ngày, hoặc bạn đã đổi sang email khác.">Đường dẫn hết hạn</Title><Link className="nut" href="/tai-khoan">Vào Tài khoản lưu lại email</Link></>
      : v.home.email_verified_at ? <><Title note={`Chợ đang gửi tin vào ${v.email}.`}>Email đã xác nhận</Title><Link className="nut" href="/cho">Vào chợ</Link></>
      : <><Title note={`Chợ sẽ gửi tin về đơn rau vào ${v.email}.`}>Đúng email của bạn?</Title><ActionForm action={confirmEmail} hidden={{ ticket: ve }}><Submit>Đúng, xác nhận</Submit></ActionForm></>}</div></Site>
  );
}
