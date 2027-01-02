"use client";
/** Chọn món: thẻ gọn, chạm để chọn, lọc theo thời gian và kiểu ăn, đổi số người; thanh dưới cộng sẵn rau rồi cho vào giỏ. */
import { Check, ChefHat, Clock, ShoppingBasket, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { soKg, tien } from "@/domain/dates";
import { basketFromDishes } from "@/domain/dishes";
import { SoNguoi } from "./bep";
import { bayVaoGio, khoa, maxOf, moGio, r1, useGio, type Hang } from "./gio";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

export interface DishCard { id: string; photo: string | null; hasPhoto: boolean; name: string; intro: string; cropId: string; cropName: string; /** Gam cho một người. */ grams: number; tags: string[]; minutes: number; selfPrep: string[]; suggested: boolean; why: string | null }
export function DishPicker({ dishes, hang, size: init }: { dishes: DishCard[]; hang: Hang[]; size: number }) {
  const { set, gio, addDishes } = useGio(), [on, setOn] = useState<string[]>([]), [all, setAll] = useState(false), [size, setSize] = useState(init), [quick, setQuick] = useState(false), [tag, setTag] = useState<string | null>(null);
  const tags = [...new Set(dishes.flatMap((d) => d.tags))].filter((t) => dishes.some((d) => d.tags.includes(t)) && !dishes.every((d) => d.tags.includes(t))).slice(0, 7), pool = dishes.filter((d) => (!quick || d.minutes <= 20) && (!tag || d.tags.includes(tag))), narrowed = quick || !!tag, list = narrowed || all ? pool : pool.filter((d) => d.suggested);
  const picked = dishes.filter((d) => on.includes(d.id)), need = basketFromDishes(picked.map((d) => ({ cropId: d.cropId, grams: d.grams * size }))).flatMap((n) => { const h = hang.find((x) => x.cropId === n.cropId); return h ? [{ h, want: n.kg, kg: Math.min(n.kg, maxOf(h.left)) }] : []; }), money = need.reduce((s, n) => s + n.kg * n.h.price, 0);
  const put = () => { for (const n of need) set(khoa(n.h), Math.max(gio.kg[khoa(n.h)] ?? 0, n.kg)); addDishes(on, dishes.filter((d) => d.suggested && on.includes(d.id)).map((d) => d.id)); setOn([]); setTimeout(moGio, 700); };
  return (
    <div className={picked.length ? "pb-28" : ""}>
      <div className="mb-5 flex flex-wrap items-center gap-2"><SoNguoi value={size} onChange={setSize} /><button type="button" className="kieu flex items-center gap-2" aria-pressed={quick} onClick={() => setQuick(!quick)}><Clock className="size-4" aria-hidden="true" />Dưới 20 phút</button>{tags.map((t) => <button key={t} type="button" className="kieu first-letter:uppercase" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>{t}</button>)}</div>
      <p className="sr-only" role="status">{list.length} món</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">{list.map((d) => { const yes = on.includes(d.id); return (
        <li key={d.id} data-hang className={`the-mon hien-ra relative flex overflow-clip rounded-3xl bg-white p-2 transition-shadow ${yes ? "ring-2 ring-la" : "ring-1 ring-vien hover:shadow-md"}`}>
          <button type="button" aria-pressed={yes} aria-label={`Chọn món ${d.name}`} onClick={(e) => { setOn(yes ? on.filter((x) => x !== d.id) : [...on, d.id]); if (!yes) bayVaoGio(e.currentTarget); }} className="flex flex-1 gap-3 rounded-2xl text-left"><span className="relative shrink-0">{d.photo || d.hasPhoto ? <Photo id={d.id} photo={d.photo} decorative className="h-full min-h-30 w-28 rounded-2xl" sizes="112px" /> : <DiaMon crop={d.cropId} tags={d.tags} className="h-full min-h-30 w-28 rounded-2xl" />}<span className={`absolute top-2 left-2 grid size-7 place-items-center rounded-full ring-2 ring-white transition-colors ${yes ? "bg-la text-white" : "bg-white/90 text-transparent"}`}><Check key={String(yes)} className="nay size-4.5" aria-hidden="true" /></span></span>
            <span className="flex flex-1 flex-col py-1.5 pr-1"><b className="text-[17px] leading-snug font-semibold">{d.name}</b><span className="phu mt-0.5 text-sm">{d.minutes} phút, {soKg(Math.ceil((d.grams * size) / 100) / 10)} {d.cropName.toLowerCase()}</span>{d.why && <span className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-la"><Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{d.why}</span>}</span></button>
          <Link href={`/mon/${d.id}?nguoi=${size}`} aria-label={`Cách nấu ${d.name}`} className="nhun grid size-11 shrink-0 place-items-center self-end rounded-full bg-non text-la"><ChefHat className="size-5" aria-hidden="true" /></Link>
        </li>); })}</ul>
      {!list.length && <p className="rounded-3xl bg-white p-8 text-center ring-1 ring-vien">Không có món nào khớp. Bỏ bớt bộ lọc nhé.</p>}
      {!narrowed && pool.length > list.length + (all ? 1 : 0) && <button type="button" className="nut nut-vien mt-5" onClick={() => setAll(true)}>Xem thêm {pool.length - list.length} món hợp nhà mình</button>}{!narrowed && all && <button type="button" className="nut nut-vien mt-5" onClick={() => setAll(false)}>Chỉ xem món gợi ý</button>}
      {picked.length > 0 && <div className="thanh-gio fixed inset-x-3 bottom-[calc(6.4rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-3xl rounded-3xl bg-rung p-3 text-white shadow-2xl lg:bottom-6"><div className="flex items-center gap-3 pl-2"><p className="flex-1 leading-tight"><b>{picked.length} món cho {size} người</b><span className="mt-0.5 block text-sm text-white/85">{need.map((n) => `${soKg(n.kg)} ${n.h.name.toLowerCase()}${n.kg < n.want ? " (chỉ còn vậy)" : ""}`).join(", ")}</span></p><button type="button" className="nut nut-ma shrink-0 rounded-full" onClick={put}><ShoppingBasket className="size-5" aria-hidden="true" /><span className="max-sm:hidden">Cho vào giỏ, </span><span key={money} className="so-lat tabular-nums">{tien(r1(money))}</span></button></div></div>}
    </div>
  );
}
