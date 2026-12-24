import Link from "next/link";
import { ngay, soKg, tien } from "@/domain/dates";
import type { SiteCrop, SiteDish } from "@/services/site";
import { Photo } from "./photo";

export const CropCard = ({ c }: { c: SiteCrop }) => (
  <Link href={`/rau/${c.id}`} className="group block">
    <Photo id={c.id} photo={c.photo} className="aspect-[4/5] w-full rounded-2xl transition-opacity group-hover:opacity-90" sizes="(min-width: 1024px) 290px, 50vw" />
    <span className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{c.name}</span><span className="font-medium">{tien(c.price)}/kg</span></span>
    <span className="phu block">{c.now ? c.now.leftKg > 0 ? `Còn ${soKg(c.now.leftKg)}, đang nhận đặt` : "Đã hết trong đợt này" : c.later ? `Dự kiến hái ${ngay(c.later.from)}` : "Chưa có lứa nào"}</span>
  </Link>
);
export const DishTile = ({ d, crop }: { d: SiteDish; crop: string }) => (
  <article>
    <Photo id={d.id} photo={d.photo} fallback={d.cropId} className="aspect-[4/3] w-full rounded-2xl" sizes="(min-width: 1024px) 390px, (min-width: 640px) 50vw, 100vw" />
    <h3 className="mt-3 text-lg">{d.name}</h3><p className="phu">{d.intro}</p><p className="mt-1 text-[15px]">{crop} {d.grams} g mỗi người</p>
  </article>
);
