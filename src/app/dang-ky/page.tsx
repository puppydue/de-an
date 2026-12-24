import { redirect } from "next/navigation";
import { signUp } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { DISTRICTS } from "@/services/accounts";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Đăng ký" };
export default function Page() {
  if (getDb().mode === "demo") redirect("/dang-nhap");
  return <Site><div className="mx-auto max-w-md px-4 py-10"><Title note="Nông hộ và HTX được điều phối tạo tài khoản riêng.">Đăng ký cho gia đình</Title><ActionForm action={signUp} className="the grid gap-4"><Field label="Tên nhà mình"><input className="o" name="name" required maxLength={80} /></Field><Field label="Số người ăn"><input className="o" name="size" type="number" inputMode="numeric" min={1} max={20} defaultValue={4} required /></Field><Field label="Khu vực"><select className="o" name="district">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></Field><Field label="Email"><input className="o" name="email" type="email" autoComplete="email" required /></Field><Field label="Mật khẩu" note="Ít nhất 8 ký tự"><input className="o" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field><Submit>Đăng ký</Submit></ActionForm></div></Site>;
}
