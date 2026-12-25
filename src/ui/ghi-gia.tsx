"use client";
import { CalendarDays, MapPin } from "lucide-react";
import { useState } from "react";
import { addPrice } from "@/app/hanh-dong";
import { tien } from "@/domain/dates";
import { ActionForm, Submit } from "./form";
import { OHinh } from "./o-hinh";
import { CropPhoto } from "./photo";
export function GhiGia({ crops, today, first }: { crops: { id: string; name: string; photo: string | null }[]; today: string; first: string }) {
  const [crop, setCrop] = useState(first), [price, setPrice] = useState(20000);
  return <ActionForm action={addPrice} hidden={{ price }} className="grid gap-4"><fieldset className="flex gap-2 overflow-x-auto p-1"><legend className="sr-only">Loại rau</legend>{crops.map((c) => <label key={c.id} className="chon shrink-0 flex-col gap-1.5 p-2 text-center text-sm"><CropPhoto id={c.id} photo={c.photo} className="size-14" /><input type="radio" className="sr-only !size-0" name="crop" value={c.id} checked={crop === c.id} onChange={() => setCrop(c.id)} />{c.name}</label>)}</fieldset>
    <div><label className="nhan flex items-baseline justify-between" htmlFor="gia-kg"><span>Giá một kg</span><b className="text-2xl tabular-nums">{tien(price)}</b></label><input id="gia-kg" type="range" min={5000} max={80000} step={1000} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="h-11 w-full accent-la" /></div>
    <div className="grid gap-4 sm:grid-cols-2"><OHinh Icon={MapPin} label="Thấy ở đâu"><input className="o" name="place" required maxLength={80} placeholder="Chợ Túy Loan" /></OHinh><OHinh Icon={CalendarDays} label="Ngày"><input className="o" name="on" type="date" defaultValue={today} max={today} /></OHinh></div><Submit className="nut">Ghi giá này</Submit></ActionForm>;
}
