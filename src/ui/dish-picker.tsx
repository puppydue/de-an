"use client";
import { useState } from "react";
import { basketFromDishes } from "@/domain/dishes";
import type { Offer } from "@/services/market";
import { Basket } from "./basket";
import { CropArt } from "./crop-art";

export interface DishCard { id: string; name: string; intro: string; cropId: string; cropName: string; grams: number; selfPrep: string[]; suggested: boolean; boosted: boolean }
export function DishPicker({ dishes, roundId, offers, size }: { dishes: DishCard[]; roundId: string; offers: Offer[]; size: number }) {
  const [on, setOn] = useState<string[]>([]), [all, setAll] = useState(false), picked = dishes.filter((d) => on.includes(d.id)), basket = basketFromDishes(picked), init = Object.fromEntries(basket.map((b) => [b.cropId, Math.min(b.kg, offers.find((o) => o.cropId === b.cropId)?.leftKg ?? 0)]));
  const row = (d: DishCard) => (
    <li key={d.id}><label className="chon items-start p-3"><input className="mt-1" type="checkbox" checked={on.includes(d.id)} onChange={() => setOn(on.includes(d.id) ? on.filter((x) => x !== d.id) : [...on, d.id])} />
      <span className="flex-1"><span className="font-bien block text-xl leading-tight font-normal">{d.name}</span><span className="block font-normal">{d.intro}</span><span className="mt-1 block text-[15px]">{d.cropName} {d.grams.toLocaleString("vi-VN")} g cho {size} người</span>{d.selfPrep.length > 0 && <span className="phu block font-normal">Bạn tự chuẩn bị: {d.selfPrep.join(", ")}</span>}{d.boosted && <span className="chip chip-nghe mt-1">Rau đang cần người đặt</span>}</span><CropArt id={d.cropId} className="size-16 shrink-0" /></label></li>
  );
  const top = dishes.filter((d) => d.suggested), rest = dishes.filter((d) => !d.suggested);
  return (
    <><ul className="grid gap-3 md:grid-cols-2">{top.map(row)}</ul>
      {rest.length > 0 && <button type="button" className="nut nut-vien mt-4 w-full" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem thêm ${rest.length} món hợp nhà mình`}</button>}{all && <ul className="mt-3 grid gap-3 md:grid-cols-2">{rest.map(row)}</ul>}
      <h2 className="mt-8 mb-2">Giỏ rau cho các món đã chọn</h2>
      {picked.length ? <Basket key={on.join()} roundId={roundId} offers={offers} initial={init} dishes={on} suggested={top.map((d) => d.id)} onlyPicked /> : <p className="phu">Chọn món ở trên, số rau sẽ tự tính theo số người.</p>}</>
  );
}
