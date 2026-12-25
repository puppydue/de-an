"use client";
import { BookOpen, CalendarRange, ChartColumn, ClipboardList, CookingPot, FileClock, HeartHandshake, House, Megaphone, MessageSquareWarning, NotebookPen, Phone, Receipt, Scale, Settings, ShoppingBasket, Sprout, Store, Users, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICON: Record<string, LucideIcon> = { "/nong-ho": Sprout, "/nong-ho/nhat-ky": NotebookPen, "/nong-ho/thu-chi": Wallet, "/nong-ho/ban-hang": Store, "/nong-ho/danh-ba": Phone, "/htx": Sprout, "/htx/phieu": ClipboardList, "/htx/cuu-rau": HeartHandshake, "/htx/gieo": CalendarRange, "/htx/so-lieu": ChartColumn, "/cho": ShoppingBasket, "/cho/mon": CookingPot, "/cho/don": Receipt, "/cho/goi-tuan": CalendarRange, "/cho/nha-minh": House, "/dieu-phoi": ClipboardList, "/dieu-phoi/cuu-rau": HeartHandshake, "/dieu-phoi/so-sanh": Scale, "/dieu-phoi/so-lieu": ChartColumn, "/dieu-phoi/thay-doi": FileClock, "/dieu-phoi/tien": Wallet, "/dieu-phoi/quan-ly": Settings, "/dieu-phoi/gop-y": MessageSquareWarning, "/htx/da-hua": HeartHandshake, "/htx/rau": NotebookPen, "/nong-ho/vu-mau": BookOpen, "/dieu-phoi/tiep-thi": Megaphone, "/htx/nong-ho": Users, "/htx/tien": Wallet };
const useActive = (items: [string, string][]) => { const raw = usePathname(), path = raw.startsWith("/dieu-phoi/tiep-thi") && !items.some(([h]) => h === "/dieu-phoi/tiep-thi") ? "/dieu-phoi/quan-ly" : raw; return [...items].sort((a, b) => b[0].length - a[0].length).find(([h]) => path === h || path.startsWith(h + "/"))?.[0]; };

/** Điện thoại: thanh dưới, như một ứng dụng. */
export function BottomNav({ items }: { items: [string, string][] }) {
  const active = useActive(items);
  return (
    <nav aria-label="Mục chính" className="khong-in fixed inset-x-0 bottom-0 z-30 border-t border-vien bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">{items.map(([href, label]) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium text-mo aria-[current=page]:text-la"><I className="size-6" strokeWidth={active === href ? 2.3 : 1.8} aria-hidden="true" /><span className="whitespace-nowrap">{label}</span></Link></li>; })}</ul>
    </nav>
  );
}
/** Máy tính, vai làm việc: cột bên trái. */
export function SideNav({ items }: { items: [string, string][] }) {
  const active = useActive(items);
  return <nav aria-label="Mục chính"><ul className="grid gap-1">{items.map(([href, label]) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex h-12 items-center gap-3 rounded-xl px-3.5 font-medium text-mo hover:bg-nen aria-[current=page]:bg-non aria-[current=page]:text-la-dam"><I className="size-5" aria-hidden="true" />{label}</Link></li>; })}</ul></nav>;
}
/** Máy tính, vai gia đình và website: hàng ngang. */
export function TopNav({ items }: { items: [string, string][] }) {
  const active = useActive(items);
  return <nav aria-label="Mục chính" className="hidden lg:block"><ul className="flex gap-1">{items.map(([href, label]) => <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex h-11 items-center rounded-lg px-3.5 font-medium text-mo hover:text-muc aria-[current=page]:text-la-dam aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8">{label}</Link></li>)}</ul></nav>;
}
