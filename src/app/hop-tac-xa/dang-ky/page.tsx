import { BadgeCheck, CalendarDays, HandCoins, ScanText } from "lucide-react";
import { getSite } from "@/services/site";
import { DangKyHtx } from "@/ui/dang-ky-htx";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
export const metadata = { title: "HTX đăng ký tham gia" };
const LOI = [[ScanText, "Chụp giấy, máy điền giúp"], [CalendarDays, "Biết trước hái bao nhiêu kg"], [HandCoins, "Khách trả tiền trước giờ khóa đơn"], [BadgeCheck, "Trang riêng kể chuyện vườn"]] as const;
export default async function Page() {
  const s = await getSite();
  return (
    <Site><div className="gan-la"><div className="khung grid gap-8 py-8 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-14 lg:py-16">
      <aside className="relative isolate flex min-h-72 flex-col justify-end overflow-clip rounded-[2rem] p-6 text-white lg:sticky lg:top-24 lg:min-h-[620px] lg:self-start lg:p-8"><Photo id="nongdan" decorative priority className="!absolute inset-0 -z-10 size-full" sizes="(min-width: 1024px) 400px, 100vw" /><span className="absolute inset-0 -z-10 bg-linear-to-t from-[#06200f] via-[#06200f]/60 to-transparent" /><h1 className="text-[clamp(2.4rem,1.8rem+2vw,3.4rem)] leading-none font-black">Đưa rau vườn mình lên Chợ Luống</h1><ul className="mt-5 grid gap-2.5">{LOI.map(([I, t]) => <li key={t} className="flex items-center gap-3"><I className="size-5 shrink-0 text-ma" aria-hidden="true" />{t}</li>)}</ul></aside>
      <div className="self-start rounded-[2rem] bg-white p-5 ring-1 ring-vien sm:p-9"><DangKyHtx crops={s.crops.map((c) => ({ id: c.id, name: c.name, photo: c.photo }))} /></div></div></div></Site>
  );
}
