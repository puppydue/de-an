import Link from "next/link";
import { redirect } from "next/navigation";
import { enterDemo } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Role } from "@/data/types";
import { currentUser, HOME } from "@/services/session";
import { Hero } from "@/ui/hero";
import { DemoBar } from "@/ui/shell";

const ROLES: [Role, string, string][] = [
  ["household", "Gia đình", "Xem rau sắp hái, chọn món, đặt trước"],
  ["farmer", "Nông hộ", "Ghi lứa gieo, tưới, phun, thu hoạch"],
  ["manager", "Hợp tác xã", "Nhận phiếu hái, duyệt kế hoạch gieo"],
  ["coordinator", "Điều phối", "Mở đợt, xác nhận tiền, khớp đơn"],
];
export default async function Home() {
  const db = getDb(), demo = db.mode === "demo";
  if (!demo) { const u = await currentUser(); if (u) redirect(HOME[u.role]); }
  const users = demo ? await db.system((r) => r.list("users")) : [], coops = demo ? new Map((await db.system((r) => r.list("cooperatives"))).map((c) => [c.id, c.name])) : new Map<string, string>();
  return (
    <>
      <DemoBar />
      <header className="relative">
        <Hero className="block h-[46svh] max-h-110 min-h-72 w-full" />
        <div className="absolute inset-x-0 top-0 px-4 pt-6"><div className="mx-auto max-w-5xl"><h1 className="text-la-dam text-[clamp(3.2rem,13vw,5.5rem)] leading-[.95]">Chợ Luống</h1><p className="text-la-dam mt-1 max-w-72 text-lg leading-snug font-semibold">Đặt rau khi còn trên luống. Hái đúng số đã đặt.</p></div></div>
      </header>
      <div className="mai -mt-px" />
      <main className="mx-auto max-w-5xl px-4 pt-5 pb-12">
        {demo ? (
          <>
            <h2>Bạn muốn xem với vai nào?</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {ROLES.map(([role, name, what]) => (
                <li key={role} className="the">
                  <h3>{name}</h3><p className="phu mb-3">{what}</p>
                  <form action={enterDemo} className="flex gap-2">
                    <label className="flex-1"><span className="sr-only">Chọn người ({name})</span>
                      <select name="id" className="o" defaultValue={role === "household" ? "u-GD-03" : undefined}>{users.filter((u) => u.role === role).map((u) => <option key={u.id} value={u.id}>{u.name}{u.role === "farmer" ? ` (${coops.get(u.cooperative_id!)})` : ""}</option>)}</select></label>
                    <button className="nut shrink-0">Vào xem</button>
                  </form>
                </li>
              ))}
            </ul>
            <p className="phu mt-5">Tên người, số kg, giá và thời tiết trong bản này đều là giả định.</p>
          </>
        ) : (
          <div className="mx-auto grid max-w-md gap-3"><Link className="nut" href="/dang-nhap">Đăng nhập</Link><Link className="nut nut-vien" href="/dang-ky">Đăng ký cho gia đình</Link></div>
        )}
      </main>
    </>
  );
}
