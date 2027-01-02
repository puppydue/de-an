"use client";
import { ArrowLeft, BadgeCheck, BadgePlus, LandPlot, Search, BookOpen, Bot, CalendarRange, ChartColumn, ClipboardList, Cog, CookingPot, FileClock, HeartHandshake, House, LayoutDashboard, LayoutGrid, Megaphone, MessageCircleQuestion, MessageSquareWarning, Mic, Newspaper, NotebookPen, Phone, Receipt, Salad, Scale, ServerCog, Settings, ShoppingBasket, Sprout, Store, Tag, Users, Wallet, Warehouse, Truck, Plug, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { anhTrang, moiTrang, mucCha, theCua, THUOC, type Muc } from "./muc";
import type { Role } from "@/data/types";
import { GioGiua } from "./gio";
import { KeoDong } from "./keo-dong";
import { Photo } from "./photo";
const ICON: Record<string, LucideIcon> = {
  "/nong-ho": LayoutDashboard, "/nong-ho/mua-vu": Sprout, "/nong-ho/ban-tin": Newspaper, "/nong-ho/noi": Mic, "/nong-ho/gieo": BadgePlus, "/nong-ho/nhat-ky": NotebookPen, "/nong-ho/thu-chi": Wallet, "/nong-ho/ban-hang": Store, "/nong-ho/danh-ba": Phone, "/nong-ho/vu-mau": BookOpen, "/nong-ho/luong": LandPlot, "/htx/gioi-thieu": BadgeCheck, "/cho/thuc-don": CookingPot,
  "/htx": LayoutDashboard, "/htx/lua": Sprout, "/htx/phieu": ClipboardList, "/htx/cuu-rau": HeartHandshake, "/htx/gieo": CalendarRange, "/htx/so-lieu": ChartColumn, "/htx/da-hua": Store, "/htx/rau": NotebookPen, "/htx/nong-ho": Users, "/htx/tien": Wallet, "/htx/hoi-dap": MessageCircleQuestion, "/htx/gop-y": MessageSquareWarning, "/htx/giao": Truck, "/htx/ban-tin": Newspaper, "/htx/tu-dong": Cog, "/htx/thay-doi": FileClock,
  "/rau": Sprout, "/mon": CookingPot, "/cach-hoat-dong": BookOpen, "/hop-tac-xa": Warehouse,
  "/cho": Store, "/cho/mon": CookingPot, "/cho/don": Receipt, "/cho/goi-tuan": CalendarRange, "/cho/nha-minh": House,
  "/dieu-phoi": LayoutDashboard, "/dieu-phoi/dot": ClipboardList, "/dieu-phoi/cuu-rau": HeartHandshake, "/dieu-phoi/so-sanh": Scale, "/dieu-phoi/so-lieu": ChartColumn, "/dieu-phoi/thay-doi": FileClock, "/dieu-phoi/tien": Wallet, "/dieu-phoi/gop-y": MessageSquareWarning, "/dieu-phoi/hoi-dap": MessageCircleQuestion, "/dieu-phoi/tiep-thi": Megaphone, "/dieu-phoi/ban-tin": Newspaper,
  "/dieu-phoi/quan-ly/htx": Warehouse, "/dieu-phoi/quan-ly/dang-ky-htx": BadgePlus, "/dieu-phoi/quan-ly/rau": Tag, "/dieu-phoi/quan-ly/mon": Salad, "/dieu-phoi/quan-ly/nguoi-dung": Users, "/dieu-phoi/quan-ly/cai-dat": Settings, "/dieu-phoi/quan-ly/tro-ly": Bot, "/dieu-phoi/quan-ly/may-chu": ServerCog, "/dieu-phoi/giao": Truck, "/dieu-phoi/quan-ly/ket-noi": Plug,
};
/** Từ khóa để tìm mục, gồm cả cách người ta hay gọi. */
const TIM: Record<string, string> = {
  "/nong-ho": "tổng quan việc cần làm hôm nay", "/nong-ho/mua-vu": "lứa rau đang trồng phun thuốc tưới bón cách ly", "/nong-ho/ban-tin": "thời tiết giá thu mua đất tin tức gieo gì", "/nong-ho/ban-hang": "đơn khách phiếu hái báo kg", "/nong-ho/noi": "giọng nói mic", "/nong-ho/gieo": "trồng hạt giống", "/nong-ho/nhat-ky": "sổ tay", "/nong-ho/luong": "thêm luống đất diện tích", "/nong-ho/thu-chi": "tiền lời lỗ", "/nong-ho/danh-ba": "số điện thoại mua vật tư", "/nong-ho/vu-mau": "xem ví dụ",
  "/htx": "bảng số việc cần làm", "/htx/phieu": "hái gom rau số kg", "/htx/lua": "dự báo ngày hái sản lượng", "/htx/gieo": "duyệt gieo luống tuần tới", "/htx/cuu-rau": "rau dư chưa ai đặt khách sỉ", "/htx/da-hua": "khách sỉ quán ăn bếp ăn", "/htx/hoi-dap": "câu hỏi trả lời", "/htx/tien": "doanh thu thanh toán ngân hàng tài khoản", "/htx/gop-y": "khiếu nại hoàn tiền rau hỏng", "/htx/giao": "người giao ship giỏ", "/htx/nong-ho": "thêm hộ mật khẩu diện tích", "/htx/rau": "dễ hỏng nhập excel csv chỉnh ngày hái", "/htx/ban-tin": "thời tiết giá thu mua chợ đầu mối", "/htx/gioi-thieu": "logo chứng nhận vietgap ảnh vườn địa chỉ", "/htx/tu-dong": "tự động bật tắt", "/htx/so-lieu": "báo cáo thống kê", "/htx/thay-doi": "nhật ký ai sửa",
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

/** Điện thoại, máy tính bảng: thanh nổi ở dưới. Nút giữa là việc hay làm nhất: gia đình mở giỏ, nông hộ nói để ghi. `an`: tự ẩn khi đọc xuống, hiện lại khi kéo lên. */
export function BottomNav({ role, items, more = [], gio, an }: { role: Role | null; items: Muc[]; more?: [string, Muc[]][]; gio?: boolean; an?: boolean }) {
  const noi = role === "farmer", chinh = noi ? items.slice(0, 3) : items, them: [string, Muc[]][] = noi ? [["Bán rau", items.slice(3)], ...more] : more, all = [...items, ...more.flatMap(([, x]) => x)], active = useActive(all), box = useRef<HTMLDialogElement>(null), o = useRef<HTMLElement>(null), path = usePathname(), coThem = them.length > 0, giua = gio || noi;
  const nut: ("giua" | "them" | Muc)[] = [...chinh, ...(coThem ? ["them" as const] : [])]; if (giua) nut.splice(2, 0, "giua");
  const at = nut.findIndex((x) => (x === "them" ? !!active && !chinh.some(([h]) => h === active) && !(noi && active === "/nong-ho/noi") : x !== "giua" && x[0] === active));
  useEffect(() => { box.current?.close(); o.current?.removeAttribute("data-an"); }, [path]);
  useEffect(() => { if (!an) return; let y = scrollY; const f = () => { const d = scrollY - y; if (Math.abs(d) < 9) return; o.current?.toggleAttribute("data-an", d > 0 && scrollY > 160 && scrollY + innerHeight < document.documentElement.scrollHeight - 60); y = scrollY; }; addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [an]);
  const Icon = ({ h }: { h: string }) => { const I = ICON[h] ?? BookOpen; return <I aria-hidden="true" />; };
  return (
    <nav ref={o} aria-label="Mục chính" className="khong-in dock">
      <ul style={{ gridTemplateColumns: `repeat(${nut.length}, 1fr)`, "--so": nut.length, "--vt": at } as CSSProperties}>{at >= 0 && <li aria-hidden="true" className="dock-vet"><i /></li>}{nut.map((x) => x === "giua" ? <li key="giua">{gio ? <GioGiua /> : <Link href="/nong-ho/noi" className="dock-giua" aria-current={active === "/nong-ho/noi" ? "page" : undefined}><i><Mic aria-hidden="true" /></i><span>Nói để ghi</span></Link>}</li>
        : x === "them" ? <li key="them"><button type="button" aria-current={nut[at] === "them" ? "page" : undefined} onClick={() => box.current?.showModal()}><LayoutGrid aria-hidden="true" /><span>Thêm</span></button></li>
        : <li key={x[0]}><Link href={x[0]} aria-current={active === x[0] ? "page" : undefined}><Icon h={x[0]} /><span>{x[1] === "Kế hoạch gieo" ? "Gieo" : x[1]}</span></Link></li>)}</ul>
      {coThem && role && <dialog ref={box} aria-label="Các mục khác" className="ngan-keo ngan-duoi" onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}><KeoDong box={box} /><div className="px-5 pb-8"><div className="flex items-center"><h2 className="flex-1">Các mục khác</h2><button type="button" aria-label="Đóng" className="grid size-11 place-items-center rounded-full hover:bg-nen" onClick={() => box.current?.close()}><X className="size-6" aria-hidden="true" /></button></div>
        <div className="mt-3"><TimMuc all={moiTrang(role)} /></div>{them.map(([g, list]) => <section key={g} className="mt-4"><h3 className="phu mb-2 text-sm">{g}</h3><ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">{list.map(([href, label]) => <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="o-them"><Icon h={href} />{label}</Link></li>)}</ul></section>)}</div></dialog>}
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
