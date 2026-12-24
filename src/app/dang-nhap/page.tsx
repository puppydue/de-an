import Link from "next/link";
import { enterDemo, signIn } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Role } from "@/data/types";
import { ActionForm, Submit } from "@/ui/form";
import { Photo } from "@/ui/photo";
import { Field, Title } from "@/ui/shell";
import { Site } from "@/ui/site";
export const metadata = { title: "Đăng nhập" };
const ROLES: [Role, string, string][] = [["household", "Gia đình", "Xem rau, chọn món, đặt trước"], ["farmer", "Nông hộ", "Ghi sổ gieo, tưới, phun, thu hoạch"], ["manager", "Hợp tác xã", "Nhận phiếu hái, duyệt kế hoạch gieo"], ["coordinator", "Điều phối", "Mở đợt, xác nhận tiền, khớp đơn"]];
export default async function Page() {
  const db = getDb(), demo = db.mode === "demo", [users, coops] = demo ? await db.system(async (r) => [await r.list("users"), new Map((await r.list("cooperatives")).map((c) => [c.id, c.name]))] as const) : [[], new Map<string, string>()];
  return (
    <Site><div className="grid lg:min-h-[720px] lg:grid-cols-2"><Photo id="cho" decorative className="hidden lg:block" sizes="50vw" />
      <div className="mx-auto w-full max-w-xl px-4 py-10 sm:px-8 lg:self-center">
        {demo ? <><Title note="Chọn một vai để dùng thử. Không cần tài khoản.">Bạn là ai trên chợ?</Title>
          <ul className="grid gap-3">{ROLES.map(([role, name, what]) => <li key={role} className="the"><h2 className="text-lg">{name}</h2><p className="phu mb-3">{what}</p><form action={enterDemo} className="flex gap-2"><select name="id" aria-label={`Chọn người, ${name}`} className="o flex-1" defaultValue={role === "household" ? "u-GD-03" : undefined}>{users.filter((u) => u.role === role).map((u) => <option key={u.id} value={u.id}>{u.name}{u.role === "farmer" ? ` (${coops.get(u.cooperative_id!)})` : ""}</option>)}</select><button className="nut shrink-0">Vào xem</button></form></li>)}</ul></>
          : <><Title>Đăng nhập</Title><ActionForm action={signIn} className="grid gap-4"><Field label="Email"><input className="o" name="email" type="email" autoComplete="email" required /></Field><Field label="Mật khẩu"><input className="o" name="password" type="password" autoComplete="current-password" required /></Field><Submit>Đăng nhập</Submit></ActionForm><p className="mt-5 text-center"><Link className="font-semibold underline underline-offset-4" href="/dang-ky">Gia đình chưa có tài khoản? Đăng ký</Link></p></>}
      </div></div></Site>
  );
}
