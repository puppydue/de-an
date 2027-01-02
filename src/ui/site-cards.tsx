import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ANH } from "@/config/anh";
import { ACT_LABEL } from "@/domain/recipe";
import type { SiteDish } from "@/services/site";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

export const DishTile = ({ d, crop }: { d: SiteDish; crop: string }) => (
  <Link href={`/mon/${d.id}`} className="the-mon hien group block">
    <span className="relative block overflow-clip rounded-[1.75rem]">{d.photo || ANH[d.id] ? <Photo id={d.id} photo={d.photo} decorative className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 390px, (min-width: 640px) 50vw, 100vw" /> : <DiaMon crop={d.cropId} tags={d.tags} className="aspect-[4/3] w-full" />}
      <span className="absolute top-4 left-4 z-3 rounded-full bg-white px-3 py-1 text-sm font-semibold">{d.recipe.minutes} phút</span>
      <span className="cac-buoc [@media(hover:none)]:hidden absolute inset-x-3 bottom-3 z-3 flex flex-wrap gap-x-2 rounded-2xl bg-rung px-4 py-2.5 text-[15px] font-medium text-white">{d.recipe.steps.map((s, i) => <span key={i}>{ACT_LABEL[s.act]}{i < d.recipe.steps.length - 1 && <span className="ml-2 text-ma">›</span>}</span>)}</span></span>
    <span className="mt-4 flex items-start justify-between gap-3"><h3 className="font-dau text-2xl leading-tight font-extrabold group-hover:text-la">{d.name}</h3><ArrowUpRight className="mt-0.5 size-6 shrink-0 text-la transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden="true" /></span><span className="phu block">{d.intro}</span><span className="mt-1 block text-[15px]">{crop} {d.grams} g mỗi người, {d.recipe.steps.length} bước</span>
  </Link>
);
