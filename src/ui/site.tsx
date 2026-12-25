import { Menu } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getDb } from "@/data";
import { currentUser, HOME } from "@/services/session";
import { getSettings } from "@/services/settings";
import { loadHang } from "@/services/shelf";
import { DauTrang } from "./dau-trang";
import { DemoBar } from "./demo-bar";
import { GioNut } from "./gio";
import { Logo } from "./logo";
import { HienDan } from "./hien";
import { TopNav } from "./nav";
import { Photo } from "./photo";

const LINKS: [string, string][] = [["/rau", "Rau tuần này"], ["/mon", "Nấu gì"], ["/cach-hoat-dong", "Cách hoạt động"], ["/hop-tac-xa", "Hợp tác xã"]];
const SHOP: [string, string][] = [["/cho", "Chợ"], ["/cho/thuc-don", "Thực đơn"], ["/cho/don", "Đơn"], ["/cho/nha-minh", "Nhà mình"]];
/** Khung của website: ai cũng xem được, không cần đăng nhập. */
export async function Site({ children, noi }: { children: ReactNode; /** Đầu trang nằm trên cảnh vườn. */ noi?: boolean }) {
  const u = await currentUser(), db = getDb(), demo = db.mode === "demo", { hotline } = await db.system(getSettings), go = u ? HOME[u.role] : "/dang-nhap", menu = u?.role === "household" ? SHOP : LINKS, shop = !u || u.role === "household", hang = shop ? await loadHang(db) : [], label = u ? "Của tôi" : demo ? "Dùng thử" : "Đăng nhập";
  return (
    <>
      <DemoBar />
      <DauTrang noi={noi}>
        <div className="khung flex h-16 items-center gap-6 max-sm:gap-3">
          <Link href="/" aria-label="Chợ Luống, về trang chủ" className="flex min-h-11 shrink-0 items-center"><Logo /></Link>
          <TopNav items={menu} />
          <span className="ml-auto" />{shop && <GioNut hang={hang} canOrder={!!u} />}<Link href={u ? go : "/dang-nhap"} className="nut -ml-3 rounded-full px-4 text-[15px] whitespace-nowrap sm:-ml-1" style={{ minHeight: 44 }}>{label}</Link>
          <details className="group relative lg:hidden"><summary aria-label="Mở menu" className="grid size-11 list-none place-items-center rounded-lg [&::-webkit-details-marker]:hidden"><Menu className="size-6" aria-hidden="true" /></summary>
            <ul className="absolute top-13 right-0 text-muc w-64 rounded-2xl border border-vien bg-white p-2 shadow-xl">{menu.map(([h, l]) => <li key={h}><a href={h} className="flex min-h-12 items-center rounded-lg px-3 font-medium hover:bg-nen">{l}</a></li>)}</ul></details>
        </div>
      </DauTrang>
      <main>{children}</main>
      <HienDan />
      <footer className="relative isolate mt-20 overflow-clip bg-rung text-white"><Photo id="luong" decorative className="!absolute inset-0 -z-10 size-full opacity-25" sizes="100vw" />
        <div className="khung grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div><Logo light /><p className="mt-4 max-w-sm text-white/90">Sàn đặt trước rau an toàn, nối các hợp tác xã với gia đình ở Đà Nẵng.</p>{hotline && <p className="mt-3">Gọi chợ: <a className="font-semibold lien-sang" href={`tel:${hotline.replace(/\s/g, "")}`}>{hotline}</a></p>}</div>
          <nav aria-label="Mua rau"><p className="font-semibold">Mua rau</p><ul className="mt-2">{LINKS.map(([h, l]) => <li key={h}><Link className="flex min-h-10 items-center text-white/90 hover:text-white" href={h}>{l}</Link></li>)}</ul></nav>
          <nav aria-label="Dành cho người bán"><p className="font-semibold">Khác</p><ul className="mt-2"><li><Link className="flex min-h-10 items-center text-white/90 hover:text-white" href="/dang-nhap">Nông hộ và hợp tác xã</Link></li>{[["/hop-tac-xa/dang-ky", "HTX đăng ký tham gia"], ["/dieu-khoan", "Điều khoản mua bán"], ["/quyen-rieng-tu", "Quyền riêng tư"], ["/nguon-anh", "Nguồn ảnh"]].map(([h, l]) => <li key={h}><Link className="flex min-h-10 items-center text-white/90 hover:text-white" href={h}>{l}</Link></li>)}</ul></nav>
        </div>
        <Link href="/" aria-hidden="true" tabIndex={-1} className="chan-chu">Chợ Luống</Link>
        <p className="khung py-5 text-sm text-white/90">Đề án tốt nghiệp ngành Thương mại điện tử.{demo ? " Tên người, số kg, giá và ngày hái trong bản này là giả định." : ""}</p>
      </footer>
    </>
  );
}
