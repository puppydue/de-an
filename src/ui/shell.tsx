import { Bell, CircleUser, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { leave } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Role, User } from "@/data/types";
import { ownNotices } from "@/services/notices";
import { DemoBar } from "./demo-bar";
import { Logo } from "./logo";
import { BottomNav, SideNav, TopNav } from "./nav";

const NAV: Record<Role, [string, string][]> = {
  farmer: [["/nong-ho", "Mùa vụ"], ["/nong-ho/nhat-ky", "Nhật ký"], ["/nong-ho/thu-chi", "Thu chi"], ["/nong-ho/ban-hang", "Bán hàng"], ["/nong-ho/danh-ba", "Danh bạ"]],
  manager: [["/htx", "Lứa rau"], ["/htx/phieu", "Phiếu hái"], ["/htx/cuu-rau", "Cứu rau"], ["/htx/gieo", "Gieo"], ["/htx/so-lieu", "Số liệu"]],
  household: [["/cho", "Chợ"], ["/cho/mon", "Món"], ["/cho/don", "Đơn"], ["/cho/goi-tuan", "Gói tuần"], ["/cho/nha-minh", "Nhà mình"]],
  coordinator: [["/dieu-phoi", "Đợt đặt"], ["/dieu-phoi/tien", "Tiền"], ["/dieu-phoi/cuu-rau", "Cứu rau"], ["/dieu-phoi/so-lieu", "Số liệu"], ["/dieu-phoi/quan-ly", "Quản lý"]],
};
/** Mục thêm ở cột trái trên máy tính. Trên điện thoại vào từ trang đầu của vai đó. */
const MORE: Partial<Record<Role, [string, string][]>> = { farmer: [["/nong-ho/vu-mau", "Vụ mẫu"]], manager: [["/htx/rau", "Rau và sổ cũ"], ["/htx/da-hua", "Hàng đã hứa"], ["/htx/nong-ho", "Nông hộ, luống"], ["/htx/tien", "Tiền chợ trả"]], coordinator: [["/dieu-phoi/tiep-thi", "Mời mua"], ["/dieu-phoi/gop-y", "Góp ý"], ["/dieu-phoi/so-sanh", "So sánh"], ["/dieu-phoi/thay-doi", "Thay đổi"]] };
const Leave = () => <form action={leave} className="shrink-0"><button className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-[15px] font-medium whitespace-nowrap text-mo hover:text-muc"><LogOut className="size-4.5" aria-hidden="true" />{getDb().mode === "demo" ? "Đổi vai" : "Thoát"}</button></form>;

/** Gia đình: trang mua hàng, menu ngang. Các vai làm việc: cột bên trái. Điện thoại: thanh dưới cho mọi vai. */
export async function Shell({ user, children }: { user: User; children: ReactNode }) {
  const items = NAV[user.role], shop = user.role === "household", unread = (await getDb().read(user, (r) => ownNotices(r, user, true))).length;
  return (
    <div className="min-h-dvh bg-nen">
      <DemoBar />
      <header className="khong-in sticky top-0 z-30 border-b border-vien bg-white">
        <div className={`flex h-16 items-center gap-3 lg:gap-6 ${shop ? "khung" : "px-4 sm:px-6"}`}>
          <Link href="/" aria-label="Chợ Luống, về trang chủ" className="flex min-h-11 shrink-0 items-center"><Logo /></Link>
          {shop && <TopNav items={items} />}
          <Link href="/thong-bao" aria-label={unread ? `Thông báo, ${unread} tin mới` : "Thông báo"} className="relative ml-auto grid size-11 shrink-0 place-items-center rounded-lg text-mo hover:text-muc"><Bell className="size-5.5" aria-hidden="true" />{unread > 0 && <span className="absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ot px-1 text-xs font-bold text-white">{unread > 9 ? "9+" : unread}</span>}</Link>
          <Link href="/tai-khoan" className="flex min-h-11 items-center gap-2 text-[15px] font-medium hover:underline hover:underline-offset-4"><CircleUser className="size-5.5 shrink-0 text-mo" aria-hidden="true" /><span className="truncate max-sm:sr-only">{user.name}</span></Link><Leave />
        </div>
      </header>
      {shop ? <main className="khung pt-6 pb-28 lg:pt-10 lg:pb-20">{children}</main> : (
        <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
          <aside className="khong-in hidden border-r border-vien bg-white lg:block"><div className="sticky top-16 min-h-[calc(100dvh-4rem)] p-4"><SideNav items={[...items, ...(MORE[user.role] ?? [])]} /></div></aside>
          <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-20">{children}</main>
        </div>
      )}
      <BottomNav items={items} />
    </div>
  );
}
export const Title = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <div className="mb-6"><h1>{children}</h1>{note && <p className="phu mt-2 max-w-prose">{note}</p>}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-2xl bg-white px-6 py-10 text-center text-mo ring-1 ring-vien">{children}</p>;
export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) { return <label className="block"><span className="nhan">{label}</span>{children}{note && <span className="phu mt-1 block">{note}</span>}</label>; }
