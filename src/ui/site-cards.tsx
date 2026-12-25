import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ANH } from "@/config/anh";
import { ngay, soKg, tien } from "@/domain/dates";
import { ACT_LABEL } from "@/domain/recipe";
import type { SiteCrop, SiteDish } from "@/services/site";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

/** `top` = số kg của loại còn nhiều nhất, để thanh "còn lại" so được với nhau. */
export const CropCard = ({ c, big, top = 0, className = "" }: { c: SiteCrop; big?: boolean; top?: number; className?: string }) => (
  <Link href={`/rau/${c.id}`} className={`the-rau ${className}`}>
    <Photo id={c.id} photo={c.photo} decorative className="!absolute inset-0 -z-10 size-full" sizes={big ? "(min-width: 1024px) 620px, 100vw" : "(min-width: 1024px) 310px, 50vw"} /><span className="che -z-10" />
    <span className="flex h-full flex-col justify-end p-4 sm:p-6">
      <span className={`font-dau leading-none font-extrabold ${big ? "text-4xl sm:text-6xl" : "text-2xl sm:text-3xl"}`}>{c.name}</span>
      <span className={`mt-1.5 font-semibold ${big ? "text-xl" : ""}`}>{tien(c.price)}<span className="font-normal text-white/85">/kg</span></span>
      {c.now && c.now.leftKg > 0 ? <span className="mt-3 block text-sm sm:text-[15px]"><span className="mb-1.5 block">Còn {soKg(c.now.leftKg)} trên luống</span><span className="muc-con"><i style={{ width: `${Math.max(8, Math.min(100, (c.now.leftKg / (top || c.now.leftKg)) * 100))}%` }} /></span></span> : <span className="mt-2 block text-sm text-white/90 sm:text-[15px]">{c.now ? "Đợt này đã hết chỗ" : c.later ? `Dự kiến hái ${ngay(c.later.from)}` : "Chưa có lứa nào"}</span>}
      {(c.now ?? c.later) && <span className="them"><span className="overflow-clip"><span className="flex items-center justify-between gap-2 pt-3 text-sm font-semibold text-ma sm:text-base">{c.now && c.now.leftKg > 0 ? "Xem và đặt trước" : "Xem lứa này"}<ArrowUpRight className="size-5 shrink-0" aria-hidden="true" /></span></span></span>}
    </span>
  </Link>
);
export const DishTile = ({ d, crop }: { d: SiteDish; crop: string }) => (
  <Link href={`/mon/${d.id}`} className="the-mon hien group block">
    <span className="relative block overflow-clip rounded-[1.75rem]">{d.photo || ANH[d.id] ? <Photo id={d.id} photo={d.photo} decorative className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 390px, (min-width: 640px) 50vw, 100vw" /> : <DiaMon crop={d.cropId} tags={d.tags} className="aspect-[4/3] w-full" />}
      <span className="absolute top-4 left-4 z-3 rounded-full bg-white px-3 py-1 text-sm font-semibold">{d.recipe.minutes} phút</span>
      <span className="cac-buoc [@media(hover:none)]:hidden absolute inset-x-3 bottom-3 z-3 flex flex-wrap gap-x-2 rounded-2xl bg-rung px-4 py-2.5 text-[15px] font-medium text-white">{d.recipe.steps.map((s, i) => <span key={i}>{ACT_LABEL[s.act]}{i < d.recipe.steps.length - 1 && <span className="ml-2 text-ma">›</span>}</span>)}</span></span>
    <span className="mt-4 flex items-start justify-between gap-3"><h3 className="font-dau text-2xl leading-tight font-extrabold group-hover:text-la">{d.name}</h3><ArrowUpRight className="mt-0.5 size-6 shrink-0 text-la transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden="true" /></span><span className="phu block">{d.intro}</span><span className="mt-1 block text-[15px]">{crop} {d.grams} g mỗi người, {d.recipe.steps.length} bước</span>
  </Link>
);
