"use client";
import { ChefHat } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { basketFromDishes } from "@/domain/dishes";
import type { Offer } from "@/services/market";
import { Basket } from "./basket";
import { Photo } from "./photo";

export interface DishCard { id: string; photo: string | null; name: string; intro: string; cropId: string; cropName: string; grams: number; selfPrep: string[]; suggested: boolean; boosted: boolean }
export function DishPicker({ dishes, roundId, offers, size }: { dishes: DishCard[]; roundId: string; offers: Offer[]; size: number }) {
  const [on, setOn] = useState<string[]>([]), [all, setAll] = useState(false), picked = dishes.filter((d) => on.includes(d.id)), basket = basketFromDishes(picked), init = Object.fromEntries(basket.map((b) => [b.cropId, Math.min(b.kg, offers.find((o) => o.cropId === b.cropId)?.leftKg ?? 0)]));
  const row = (d: DishCard) => (
    <li key={d.id} className="the-mon flex flex-col overflow-clip rounded-2xl bg-white ring-1 ring-vien transition-shadow hover:shadow-md has-checked:ring-2 has-checked:ring-la">
      <label className="flex flex-1 cursor-pointer flex-row has-focus-visible:outline-3 has-focus-visible:outline-la sm:flex-col">
        <Photo id={d.id} photo={d.photo} fallback={d.cropId} className="w-32 shrink-0 sm:aspect-[4/3] sm:w-full" sizes="(min-width: 640px) 380px, 128px" />
        <span className="flex flex-1 flex-col p-3.5 sm:p-4">
          <span className="flex items-start gap-3"><span className="flex-1 text-[17px] leading-snug font-semibold">{d.name}</span><input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-la" checked={on.includes(d.id)} onChange={() => setOn(on.includes(d.id) ? on.filter((x) => x !== d.id) : [...on, d.id])} /></span>
          <span className="phu mt-1">{d.intro}</span>
          <span className="mt-2 text-[15px]"><b className="font-semibold">{d.grams.toLocaleString("vi-VN")} g {d.cropName.toLowerCase()}</b> cho {size} người</span>
          {d.selfPrep.length > 0 && <span className="phu text-sm">Tự chuẩn bị: {d.selfPrep.join(", ")}</span>}{d.boosted && <span className="chip chip-nghe mt-2 self-start">Rau đang cần người đặt</span>}
        </span>
      </label>
      <Link href={`/mon/${d.id}?nguoi=${size}`} className="flex min-h-12 items-center gap-2 border-t border-vien px-4 font-semibold text-la hover:bg-non"><ChefHat className="size-5" aria-hidden="true" />Cách nấu<span className="sr-only"> {d.name}</span></Link>
    </li>
  );
  const top = dishes.filter((d) => d.suggested), rest = dishes.filter((d) => !d.suggested);
  return (
    <><ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">{top.map(row)}</ul>
      {rest.length > 0 && <button type="button" className="nut nut-vien mt-5 w-full sm:w-auto" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem thêm ${rest.length} món hợp nhà mình`}</button>}{all && <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">{rest.map(row)}</ul>}
      <h2 className="mt-10 mb-3">Giỏ rau cho các món đã chọn</h2>
      {picked.length ? <Basket key={on.join()} roundId={roundId} offers={offers} initial={init} dishes={on} suggested={top.map((d) => d.id)} onlyPicked /> : <p className="phu">Chọn món ở trên, số rau sẽ tự tính theo số người.</p>}</>
  );
}
