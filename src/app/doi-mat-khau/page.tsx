import { redirect } from "next/navigation";
import { leave } from "@/app/hanh-dong";
import { currentSession } from "@/services/session";
import { Logo } from "@/ui/logo";
import { PasswordForm } from "@/ui/password-form";
import { Title } from "@/ui/shell";
export const metadata = { title: "Đặt mật khẩu của bạn" };
export default async function Page() {
  const s = await currentSession();
  if (!s) redirect("/dang-nhap");
  if (!s.mustChange) redirect("/tai-khoan");
  return <main className="min-h-dvh bg-nen"><div className="mx-auto max-w-md px-4 py-10"><div className="mb-8"><Logo /></div><Title note={`Chào ${s.user.name}. Bạn đang dùng mật khẩu tạm, hãy đặt mật khẩu riêng để vào.`}>Đặt mật khẩu của bạn</Title><div className="the"><PasswordForm temp /></div><form action={leave} className="mt-4 text-center"><button className="min-h-11 underline underline-offset-4">Thoát</button></form></div></main>;
}
