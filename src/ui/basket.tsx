"use client";
import { useState } from "react";
import { placeOrder } from "@/app/hanh-dong";
import { ngay, soKg, tien } from "@/domain/dates";
import type { Offer } from "@/services/market";
import { CropArt } from "./crop-art";
import { ActionForm, Submit } from "./form";

const r1 = (n: number) => Math.round(n * 10) / 10;
export function Stepper({ value, max, onChange, label, step = 0.5 }: { value: number; max: number; onChange: (n: number) => void; label: string; step?: number }) {
  return (
    <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`Số kg ${label}`}>
      <button type="button" className="nut nut-vien w-13 shrink-0 px-0 text-2xl" aria-label={`Bớt ${label}`} disabled={value <= 0} onClick={() => onChange(r1(Math.max(0, value - step)))}>−</button>
      <output className="w-17 text-center text-lg font-bold">{soKg(value)}</output>
      <button type="button" className="nut w-13 shrink-0 px-0 text-2xl" aria-label={`Thêm ${label}`} disabled={value >= max} onClick={() => onChange(r1(Math.min(max, value + step)))}>+</button>
    </div>
  );
}
/** Các sạp rau của một đợt và giỏ đang chọn. */
export function Basket({ roundId, offers, initial = {}, dishes = [], suggested = [], onlyPicked = false }: { roundId: string; offers: Offer[]; initial?: Record<string, number>; dishes?: string[]; suggested?: string[]; onlyPicked?: boolean }) {
  const [kg, setKg] = useState<Record<string, number>>(initial), picked = offers.filter((o) => (kg[o.cropId] ?? 0) > 0), total = picked.reduce((s, o) => s + kg[o.cropId] * o.pricePerKg, 0), list = onlyPicked ? offers.filter((o) => initial[o.cropId]) : offers;
  return (
    <ActionForm action={placeOrder} hidden={{ round: roundId }}>
      {dishes.map((d) => <input key={d} type="hidden" name="dish" value={d} />)}{suggested.map((d) => <input key={d} type="hidden" name="suggested" value={d} />)}
      <ul className="grid gap-3 md:grid-cols-2">{list.map((o) => {
        const max = Math.floor(o.leftKg * 10 + 1e-9) / 10;
        return (
          <li key={o.cropId} className="the flex flex-wrap items-center gap-x-3 gap-y-2 overflow-hidden">
            <div className="-my-2 -ml-2 grid size-26 shrink-0 place-items-center rounded-2xl bg-non"><CropArt id={o.cropId} className="size-24" /></div>
            <div className="min-w-32 flex-1"><h3>{o.name}</h3><p className="bia my-1">{tien(o.pricePerKg)}/kg</p><p className="phu">{max > 0 ? `Còn ${soKg(max)}` : "Hết chỗ đặt"}</p></div>
            <div className="flex w-full items-center justify-between gap-2"><p className="phu leading-snug">{o.cooperatives.join(", ")}<br />Hái được {ngay(o.from)}–{ngay(o.to)}</p>{max > 0 && <Stepper label={o.name.toLowerCase()} value={kg[o.cropId] ?? 0} max={max} step={onlyPicked ? 0.1 : 0.5} onChange={(n) => setKg({ ...kg, [o.cropId]: n })} />}</div>
            {(kg[o.cropId] ?? 0) > 0 && <input type="hidden" name={`kg:${o.cropId}`} value={kg[o.cropId]} />}
          </li>
        );
      })}</ul>
      {picked.length > 0 && <div className="sticky bottom-19 z-10 mt-3 flex items-center gap-3 rounded-2xl bg-la-dam p-3 text-white shadow-lg md:bottom-3"><p className="flex-1 leading-tight"><span className="text-sm">{picked.map((o) => `${soKg(kg[o.cropId])} ${o.name.toLowerCase()}`).join(", ")}</span><b className="block text-xl">{tien(total)}</b></p><Submit className="nut nut-nghe shrink-0">Đặt trước</Submit></div>}
    </ActionForm>
  );
}
