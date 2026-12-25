import { Menu } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getDb } from "@/data";
import { currentUser, HOME } from "@/services/session";
import { getSettings } from "@/services/settings";
import { DemoBar } from "./demo-bar";
import { Logo } from "./logo";
import { HangRau } from "./luong";
import { TopNav } from "./nav";

const LINKS: [string, string][] = [["/rau", "Rau tuần này"], ["/mon", "Nấu gì"], ["/cach-hoat-dong", "Cách hoạt động"], ["/hop-tac-xa", "Hợp tác xã"]];
/** Khung của website: ai cũng xem được, không cần đăng nhập. */
export async function Site({ children }: { children: ReactNode }) {
  const u = await currentUser(), db = getDb(), demo = db.mode === "demo", { hotline } = await db.system(getSettings), go = u ? HOME[u.role] : "/dang-nhap", label = u ? "Vào trang của tôi" : demo ? "Dùng thử" : "Đăng nhập";
  return (
    <>
      <DemoBar />
      <header className="sticky top-0 z-30 border-b border-vien bg-white">
        <div className="khung flex h-16 items-center gap-6">
          <Link href="/" aria-label="Chợ Luống, về trang chủ" className="flex min-h-11 shrink-0 items-center"><Logo /></Link>
          <TopNav items={LINKS} />
          <Link href={go} className="nut ml-auto px-4 text-[15px]" style={{ minHeight: 44 }}>{label}</Link>
          <details className="group relative lg:hidden"><summary aria-label="Mở menu" className="grid size-11 list-none place-items-center rounded-lg [&::-webkit-details-marker]:hidden"><Menu className="size-6" aria-hidden="true" /></summary>
            <ul className="absolute top-13 right-0 w-64 rounded-2xl border border-vien bg-white p-2 shadow-xl">{LINKS.map(([h, l]) => <li key={h}><a href={h} className="flex min-h-12 items-center rounded-lg px-3 font-medium hover:bg-nen">{l}</a></li>)}</ul></details>
        </div>
      </header>
      <main>{children}</main>
      <HangRau className="mt-16 translate-y-px" />
      <footer className="bg-rung text-white">
        <div className="khung grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div><Logo light /><p className="mt-4 max-w-sm text-white/80">Sàn đặt trước rau an toàn, nối các hợp tác xã với gia đình ở Đà Nẵng.</p>{hotline && <p className="mt-3">Gọi chợ: <a className="font-semibold underline underline-offset-4" href={`tel:${hotline.replace(/\s/g, "")}`}>{hotline}</a></p>}</div>
          <nav aria-label="Mua rau"><p className="font-semibold">Mua rau</p><ul className="mt-2">{LINKS.map(([h, l]) => <li key={h}><Link className="flex min-h-10 items-center text-white/80 hover:text-white" href={h}>{l}</Link></li>)}</ul></nav>
          <nav aria-label="Dành cho người bán"><p className="font-semibold">Khác</p><ul className="mt-2"><li><Link className="flex min-h-10 items-center text-white/80 hover:text-white" href="/dang-nhap">Nông hộ và hợp tác xã</Link></li>{[["/hop-tac-xa/dang-ky", "HTX đăng ký tham gia"], ["/dieu-khoan", "Điều khoản mua bán"], ["/quyen-rieng-tu", "Quyền riêng tư"], ["/nguon-anh", "Nguồn ảnh"]].map(([h, l]) => <li key={h}><Link className="flex min-h-10 items-center text-white/80 hover:text-white" href={h}>{l}</Link></li>)}</ul></nav>
        </div>
        <p className="khung border-t border-white/15 py-5 text-sm text-white/75">Đề án tốt nghiệp ngành Thương mại điện tử.{demo ? " Tên người, số kg, giá và ngày hái trong bản này là giả định." : ""}</p>
      </footer>
    </>
  );
}
