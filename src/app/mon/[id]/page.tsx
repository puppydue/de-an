import { Clock, Gauge } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ANH } from "@/config/anh";
import { currentUser } from "@/services/session";
import { getSite } from "@/services/site";
import { HuongDanNau } from "@/ui/bep";
import { DiaMon } from "@/ui/luong";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { DishTile } from "@/ui/site-cards";
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ nguoi?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { id } = await params, d = (await getSite()).dishes.find((x) => x.id === id); return { title: d ? `Cách nấu ${d.name.toLowerCase()}` : "Món ăn", description: d?.intro }; }
export default async function Page({ params, searchParams }: P) {
  const { id } = await params, { nguoi } = await searchParams, s = await getSite(), d = s.dishes.find((x) => x.id === id), u = await currentUser();
  if (!d) notFound();
  const c = s.crops.find((x) => x.id === d.cropId)!, n = Math.round(Number(nguoi)), people = n >= 1 && n <= 12 ? n : 4, more = s.dishes.filter((x) => x.cropId === d.cropId && x.id !== d.id).slice(0, 3);
  return (
    <Site><section className="bg-rung text-white"><div className="khung grid gap-7 py-7 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-14"><ViewTransition name={`mon-${d.id}`} share="anh-di"><div className="overflow-clip rounded-[2rem] lg:order-2">{d.photo || ANH[d.id] ? <Photo id={d.id} photo={d.photo} priority className="aspect-[4/3] w-full rounded-[2rem]" sizes="(min-width: 1024px) 600px, 100vw" /> : <DiaMon crop={d.cropId} tags={d.tags} className="aspect-[4/3] w-full rounded-[2rem]" />}</div></ViewTransition>
      <div><nav aria-label="Đường dẫn"><Link href="/mon" className="inline-flex min-h-11 items-center text-white/85 lien-sang hover:text-white">Tất cả các món</Link></nav><h1 className="mt-1 text-[clamp(2.7rem,1.8rem+3.6vw,5rem)] leading-[1.08] font-black">{d.name}</h1><p className="mt-4 text-xl text-white/90">{d.intro}</p>
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-lg"><li className="flex items-center gap-2"><Clock className="size-5 text-ma" aria-hidden="true" />{d.recipe.minutes} phút</li><li className="flex items-center gap-2"><Gauge className="size-5 text-ma" aria-hidden="true" />{d.recipe.level}</li></ul>
        {d.allergens.length > 0 && <p className="mt-4">Có thể gây dị ứng: {d.allergens.join(", ")}.</p>}
        <Link href={u?.role === "household" ? "/cho/mon" : `/rau/${c.id}`} className="nut nut-mo mt-7">{c.now && c.now.leftKg > 0 ? `Đặt ${c.name.toLowerCase()} cho món này` : `Xem ${c.name.toLowerCase()} trên chợ`}</Link></div></div></section>
      <div className="khung py-12 lg:py-20"><HuongDanNau dish={{ id: d.id, photo: d.photo, cropPhoto: c.photo, name: d.name, crop: d.cropId, cropName: c.name, grams: d.grams, selfPrep: d.selfPrep }} recipe={d.recipe} people={people} />
        <p className="phu mt-10 max-w-prose">{d.recipe.generic ? "Món này chưa có công thức riêng, đây là cách nấu chung theo kiểu món." : "Công thức gợi ý, chưa nấu thử."} Lượng và số phút là giả định, bạn chỉnh theo bếp và khẩu vị nhà mình.</p>
        {more.length > 0 && <section className="mt-16"><h2 className="tieu-de mb-7">Nấu món khác với {c.name.toLowerCase()}</h2><div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <DishTile key={x.id} d={x} crop={c.name} />)}</div></section>}</div></Site>
  );
}
