import type { ReactNode } from "react";
import { Photo } from "./photo";
import { Site } from "./site";
/** Khung của trang đăng nhập và đăng ký: ảnh chợ bên trái, biểu mẫu bên phải. */
export const CuaVao = ({ children }: { children: ReactNode }) => (
  <Site><div className="gan-la"><div className="khung grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_580px] lg:gap-12 lg:py-14">
    <aside className="relative isolate hidden overflow-clip rounded-[2rem] text-white lg:flex lg:max-h-[720px] lg:min-h-[600px] lg:flex-col lg:justify-end lg:p-10"><Photo id="cho" decorative priority className="hero-anh !absolute inset-0 -z-10 size-full" sizes="600px" /><span className="absolute inset-0 -z-10 bg-linear-to-t from-[#06200f] via-[#06200f]/40 to-transparent" /><p className="font-dau text-5xl leading-none font-black">Đặt hôm nay, vườn hái cho nhà mình</p><p className="mt-4 text-lg text-white/90">Theo dõi đơn từng bước, xem rau hái ở luống nào, mua lại đơn cũ chỉ một chạm.</p></aside>
    <div className="self-center rounded-[2rem] bg-white p-5 ring-1 ring-vien sm:p-9">{children}</div></div></div></Site>
);
