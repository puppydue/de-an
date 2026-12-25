"use client";
import { BadgePlus, BookOpen, Bot, CalendarRange, ChartColumn, ClipboardList, Cog, CookingPot, FileClock, HeartHandshake, House, LayoutDashboard, LayoutGrid, Megaphone, MessageCircleQuestion, MessageSquareWarning, Mic, Newspaper, NotebookPen, Phone, Receipt, Salad, Scale, ServerCog, Settings, ShoppingBasket, Sprout, Store, Tag, Users, Wallet, Warehouse, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export type Muc = [href: string, label: string];
const ICON: Record<string, LucideIcon> = {
  "/nong-ho": LayoutDashboard, "/nong-ho/mua-vu": Sprout, "/nong-ho/ban-tin": Newspaper, "/nong-ho/noi": Mic, "/nong-ho/gieo": BadgePlus, "/nong-ho/nhat-ky": NotebookPen, "/nong-ho/thu-chi": Wallet, "/nong-ho/ban-hang": Store, "/nong-ho/danh-ba": Phone, "/nong-ho/vu-mau": BookOpen,
  "/htx": LayoutDashboard, "/htx/lua": Sprout, "/htx/phieu": ClipboardList, "/htx/cuu-rau": HeartHandshake, "/htx/gieo": CalendarRange, "/htx/so-lieu": ChartColumn, "/htx/da-hua": Store, "/htx/rau": NotebookPen, "/htx/nong-ho": Users, "/htx/tien": Wallet, "/htx/hoi-dap": MessageCircleQuestion, "/htx/ban-tin": Newspaper, "/htx/tu-dong": Cog, "/htx/thay-doi": FileClock,
  "/cho": ShoppingBasket, "/cho/mon": CookingPot, "/cho/don": Receipt, "/cho/goi-tuan": CalendarRange, "/cho/nha-minh": House,
  "/dieu-phoi": LayoutDashboard, "/dieu-phoi/dot": ClipboardList, "/dieu-phoi/cuu-rau": HeartHandshake, "/dieu-phoi/so-sanh": Scale, "/dieu-phoi/so-lieu": ChartColumn, "/dieu-phoi/thay-doi": FileClock, "/dieu-phoi/tien": Wallet, "/dieu-phoi/gop-y": MessageSquareWarning, "/dieu-phoi/hoi-dap": MessageCircleQuestion, "/dieu-phoi/tiep-thi": Megaphone, "/dieu-phoi/ban-tin": Newspaper,
  "/dieu-phoi/quan-ly/htx": Warehouse, "/dieu-phoi/quan-ly/dang-ky-htx": BadgePlus, "/dieu-phoi/quan-ly/rau": Tag, "/dieu-phoi/quan-ly/mon": Salad, "/dieu-phoi/quan-ly/nguoi-dung": Users, "/dieu-phoi/quan-ly/cai-dat": Settings, "/dieu-phoi/quan-ly/tro-ly": Bot, "/dieu-phoi/quan-ly/may-chu": ServerCog,
};
const useActive = (items: Muc[]) => { const path = usePathname(); return [...items].sort((a, b) => b[0].length - a[0].length).find(([h]) => path === h || path.startsWith(h + "/"))?.[0]; };

/** Điện thoại: thanh dưới, như một ứng dụng. Vai làm việc có thêm nút "Thêm" mở mọi mục còn lại. */
export function BottomNav({ items, more }: { items: Muc[]; more: [string, Muc[]][] }) {
  const all = [...items, ...more.flatMap(([, x]) => x)], active = useActive(all), box = useRef<HTMLDialogElement>(null), path = usePathname(), inMore = !!active && !items.some(([h]) => h === active);
  useEffect(() => { box.current?.close(); }, [path]);
  const cell = "flex h-16 w-full flex-col items-center justify-center gap-1 text-[13px] font-medium text-mo aria-[current=page]:text-la";
  return (
    <nav aria-label="Mục chính" className="khong-in fixed inset-x-0 bottom-0 z-30 border-t border-vien bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">{items.map(([href, label]) => { const I = ICON[href] ?? BookOpen, on = active === href; return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={cell}><span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${on ? "bg-non" : ""}`}><I className="size-5.5" strokeWidth={on ? 2.3 : 1.8} aria-hidden="true" /></span><span className="max-w-full truncate px-0.5 whitespace-nowrap">{label === "Kế hoạch gieo" ? "Gieo" : label}</span></Link></li>; })}
        {more.length > 0 && <li><button type="button" className={cell} aria-current={inMore ? "page" : undefined} onClick={() => box.current?.showModal()}><span className={`grid h-7 w-12 place-items-center rounded-full ${inMore ? "bg-non" : ""}`}><LayoutGrid className="size-5.5" strokeWidth={1.8} aria-hidden="true" /></span>Thêm</button></li>}</ul>
      {more.length > 0 && <dialog ref={box} aria-label="Các mục khác" className="ngan-keo ngan-duoi" onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}><div className="px-5 pt-3 pb-8"><div className="flex items-center"><h2 className="flex-1">Các mục khác</h2><button type="button" aria-label="Đóng" className="grid size-11 place-items-center rounded-full hover:bg-nen" onClick={() => box.current?.close()}><X className="size-6" aria-hidden="true" /></button></div>
        {more.map(([g, list]) => <section key={g} className="mt-3"><h3 className="phu mb-2 text-sm">{g}</h3><ul className="grid grid-cols-3 gap-2">{list.map(([href, label]) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="grid h-full min-h-20 content-center justify-items-center gap-1.5 rounded-2xl bg-nen p-2 text-center text-sm leading-tight font-medium aria-[current=page]:bg-non aria-[current=page]:text-la-dam"><I className="size-6 text-la" aria-hidden="true" />{label}</Link></li>; })}</ul></section>)}</div></dialog>}
    </nav>
  );
}
/** Máy tính, vai làm việc: cột bên trái, chia nhóm. */
export function SideNav({ items, more }: { items: Muc[]; more: [string, Muc[]][] }) {
  const active = useActive([...items, ...more.flatMap(([, x]) => x)]);
  const row = ([href, label]: Muc, big: boolean) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3.5 font-medium text-mo transition-colors hover:bg-nen aria-[current=page]:bg-la aria-[current=page]:text-white ${big ? "h-11.5" : "h-10 text-[15px]"}`}><I className="size-5" aria-hidden="true" />{label}</Link></li>; };
  return <nav aria-label="Mục chính"><ul className="grid gap-0.5">{items.map((x) => row(x, true))}</ul>{more.map(([g, list]) => <section key={g} className="mt-4"><h2 className="mb-1 px-3.5 font-sans text-sm font-medium text-mo">{g}</h2><ul className="grid gap-0.5">{list.map((x) => row(x, false))}</ul></section>)}</nav>;
}
/** Máy tính, vai gia đình và website: hàng ngang. */
export function TopNav({ items }: { items: Muc[] }) {
  const active = useActive(items);
  return <nav aria-label="Mục chính" className="hidden lg:block"><ul className="flex gap-1">{items.map(([href, label]) => <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex h-10 items-center px-4 moc-gach font-medium text-mo hover:text-muc aria-[current=page]:text-la-dam">{label}</Link></li>)}</ul></nav>;
}
