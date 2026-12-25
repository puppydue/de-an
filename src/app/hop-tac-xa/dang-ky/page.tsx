import Link from "next/link";
import { sendApplication } from "@/app/hanh-dong";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "HTX đăng ký tham gia" };
export default function Page() {
  return (
    <Site><div className="mx-auto max-w-xl px-4 py-10"><Title note="Mọi HTX, tổ hợp tác trồng rau ở Đà Nẵng đều gửi được. Chợ gọi lại hỏi thêm rồi mới mở tài khoản.">Tham gia Chợ Luống</Title>
      <ActionForm action={sendApplication} reset className="the grid gap-4">
        <Field label="Tên HTX hoặc tổ hợp tác"><input className="o" name="name" required maxLength={80} /></Field><Field label="Vùng trồng" note="Thôn, xã hoặc phường"><input className="o" name="area" required maxLength={200} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Số hộ đang trồng"><input className="o" name="farmers" type="number" inputMode="numeric" min={1} required /></Field><Field label="Chứng nhận (nếu có)" note="Ví dụ: VietGAP"><input className="o" name="certificate" maxLength={120} /></Field></div>
        <Field label="Rau đang trồng" note="Ví dụ: cải ngọt, rau muống, mồng tơi"><input className="o" name="crops" required maxLength={300} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Người liên hệ"><input className="o" name="contact" required maxLength={80} autoComplete="name" /></Field><Field label="Số điện thoại"><input className="o" name="phone" type="tel" inputMode="tel" required autoComplete="tel" /></Field></div>
        <Field label="Muốn nói thêm"><textarea className="o" name="note" rows={3} maxLength={500} /></Field>
        <label className="chon items-start"><input className="mt-1" type="checkbox" name="consent" required /><span className="font-normal">Đồng ý cho chợ lưu thông tin này để gọi lại, theo <Link className="underline" href="/quyen-rieng-tu">Quyền riêng tư</Link>.</span></label><Submit>Gửi đăng ký</Submit></ActionForm></div></Site>
  );
}
