"use client";
import { ArrowLeft, BadgeCheck, BadgePlus, LandPlot, Search, BookOpen, Bot, CalendarRange, ChartColumn, ClipboardList, Cog, CookingPot, FileClock, HeartHandshake, House, LayoutDashboard, LayoutGrid, Megaphone, MessageCircleQuestion, MessageSquareWarning, Mic, Newspaper, NotebookPen, Phone, Receipt, Salad, Scale, ServerCog, Settings, ShoppingBasket, Sprout, Store, Tag, Users, Wallet, Warehouse, Truck, Plug, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { anhTrang, moiTrang, mucCha, theCua, THUOC, type Muc } from "./muc";
import type { Role } from "@/data/types";
import { Photo } from "./photo";
const ICON: Record<string, LucideIcon> = {
  "/nong-ho": LayoutDashboard, "/nong-ho/mua-vu": Sprout, "/nong-ho/ban-tin": Newspaper, "/nong-ho/noi": Mic, "/nong-ho/gieo": BadgePlus, "/nong-ho/nhat-ky": NotebookPen, "/nong-ho/thu-chi": Wallet, "/nong-ho/ban-hang": Store, "/nong-ho/danh-ba": Phone, "/nong-ho/vu-mau": BookOpen, "/nong-ho/luong": LandPlot, "/htx/gioi-thieu": BadgeCheck, "/cho/thuc-don": CookingPot,
  "/htx": LayoutDashboard, "/htx/lua": Sprout, "/htx/phieu": ClipboardList, "/htx/cuu-rau": HeartHandshake, "/htx/gieo": CalendarRange, "/htx/so-lieu": ChartColumn, "/htx/da-hua": Store, "/htx/rau": NotebookPen, "/htx/nong-ho": Users, "/htx/tien": Wallet, "/htx/hoi-dap": MessageCircleQuestion, "/htx/ban-tin": Newspaper, "/htx/tu-dong": Cog, "/htx/thay-doi": FileClock,
  "/cho": ShoppingBasket, "/cho/mon": CookingPot, "/cho/don": Receipt, "/cho/goi-tuan": CalendarRange, "/cho/nha-minh": House,
  "/dieu-phoi": LayoutDashboard, "/dieu-phoi/dot": ClipboardList, "/dieu-phoi/cuu-rau": HeartHandshake, "/dieu-phoi/so-sanh": Scale, "/dieu-phoi/so-lieu": ChartColumn, "/dieu-phoi/thay-doi": FileClock, "/dieu-phoi/tien": Wallet, "/dieu-phoi/gop-y": MessageSquareWarning, "/dieu-phoi/hoi-dap": MessageCircleQuestion, "/dieu-phoi/tiep-thi": Megaphone, "/dieu-phoi/ban-tin": Newspaper,
  "/dieu-phoi/quan-ly/htx": Warehouse, "/dieu-phoi/quan-ly/dang-ky-htx": BadgePlus, "/dieu-phoi/quan-ly/rau": Tag, "/dieu-phoi/quan-ly/mon": Salad, "/dieu-phoi/quan-ly/nguoi-dung": Users, "/dieu-phoi/quan-ly/cai-dat": Settings, "/dieu-phoi/quan-ly/tro-ly": Bot, "/dieu-phoi/quan-ly/may-chu": ServerCog, "/dieu-phoi/giao": Truck, "/dieu-phoi/quan-ly/ket-noi": Plug,
};
/** Từ khóa để tìm mục, gồm cả cách người ta hay gọi. */
const TIM: Record<string, string> = {
  "/nong-ho": "tổng quan việc cần làm hôm nay", "/nong-ho/mua-vu": "lứa rau đang trồng phun thuốc tưới bón cách ly", "/nong-ho/ban-tin": "thời tiết giá thu mua đất tin tức gieo gì", "/nong-ho/ban-hang": "đơn khách phiếu hái báo kg", "/nong-ho/noi": "giọng nói mic", "/nong-ho/gieo": "trồng hạt giống", "/nong-ho/nhat-ky": "sổ tay", "/nong-ho/luong": "thêm luống đất diện tích", "/nong-ho/thu-chi": "tiền lời lỗ", "/nong-ho/danh-ba": "số điện thoại mua vật tư", "/nong-ho/vu-mau": "xem ví dụ",
  "/htx": "bảng số việc cần làm", "/htx/phieu": "hái gom rau số kg", "/htx/lua": "dự báo ngày hái sản lượng", "/htx/gieo": "duyệt gieo luống tuần tới", "/htx/cuu-rau": "rau dư chưa ai đặt khách sỉ", "/htx/da-hua": "khách sỉ quán ăn bếp ăn", "/htx/hoi-dap": "câu hỏi trả lời", "/htx/tien": "doanh thu thanh toán", "/htx/nong-ho": "thêm hộ mật khẩu diện tích", "/htx/rau": "dễ hỏng nhập excel csv chỉnh ngày hái", "/htx/ban-tin": "thời tiết giá thu mua chợ đầu mối", "/htx/gioi-thieu": "logo chứng nhận vietgap ảnh vườn địa chỉ", "/htx/tu-dong": "tự động bật tắt", "/htx/so-lieu": "báo cáo thống kê", "/htx/thay-doi": "nhật ký ai sửa",
  "/dieu-phoi": "bảng số việc cần làm", "/dieu-phoi/dot": "mở đợt khóa đơn khớp giao tem qr", "/dieu-phoi/tien": "hoàn tiền trả htx chuyển khoản", "/dieu-phoi/tiep-thi": "tin nhắn email quảng cáo", "/dieu-phoi/gop-y": "khiếu nại rau hỏng", "/dieu-phoi/hoi-dap": "câu hỏi", "/dieu-phoi/cuu-rau": "rau dư", "/dieu-phoi/quan-ly/htx": "nông hộ luống logo", "/dieu-phoi/quan-ly/dang-ky-htx": "hồ sơ duyệt", "/dieu-phoi/quan-ly/rau": "giá bán mùa gieo", "/dieu-phoi/quan-ly/mon": "món ăn công thức", "/dieu-phoi/ban-tin": "thời tiết giá thu mua chợ đầu mối", "/dieu-phoi/so-lieu": "báo cáo thống kê", "/dieu-phoi/so-sanh": "khớp chung bán riêng", "/dieu-phoi/thay-doi": "nhật ký ai sửa", "/dieu-phoi/quan-ly/may-chu": "tự động hóa sao lưu lịch chạy", "/dieu-phoi/quan-ly/tro-ly": "ai claude chi phí", "/dieu-phoi/quan-ly/nguoi-dung": "tài khoản mật khẩu khóa", "/dieu-phoi/quan-ly/cai-dat": "phí sàn phí giao hàng khung giờ mở đợt nguồn tin", "/dieu-phoi/giao": "ship người giao tài xế ahamove theo dõi bản đồ", "/dieu-phoi/quan-ly/ket-noi": "ngân hàng sepay email khóa api ai ahamove zalo n8n",
};
const khongDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
/** Gõ vài chữ, có dấu hay không đều được, là ra mục cần tìm. */
function TimMuc({ all }: { all: Muc[] }) {
  const [q, setQ] = useState(""), words = khongDau(q).split(/\s+/).filter(Boolean), hit = words.length ? all.filter(([h, l]) => { const t = khongDau(`${l} ${TIM[h] ?? ""}`); return words.every((w) => t.includes(w)); }).slice(0, 7) : [];
  return (
    <div role="search" className="relative mb-3"><Search className="pointer-events-none absolute top-3.5 left-3.5 size-4.5 text-mo" aria-hidden="true" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }} aria-label="Tìm mục" placeholder="Tìm mục, ví dụ: giá" className="o !min-h-11.5 !pl-10.5 text-[15px]" />
      {words.length > 0 && <div className="hien-ra mt-2 rounded-2xl bg-nen p-1.5" role="status">{hit.length ? <ul>{hit.map(([href, label]) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} onClick={() => setQ("")} className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium hover:bg-white"><I className="size-5 shrink-0 text-la" aria-hidden="true" />{label}</Link></li>; })}</ul> : <p className="phu px-3 py-2 text-[15px]">Không thấy mục nào. Thử chữ khác.</p>}</div>}</div>
  );
}
/** Trang con nào cũng có đường về mục cha, để không bị lạc. */
export function DuongVe() { const cha = mucCha(usePathname()); return cha && <Link href={cha[0]} className="khong-in duong-ve"><ArrowLeft className="size-4.5" aria-hidden="true" />{cha[1]}</Link>; }
/** Thẻ chuyển qua lại giữa các trang gần nhau. */
export function TheTrang() { const path = usePathname(), g = theCua(path); return g && <nav aria-label="Trang cùng mục" className="khong-in the-trang"><ul>{g.map(([h, l]) => <li key={h}><Link href={h} aria-current={h === path ? "page" : undefined}>{l}</Link></li>)}</ul></nav>; }
/** Ảnh nền đầu trang, đổi theo mục đang mở. */
export function AnhDau() { return <Photo id={anhTrang(usePathname())} decorative priority className="dau-anh !absolute" sizes="(min-width: 1024px) 900px, 100vw" />; }
const useActive = (items: Muc[]) => { const real = usePathname(), path = theCua(real)?.[0][0] ?? THUOC[real] ?? (real.startsWith("/nong-ho/lua/") ? "/nong-ho/mua-vu" : real); return [...items].sort((a, b) => b[0].length - a[0].length).find(([h]) => path === h || path.startsWith(h + "/"))?.[0]; };

/** Điện thoại: thanh dưới, như một ứng dụng. Vai làm việc có thêm nút "Thêm" mở mọi mục còn lại. */
export function BottomNav({ role, items, more }: { role: Role; items: Muc[]; more: [string, Muc[]][] }) {
  const all = [...items, ...more.flatMap(([, x]) => x)], active = useActive(all), box = useRef<HTMLDialogElement>(null), path = usePathname(), inMore = !!active && !items.some(([h]) => h === active);
  useEffect(() => { box.current?.close(); }, [path]);
  const cell = "flex h-16 w-full flex-col items-center justify-center gap-1 text-[13px] font-medium text-mo aria-[current=page]:text-la";
  return (
    <nav aria-label="Mục chính" className="khong-in fixed inset-x-0 bottom-0 z-30 border-t border-vien bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className={`mx-auto grid max-w-xl ${items.length + (more.length ? 1 : 0) === 4 ? "grid-cols-4" : "grid-cols-5"}`}>{items.map(([href, label]) => { const I = ICON[href] ?? BookOpen, on = active === href; return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={cell}><span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${on ? "bg-non" : ""}`}><I className="size-5.5" strokeWidth={on ? 2.3 : 1.8} aria-hidden="true" /></span><span className="max-w-full truncate px-0.5 whitespace-nowrap">{label === "Kế hoạch gieo" ? "Gieo" : label}</span></Link></li>; })}
        {more.length > 0 && <li><button type="button" className={cell} aria-current={inMore ? "page" : undefined} onClick={() => box.current?.showModal()}><span className={`grid h-7 w-12 place-items-center rounded-full ${inMore ? "bg-non" : ""}`}><LayoutGrid className="size-5.5" strokeWidth={1.8} aria-hidden="true" /></span>Thêm</button></li>}</ul>
      {more.length > 0 && <dialog ref={box} aria-label="Các mục khác" className="ngan-keo ngan-duoi" onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}><div className="px-5 pt-3 pb-8"><div className="flex items-center"><h2 className="flex-1">Các mục khác</h2><button type="button" aria-label="Đóng" className="grid size-11 place-items-center rounded-full hover:bg-nen" onClick={() => box.current?.close()}><X className="size-6" aria-hidden="true" /></button></div>
        <div className="mt-3"><TimMuc all={moiTrang(role)} /></div>{more.map(([g, list]) => <section key={g} className="mt-3"><h3 className="phu mb-2 text-sm">{g}</h3><ul className="grid grid-cols-3 gap-2">{list.map(([href, label]) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="grid h-full min-h-20 content-center justify-items-center gap-1.5 rounded-2xl bg-nen p-2 text-center text-sm leading-tight font-medium aria-[current=page]:bg-non aria-[current=page]:text-la-dam"><I className="size-6 text-la" aria-hidden="true" />{label}</Link></li>; })}</ul></section>)}</div></dialog>}
    </nav>
  );
}
/** Máy tính, vai làm việc: cột bên trái, chia nhóm. Tên mục luôn nằm gọn một dòng. */
export function SideNav({ role, items, more }: { role: Role; items: Muc[]; more: [string, Muc[]][] }) {
  const active = useActive([...items, ...more.flatMap(([, x]) => x)]), o = useRef<HTMLElement>(null);
  // Mục đang mở nằm khuất phía dưới thì kéo cột tới đó
  useEffect(() => { o.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" }); }, [active]);
  const row = ([href, label]: Muc) => { const I = ICON[href] ?? BookOpen; return <li key={href}><Link href={href} title={label} aria-current={active === href ? "page" : undefined} className="muc-lam"><I className="size-5 shrink-0" aria-hidden="true" /><span>{label}</span></Link></li>; };
  return <nav ref={o} aria-label="Mục chính"><TimMuc all={moiTrang(role)} /><ul>{items.map(row)}</ul>{more.map(([g, list]) => <section key={g} className="mt-5"><h2 className="nhom-lam">{g}</h2><ul>{list.map(row)}</ul></section>)}</nav>;
}
/** Máy tính, vai gia đình và website: hàng ngang. */
export function TopNav({ items }: { items: Muc[] }) {
  const active = useActive(items);
  return <nav aria-label="Mục chính" className="hidden lg:block"><ul className="flex gap-1">{items.map(([href, label]) => <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex h-10 items-center px-4 moc-gach font-medium text-mo hover:text-muc aria-[current=page]:text-la-dam">{label}</Link></li>)}</ul></nav>;
}
