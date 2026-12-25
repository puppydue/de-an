import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ANH } from "@/config/anh";
import { ngay, soKg, thuNgay, tien } from "@/domain/dates";
import { currentUser } from "@/services/session";
import { getSite } from "@/services/site";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { DishTile } from "@/ui/site-cards";
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { id } = await params; return { title: (await getSite()).crops.find((c) => c.id === id)?.name ?? "Rau" }; }
export default async function Page({ params }: P) {
  const { id } = await params, s = await getSite(), c = s.crops.find((x) => x.id === id), u = await currentUser();
  if (!c) notFound();
  const o = c.now ?? c.later, dishes = s.dishes.filter((d) => d.cropId === id), facts: [string, string][] = o ? [["Hái được", `${ngay(o.from)} đến ${ngay(o.to)}`], ["Trồng tại", o.cooperatives.join(", ")], ...(c.now && s.round ? [["Giao", thuNgay(s.round.round.deliver_on)], ["Còn nhận đặt", soKg(c.now.leftKg)]] as [string, string][] : [])] : [];
  return (
    <Site><div className="khung py-6 lg:py-12"><nav aria-label="Đường dẫn"><Link href="/rau" className="inline-flex min-h-11 items-center text-mo underline underline-offset-4">Rau tuần này</Link></nav>
      <div className="mt-2 grid gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-14"><div><Photo id={id} photo={c.photo} priority className="aspect-[4/3] w-full rounded-[2rem]" sizes="(min-width: 1024px) 640px, 100vw" /><p className="phu mt-2 text-sm">{c.photo ? "Ảnh chụp thực tế." : ANH[id]?.near ? "Ảnh gần giống, chờ thay bằng ảnh chụp tại vườn." : "Ảnh minh họa."}</p></div>
        <div className="lg:py-4"><h1 className="text-[clamp(2.7rem,1.8rem+3.6vw,5rem)] leading-[.95] font-black">{c.name}</h1><p className="mt-2 text-2xl font-semibold">{tien(c.price)}<span className="text-lg font-normal text-mo">/kg</span></p>
          {o ? <dl className="mt-6 divide-y divide-vien border-y border-vien">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-mo">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl> : <p className="mt-6 text-mo">Hiện chưa có lứa nào đang trồng.</p>}
          {c.now && c.now.leftKg > 0 ? <Link href={u?.role === "household" ? "/cho" : "/dang-nhap"} className="nut mt-7 w-full sm:w-auto sm:px-10">Đặt trước</Link> : <p className="mt-6 rounded-xl bg-nen p-4">{c.now ? "Đợt này đã hết chỗ đặt." : "Chưa mở đặt cho loại rau này."}</p>}</div></div>
      {dishes.length > 0 && <section className="mt-16"><h2 className="tieu-de mb-7">Nấu với {c.name.toLowerCase()}</h2><div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{dishes.map((d) => <DishTile key={d.id} d={d} crop={c.name} />)}</div></section>}</div></Site>
  );
}
