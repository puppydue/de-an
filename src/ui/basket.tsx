"use client";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { placeOrder } from "@/app/hanh-dong";
import { ngay, soKg, tien } from "@/domain/dates";
import type { Offer } from "@/services/market";
import { ActionForm, Submit } from "./form";
import { CropPhoto, Photo } from "./photo";

const r1 = (n: number) => Math.round(n * 10) / 10;
export function Stepper({ value, max, onChange, label, step = 0.5 }: { value: number; max: number; onChange: (n: number) => void; label: string; step?: number }) {
  const b = "grid size-11 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-35";
  return (
    <div className="flex shrink-0 items-center justify-between gap-1 rounded-full bg-nen p-0.5" role="group" aria-label={`Số kg ${label}`}>
      <button type="button" className={`${b} bg-white ring-1 ring-vien hover:bg-non`} aria-label={`Bớt ${label}`} disabled={value <= 0} onClick={() => onChange(r1(Math.max(0, value - step)))}><Minus className="size-5" aria-hidden="true" /></button>
      <output className="min-w-14 text-center font-semibold tabular-nums">{soKg(value)}</output>
      <button type="button" className={`${b} bg-la text-white hover:bg-la-dam`} aria-label={`Thêm ${label}`} disabled={value >= max} onClick={() => onChange(r1(Math.min(max, value + step)))}><Plus className="size-5" aria-hidden="true" /></button>
    </div>
  );
}
/** Quầy rau của một đợt. Máy tính: giỏ nằm bên phải. Điện thoại: giỏ là thanh dưới màn hình. */
export function Basket({ roundId, offers, initial = {}, dishes = [], suggested = [], onlyPicked = false }: { roundId: string; offers: Offer[]; initial?: Record<string, number>; dishes?: string[]; suggested?: string[]; onlyPicked?: boolean }) {
  const [kg, setKg] = useState<Record<string, number>>(initial), picked = offers.filter((o) => (kg[o.cropId] ?? 0) > 0), total = picked.reduce((s, o) => s + kg[o.cropId] * o.pricePerKg, 0), list = onlyPicked ? offers.filter((o) => initial[o.cropId]) : offers;
  return (
    <ActionForm action={placeOrder} hidden={{ round: roundId }}>
      {dishes.map((d) => <input key={d} type="hidden" name="dish" value={d} />)}{suggested.map((d) => <input key={d} type="hidden" name="suggested" value={d} />)}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{list.map((o) => {
          const max = Math.floor(o.leftKg * 10 + 1e-9) / 10;
          return (
            <li key={o.cropId} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-vien">
              <Photo id={o.cropId} photo={o.photo} className="aspect-square w-full sm:aspect-[4/3]" sizes="(min-width: 1024px) 280px, 50vw" />
              <div className="flex flex-1 flex-col p-3 sm:p-4">
                <h3>{o.name}</h3>
                <p className="mt-0.5"><b className="text-lg font-semibold">{tien(o.pricePerKg)}</b><span className="phu">/kg</span></p>
                <p className="phu mt-1 mb-3 text-sm leading-snug">{o.cooperatives.join(", ")}<br />{max > 0 ? `Còn ${soKg(max)}` : "Hết chỗ đặt"}, hái được {ngay(o.from)}–{ngay(o.to)}</p>
                {max > 0 && <div className="mt-auto"><Stepper label={o.name.toLowerCase()} value={kg[o.cropId] ?? 0} max={max} step={onlyPicked ? 0.1 : 0.5} onChange={(n) => setKg({ ...kg, [o.cropId]: n })} /></div>}
              </div>
              {(kg[o.cropId] ?? 0) > 0 && <input type="hidden" name={`kg:${o.cropId}`} value={kg[o.cropId]} />}
            </li>
          );
        })}</ul>
        <aside aria-label="Giỏ đang chọn" className={`sticky bottom-20 z-20 mt-4 rounded-2xl bg-white p-3 shadow-[0_8px_30px_rgb(0_0_0/.14)] ring-1 ring-vien lg:top-24 lg:bottom-auto lg:mt-0 lg:block lg:p-5 lg:shadow-none ${picked.length ? "" : "hidden"}`}>
          <h2 className="hidden lg:block">Giỏ của bạn</h2>
          {picked.length ? <ul className="mt-3 hidden divide-y divide-vien lg:block">{picked.map((o) => <li key={o.cropId} className="flex items-center gap-3 py-3"><CropPhoto id={o.cropId} photo={o.photo} className="size-12" /><span className="flex-1 font-medium">{o.name}<span className="phu block font-normal">{soKg(kg[o.cropId])}</span></span><span className="tabular-nums">{tien(kg[o.cropId] * o.pricePerKg)}</span></li>)}</ul> : <p className="phu mt-2">Chưa có rau nào. Bấm dấu cộng để thêm.</p>}
          {picked.length > 0 && <div className="flex items-center gap-3 lg:mt-3 lg:block lg:border-t lg:border-vien lg:pt-4"><p className="flex-1 leading-tight lg:mb-4 lg:flex lg:items-baseline lg:justify-between"><span className="phu text-sm"><span className="lg:hidden">{picked.map((o) => `${soKg(kg[o.cropId])} ${o.name.toLowerCase()}`).join(", ")}</span><span className="hidden lg:inline">Tổng</span></span><b className="block text-xl font-bold">{tien(total)}</b></p><Submit className="nut shrink-0 lg:w-full">Đặt trước</Submit></div>}
          <p className="phu mt-3 hidden text-sm lg:block">Hủy miễn phí trước giờ khóa đơn.</p>
        </aside>
      </div>
    </ActionForm>
  );
}
