import { ArrowRight, KeyRound, Phone } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { enterDemo, signIn } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Role } from "@/data/types";
import { needsSetup } from "@/services/accounts";
import { currentUser, HOME } from "@/services/session";
import { CuaVao } from "@/ui/cua-vao";
import { ActionForm, Submit } from "@/ui/form";
import { OHinh } from "@/ui/o-hinh";
import { Photo } from "@/ui/photo";
export const metadata = { title: "Đăng nhập" };
const ROLES: [Role, string, string, string][] = [["household", "Gia đình", "Xem rau, chọn món, đặt trước", "cho"], ["farmer", "Nông hộ", "Ghi sổ, xem thời tiết, bản tin, bán rau", "nongdan"], ["manager", "Hợp tác xã", "Phiếu hái, kế hoạch gieo, máy làm thay", "vuon"], ["coordinator", "Điều phối", "Theo dõi cả chợ, tiền, đợt đặt", "hai"]];
export default async function Page({ searchParams }: { searchParams: Promise<{ ve?: string }> }) {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  if (getDb().mode === "that") { const u = await currentUser(); if (u) redirect(HOME[u.role]); }
  const ve = (await searchParams).ve === "thanh-toan" ? "thanh-toan" : "", db = getDb(), demo = db.mode === "demo", [users, coops] = demo ? await db.system(async (r) => [await r.list("users"), new Map((await r.list("cooperatives")).map((c) => [c.id, c.name]))] as const) : [[], new Map<string, string>()];
  const login = <ActionForm action={signIn} hidden={{ ve }} className="grid gap-4"><OHinh Icon={Phone} label="Số điện thoại"><input className="o" name="phone" type="tel" inputMode="tel" autoComplete="username" required /></OHinh><OHinh Icon={KeyRound} label="Mật khẩu"><input className="o" name="password" type="password" autoComplete="current-password" required /></OHinh><Submit>Đăng nhập</Submit></ActionForm>;
  return (
    <CuaVao>
      {ve && <p className="mb-5 rounded-2xl bg-non px-4 py-3 font-medium text-la-dam">Giỏ rau của bạn vẫn giữ nguyên. Vào tài khoản rồi đặt tiếp.</p>}
      {demo ? <><h1>Bạn là ai trên chợ?</h1><p className="phu mt-2 mb-6">Bản xem thử: chọn một vai rồi vào, không cần mật khẩu.</p>
        <ul className="grid gap-3">{ROLES.map(([role, name, what, photo]) => <li key={role} className="flex items-center gap-4 rounded-3xl bg-nen p-2.5"><Photo id={photo} decorative className="h-28 w-24 shrink-0 rounded-2xl sm:w-28" sizes="112px" /><div className="flex-1 pr-1"><h2 className="text-xl">{name}</h2><p className="phu mb-2 text-sm leading-snug">{what}</p><form action={enterDemo} className="flex gap-2"><input type="hidden" name="ve" value={ve} /><select name="id" aria-label={`Chọn người, ${name}`} className="o flex-1 truncate" defaultValue={role === "household" ? "u-GD-03" : undefined}>{users.filter((u) => u.role === role).map((u) => <option key={u.id} value={u.id}>{u.name}{u.role === "farmer" ? ` (${coops.get(u.cooperative_id!)})` : ""}</option>)}</select><button className="nut shrink-0 px-4" aria-label={`Vào xem, ${name}`}><span className="max-sm:hidden">Vào xem</span><ArrowRight className="size-5" aria-hidden="true" /></button></form></div></li>)}</ul>
        <details className="mt-5"><summary className="lien-nho">Đăng nhập bằng tài khoản tự đăng ký</summary><div className="mt-3">{login}</div></details></>
        : <><h1 className="mb-6">Đăng nhập</h1>{login}<p className="mt-2 text-center"><Link className="lien-nho" href="/quen-mat-khau">Quên mật khẩu</Link></p></>}
      <p className="mt-3 border-t border-vien pt-4 text-center">Gia đình chưa có tài khoản? <Link className="lien-nho" href={`/dang-ky${ve ? "?ve=thanh-toan" : ""}`}>Đăng ký</Link></p>
    </CuaVao>
  );
}
