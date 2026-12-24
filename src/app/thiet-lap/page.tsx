import { redirect } from "next/navigation";
import { firstSetup } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { needsSetup } from "@/services/accounts";
import { ActionForm, Submit } from "@/ui/form";
import { Logo } from "@/ui/logo";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Thiết lập lần đầu", robots: { index: false } };
export default async function Page() {
  if (!(await needsSetup(getDb()))) redirect("/dang-nhap");
  return (
    <main className="min-h-dvh bg-nen"><div className="mx-auto max-w-xl px-4 py-10"><div className="mb-8"><Logo /></div>
      <Title note="Trang này chỉ hiện một lần. Bạn sẽ là điều phối viên, người quản lý cả chợ.">Thiết lập lần đầu</Title>
      <ActionForm action={firstSetup} className="the grid gap-4">
        <Field label="Mã thiết lập" note="Sáu số, hiện ở cửa sổ lệnh đang chạy web"><input className="o" name="code" inputMode="numeric" autoComplete="off" required maxLength={12} /></Field>
        <Field label="Tên của bạn"><input className="o" name="name" required maxLength={80} autoComplete="name" /></Field>
        <Field label="Số điện thoại" note="Dùng để đăng nhập"><input className="o" name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Mật khẩu" note="Ít nhất 8 ký tự"><input className="o" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field><Field label="Gõ lại mật khẩu"><input className="o" name="again" type="password" autoComplete="new-password" minLength={8} required /></Field></div>
        <label className="chon items-start"><input className="mt-1" type="checkbox" name="sample" /><span>Nạp thêm dữ liệu mẫu để tập dùng<span className="phu block font-normal">2 HTX, 6 nông hộ, 25 gia đình giả định. Bán thật thì đừng chọn, vì dữ liệu mẫu không gỡ ra được.</span></span></label>
        <Submit>Bắt đầu</Submit></ActionForm></div></main>
  );
}
