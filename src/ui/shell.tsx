import Link from "next/link";
import type { ReactNode } from "react";
import { advanceDay, leave, resetDemo } from "@/app/hanh-dong";
import { demoDb, getDb } from "@/data";
import type { Role, User } from "@/data/types";
import { thuNgay, vnDate } from "@/domain/dates";
import { ActionForm, Submit } from "./form";
import { NavLinks } from "./nav";

const NAV: Record<Role, [string, string][]> = {
  farmer: [["/nong-ho", "Mùa vụ"], ["/nong-ho/nhat-ky", "Nhật ký"], ["/nong-ho/thu-chi", "Thu chi"], ["/nong-ho/ban-hang", "Bán hàng"], ["/nong-ho/danh-ba", "Danh bạ"]],
  manager: [["/htx", "Lứa rau"], ["/htx/phieu", "Phiếu hái"], ["/htx/cuu-rau", "Cứu rau"], ["/htx/gieo", "Gieo"], ["/htx/so-lieu", "Số liệu"]],
  household: [["/cho", "Chợ"], ["/cho/mon", "Món"], ["/cho/don", "Đơn"], ["/cho/goi-tuan", "Gói tuần"], ["/cho/nha-minh", "Nhà mình"]],
  coordinator: [["/dieu-phoi", "Đợt đặt"], ["/dieu-phoi/cuu-rau", "Cứu rau"], ["/dieu-phoi/so-sanh", "So sánh"], ["/dieu-phoi/so-lieu", "Số liệu"], ["/dieu-phoi/thay-doi", "Thay đổi"]],
};

/** Thanh trên cùng của bản xem thử: tua ngày, đặt lại, đổi vai. */
export async function DemoBar() {
  const d = demoDb();
  if (!d) return null;
  return (
    <div className="khong-in bg-la-dam px-4 py-1 text-white">
      <div className="mx-auto flex max-w-5xl items-center gap-x-4 text-sm leading-snug">
        <span className="mr-auto">Bản xem thử, số liệu <b>giả định</b>.<br className="sm:hidden" /> Hôm nay <b>{thuNgay(vnDate(await d.now()))}</b></span>
        <ActionForm action={advanceDay}><Submit className="min-h-11 font-semibold whitespace-nowrap underline underline-offset-4">Tua 1 ngày</Submit></ActionForm>
        <ActionForm action={resetDemo} confirm="Xóa mọi thứ bạn vừa thử và nạp lại dữ liệu mẫu?"><Submit className="min-h-11 font-semibold whitespace-nowrap underline underline-offset-4">Đặt lại</Submit></ActionForm>
      </div>
    </div>
  );
}
export async function Shell({ user, children }: { user: User; children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-28 md:pb-12">
      <DemoBar />
      <header className="khong-in">
        <div className="bg-la text-white">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 pt-2 pb-1.5">
            <Link href={NAV[user.role][0][0]} className="font-bien shrink-0 text-3xl leading-none whitespace-nowrap">Chợ Luống</Link>
            <span className="ml-auto truncate text-right text-sm leading-tight">{user.name}</span>
            <form action={leave} className="shrink-0"><button className="min-h-11 rounded-lg px-2 text-sm whitespace-nowrap font-semibold underline underline-offset-4">{getDb().mode === "demo" ? "Đổi vai" : "Thoát"}</button></form>
          </div>
        </div>
        <div className="mai" />
        <NavLinks items={NAV[user.role]} />
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-3">{children}</main>
    </div>
  );
}
export const Title = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <div className="mb-4"><h1>{children}</h1>{note && <p className="phu mt-1 max-w-prose">{note}</p>}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-2xl border-2 border-dashed border-vien p-6 text-center text-[#4b5d45]">{children}</p>;
export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) { return <label className="block"><span className="nhan">{label}</span>{children}{note && <span className="phu mt-1 block">{note}</span>}</label>; }
