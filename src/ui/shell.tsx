import { Bell, CircleUser, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { leave } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { User } from "@/data/types";
import { ownNotices } from "@/services/notices";
import { loadHang } from "@/services/shelf";
import { DemoBar } from "./demo-bar";
import { GioNut } from "./gio";
import { Logo } from "./logo";
import { Photo } from "./photo";
import { HienDan } from "./hien";
import { MORE, NAV } from "./muc";
import { AnhDau, BottomNav, DuongVe, SideNav, TheTrang, TopNav } from "./nav";

const Leave = ({ toi }: { toi?: boolean }) => <form action={leave} className="shrink-0"><button className={`flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-medium whitespace-nowrap ${toi ? "text-white/85 hover:bg-white/10 hover:text-white" : "text-mo hover:bg-nen hover:text-muc"}`}><LogOut className="size-4.5" aria-hidden="true" /><span className={toi ? "sr-only" : "max-sm:sr-only"}>{getDb().mode === "demo" ? "Đổi vai" : "Thoát"}</span></button></form>;
const Chuong = ({ unread, toi }: { unread: number; toi?: boolean }) => <Link href="/thong-bao" aria-label={unread ? `Thông báo, ${unread} tin mới` : "Thông báo"} className={`relative ml-auto grid size-11 shrink-0 place-items-center rounded-full ${toi ? "text-white/85 hover:bg-white/10 hover:text-white" : "text-mo hover:bg-nen hover:text-muc"}`}><Bell className="size-5.5" aria-hidden="true" />{unread > 0 && <span className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ot px-1 text-xs font-bold text-white">{unread > 9 ? "9+" : unread}</span>}</Link>;
const VAI = { farmer: "Nông hộ", manager: "Quản lý HTX", coordinator: "Điều phối", household: "Gia đình" };

/** Gia đình: trang mua hàng, menu ngang, có giỏ. Các vai làm việc: cột mục lục bên trái. Điện thoại: thanh dưới cho mọi vai. */
export async function Shell({ user, children }: { user: User; children: ReactNode }) {
  const items = NAV[user.role], more = MORE[user.role], shop = user.role === "household", [unread, hang] = await Promise.all([getDb().read(user, (r) => ownNotices(r, user, true)).then((x) => x.length), shop ? loadHang(getDb()) : []]);
  return (
    <div className="lam" data-vai={user.role}>
      <DemoBar />
      <header className={`khong-in sticky top-0 z-30 border-b border-vien bg-white ${shop ? "" : "lg:hidden"}`}>
        <div className={`flex h-16 items-center gap-2 lg:gap-5 ${shop ? "khung" : "px-4 sm:px-6"}`}>
          <Link href="/" aria-label="Rau Ni, về trang chủ" className="flex min-h-11 shrink-0 items-center"><Logo /></Link>
          {shop && <TopNav items={items} />}
          <Chuong unread={unread} />
          {shop && <GioNut hang={hang} canOrder />}
          <Link href="/tai-khoan" className="flex min-h-11 min-w-11 items-center justify-center gap-2 text-[15px] font-medium whitespace-nowrap lien-ten"><CircleUser className="size-5.5 shrink-0 text-mo" aria-hidden="true" /><span className="truncate max-sm:sr-only">{user.name}</span></Link><Leave />
        </div>
      </header>
      {shop ? <main className="lam-chinh khung">{children}</main> : (
        <div className="lam-khung">
          <aside className="khong-in cot-lam"><div className="cot-trong"><div className="flex items-center pb-4"><Link href="/" aria-label="Rau Ni, về trang chủ" className="flex min-h-11 items-center pl-2"><Logo light /></Link><Chuong unread={unread} toi /></div>
            <div className="cot-muc"><SideNav role={user.role} items={items} more={more} /></div>
            <div className="cot-nguoi"><Link href="/tai-khoan" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 hover:bg-white/10"><span className="chu-cai" aria-hidden="true">{user.name.trim().split(/\s+/).at(-1)![0]}</span><span className="min-w-0 leading-tight"><b className="block truncate font-semibold">{user.name}</b><span className="block text-sm text-white/75">{VAI[user.role]}</span></span></Link><Leave toi /></div></div></aside>
          <main className="lam-chinh">{children}</main>
        </div>
      )}
      <HienDan /><BottomNav role={user.role} items={items} more={more} gio={shop} an />
    </div>
  );
}
/** Đầu trang: ảnh thật của mục, tên trang chữ lớn, mép dưới lượn như mặt luống. `action`: nút chính; `so`: vài con số cần thấy ngay. */
export const Title = ({ children, note, action, so, duoi }: { children: ReactNode; note?: ReactNode; action?: ReactNode; /** Khối rộng nằm dưới tên trang. */ duoi?: ReactNode; so?: [string, ReactNode][] }) => (
  <div className="dau-lam"><AnhDau /><div className="dau-trong"><DuongVe /><div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"><div className="max-w-2xl"><h1>{children}</h1>{note && <p className="mt-2.5">{note}</p>}</div>{action && <div className="hai-nut dau-nut flex flex-wrap gap-2.5">{action}</div>}</div>{so && <SoDau so={so} />}{duoi && <div className="mt-8">{duoi}</div>}<TheTrang /></div></div>
);
export const SoDau = ({ so }: { so: [string, ReactNode][] }) => <dl className="so-dau">{so.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
export const Empty = ({ children, anh = "cay-con", action }: { children: ReactNode; anh?: string; action?: ReactNode }) => <div className="trong-tron"><Photo id={anh} decorative className="trong-anh" sizes="220px" /><div><p>{children}</p>{action && <div className="mt-4">{action}</div>}</div></div>;
export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) { return <label className="block"><span className="nhan">{label}</span>{children}{note && <span className="phu mt-1 block">{note}</span>}</label>; }
