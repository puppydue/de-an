import { redirect } from "next/navigation";
import { askPassword } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Quên mật khẩu" };
export default function Page() {
  if (getDb().mode === "demo") redirect("/dang-nhap");
  return <Site><div className="mx-auto max-w-md px-4 py-10"><Title note="Người quản lý sẽ gọi lại đúng số này để cấp mật khẩu tạm. Chợ không bao giờ hỏi mật khẩu của bạn.">Quên mật khẩu</Title><ActionForm action={askPassword} className="the grid gap-4"><Field label="Số điện thoại đã đăng ký"><input className="o" name="phone" type="tel" inputMode="tel" autoComplete="username" required /></Field><Submit>Nhờ cấp lại</Submit></ActionForm></div></Site>;
}
