import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Đăng nhập" };
export default function Page() {
  if (getDb().mode === "demo") redirect("/");
  return <main className="mx-auto max-w-md px-4 py-10"><Title>Đăng nhập</Title><ActionForm action={signIn} className="the grid gap-4"><Field label="Email"><input className="o" name="email" type="email" autoComplete="email" required /></Field><Field label="Mật khẩu"><input className="o" name="password" type="password" autoComplete="current-password" required /></Field><Submit>Đăng nhập</Submit></ActionForm><p className="mt-4 text-center"><Link className="font-semibold underline" href="/dang-ky">Gia đình chưa có tài khoản? Đăng ký</Link></p></main>;
}
