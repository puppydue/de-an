import { Bell, CircleUser, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { leave } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Role, User } from "@/data/types";
import { ownNotices } from "@/services/notices";
import { loadHang } from "@/services/shelf";
import { DemoBar } from "./demo-bar";
import { GioNut } from "./gio";
import { Logo } from "./logo";
import { BottomNav, DuongVe, SideNav, TopNav, type Muc } from "./nav";

/** Mục chính: bốn mục hay dùng nhất nằm ở thanh dưới điện thoại, phần còn lại nằm trong "Thêm". */
const NAV: Record<Role, Muc[]> = {
  farmer: [["/nong-ho", "Hôm nay"], ["/nong-ho/mua-vu", "Mùa vụ"], ["/nong-ho/ban-tin", "Bản tin"], ["/nong-ho/ban-hang", "Bán hàng"]],
  manager: [["/htx", "Tổng quan"], ["/htx/phieu", "Phiếu hái"], ["/htx/lua", "Lứa rau"], ["/htx/gieo", "Kế hoạch gieo"]],
  household: [["/cho", "Chợ"], ["/cho/thuc-don", "Thực đơn"], ["/cho/don", "Đơn"], ["/cho/nha-minh", "Nhà mình"]],
  coordinator: [["/dieu-phoi", "Tổng quan"], ["/dieu-phoi/dot", "Đợt đặt"], ["/dieu-phoi/tien", "Tiền"], ["/dieu-phoi/tiep-thi", "Mời mua"]],
};
const MORE: Record<Role, [string, Muc[]][]> = {
  farmer: [["Ghi sổ", [["/nong-ho/noi", "Nói để ghi"], ["/nong-ho/gieo", "Gieo lứa mới"], ["/nong-ho/nhat-ky", "Nhật ký"]]], ["Của tôi", [["/nong-ho/luong", "Luống của tôi"], ["/nong-ho/thu-chi", "Thu chi"], ["/nong-ho/danh-ba", "Danh bạ"], ["/nong-ho/vu-mau", "Vụ mẫu"]]]],
  manager: [["Bán rau", [["/htx/cuu-rau", "Cứu rau"], ["/htx/da-hua", "Hàng đã hứa"], ["/htx/hoi-dap", "Khách hỏi"], ["/htx/tien", "Tiền chợ trả"]]], ["Vườn", [["/htx/nong-ho", "Nông hộ, luống"], ["/htx/rau", "Rau và sổ cũ"], ["/htx/ban-tin", "Bản tin, giá rau"]]], ["HTX", [["/htx/gioi-thieu", "Trang HTX, giấy tờ"], ["/htx/tu-dong", "Máy làm thay"], ["/htx/so-lieu", "Số liệu"], ["/htx/thay-doi", "Lịch sử thay đổi"]]]],
  household: [],
  coordinator: [["Khách", [["/dieu-phoi/gop-y", "Góp ý"], ["/dieu-phoi/hoi-dap", "Khách hỏi"], ["/dieu-phoi/cuu-rau", "Cứu rau"]]], ["Hàng và HTX", [["/dieu-phoi/quan-ly/htx", "Hợp tác xã"], ["/dieu-phoi/quan-ly/dang-ky-htx", "HTX đăng ký"], ["/dieu-phoi/quan-ly/rau", "Rau và giá"], ["/dieu-phoi/quan-ly/mon", "Kho món"], ["/dieu-phoi/ban-tin", "Bản tin, giá rau"]]], ["Báo cáo", [["/dieu-phoi/so-lieu", "Số liệu"], ["/dieu-phoi/so-sanh", "So sánh cách bán"], ["/dieu-phoi/thay-doi", "Lịch sử thay đổi"]]], ["Hệ thống", [["/dieu-phoi/quan-ly/may-chu", "Việc tự động"], ["/dieu-phoi/quan-ly/tro-ly", "Trợ lý AI"], ["/dieu-phoi/quan-ly/nguoi-dung", "Người dùng"], ["/dieu-phoi/quan-ly/cai-dat", "Cài đặt"]]]],
};
const Leave = () => <form action={leave} className="shrink-0"><button className="flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-medium whitespace-nowrap text-mo hover:bg-nen hover:text-muc"><LogOut className="size-4.5" aria-hidden="true" /><span className="max-sm:sr-only">{getDb().mode === "demo" ? "Đổi vai" : "Thoát"}</span></button></form>;

/** Gia đình: trang mua hàng, menu ngang, có giỏ. Các vai làm việc: cột bên trái. Điện thoại: thanh dưới cho mọi vai. */
export async function Shell({ user, children }: { user: User; children: ReactNode }) {
  const items = NAV[user.role], more = MORE[user.role], shop = user.role === "household", [unread, hang] = await Promise.all([getDb().read(user, (r) => ownNotices(r, user, true)).then((x) => x.length), shop ? loadHang(getDb()) : []]);
  return (
    <div className="min-h-dvh gan-la">
      <DemoBar />
      <header className="khong-in sticky top-0 z-30 border-b border-vien bg-white">
        <div className={`flex h-16 items-center gap-2 lg:gap-5 ${shop ? "khung" : "px-4 sm:px-6"}`}>
          <Link href="/" aria-label="Chợ Luống, về trang chủ" className="flex min-h-11 shrink-0 items-center"><Logo /></Link>
          {shop && <TopNav items={items} />}
          <Link href="/thong-bao" aria-label={unread ? `Thông báo, ${unread} tin mới` : "Thông báo"} className="relative ml-auto grid size-11 shrink-0 place-items-center rounded-full text-mo hover:bg-nen hover:text-muc"><Bell className="size-5.5" aria-hidden="true" />{unread > 0 && <span className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ot px-1 text-xs font-bold text-white">{unread > 9 ? "9+" : unread}</span>}</Link>
          {shop && <GioNut hang={hang} canOrder />}
          <Link href="/tai-khoan" className="flex min-h-11 items-center gap-2 text-[15px] font-medium whitespace-nowrap lien-ten"><CircleUser className="size-5.5 shrink-0 text-mo" aria-hidden="true" /><span className="truncate max-sm:sr-only">{user.name}</span></Link><Leave />
        </div>
      </header>
      {shop ? <main className="khung pt-6 pb-36 lg:pt-10 lg:pb-20"><DuongVe items={items} more={more} />{children}</main> : (
        <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
          <aside className="khong-in hidden border-r border-vien bg-white lg:block"><div className="sticky top-16 max-h-[calc(100dvh-4rem)] min-h-[calc(100dvh-4rem)] overflow-y-auto p-4"><SideNav items={items} more={more} /></div></aside>
          <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-20"><DuongVe items={items} more={more} />{children}</main>
        </div>
      )}
      <BottomNav items={items} more={more} />
    </div>
  );
}
export const Title = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <div className="mb-6"><h1>{children}</h1>{note && <p className="phu mt-2 max-w-prose">{note}</p>}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-3xl bg-white px-6 py-10 text-center text-mo ring-1 ring-vien">{children}</p>;
export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) { return <label className="block"><span className="nhan">{label}</span>{children}{note && <span className="phu mt-1 block">{note}</span>}</label>; }
