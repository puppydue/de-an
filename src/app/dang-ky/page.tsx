import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { needsSetup } from "@/services/accounts";
import { DISTRICTS } from "@/services/people";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Đăng ký" };
export default async function Page() {
  if (getDb().mode === "demo") redirect("/dang-nhap");
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  return (
    <Site><div className="mx-auto max-w-xl px-4 py-10"><Title note="Dành cho gia đình mua rau. Nông hộ và hợp tác xã được cấp tài khoản riêng.">Đăng ký</Title>
      <ActionForm action={signUp} className="the grid gap-4">
        <Field label="Tên nhà mình" note="Ví dụ: Nhà chị Lan"><input className="o" name="name" required maxLength={80} autoComplete="name" /></Field>
        <Field label="Số điện thoại" note="Dùng để đăng nhập và để người giao rau gọi"><input className="o" name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Khu vực"><select className="o" name="district">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></Field><Field label="Số người ăn"><input className="o" name="size" type="number" inputMode="numeric" min={1} max={20} defaultValue={4} required /></Field></div>
        <Field label="Địa chỉ nhận rau" note="Số nhà, tên đường, phường"><input className="o" name="address" required minLength={5} maxLength={200} autoComplete="street-address" /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Mật khẩu" note="Ít nhất 8 ký tự"><input className="o" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field><Field label="Gõ lại mật khẩu"><input className="o" name="again" type="password" autoComplete="new-password" minLength={8} required /></Field></div>
        <label className="chon items-start"><input className="mt-1" type="checkbox" name="consent" required /><span className="font-normal">Tôi đồng ý cho chợ lưu tên, số điện thoại, địa chỉ để giao rau, theo <Link className="underline" href="/quyen-rieng-tu">Quyền riêng tư</Link> và <Link className="underline" href="/dieu-khoan">Điều khoản</Link>.</span></label>
        <label className="chon items-start"><input className="mt-1" type="checkbox" name="messages" /><span className="font-normal">Gửi cho tôi gợi ý món và rau sắp hái (không bắt buộc)<span className="phu block">Nhiều nhất vài tin một tuần, tắt lúc nào cũng được</span></span></label>
        <Submit>Đăng ký</Submit></ActionForm>
      <p className="mt-5 text-center"><Link className="font-semibold underline underline-offset-4" href="/dang-nhap">Đã có tài khoản? Đăng nhập</Link></p></div></Site>
  );
}
