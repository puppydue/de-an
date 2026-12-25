"use client";
import { Check, Plus, RotateCcw } from "lucide-react";
import { soKg, tien } from "@/domain/dates";
import { bayVaoGio, khoa, moGio, useGio, type Hang } from "./gio";
import { CropPhoto } from "./photo";
/** Rau nhà mình hay mua: một chạm là vào giỏ đúng số kg mọi lần. */
export function MuaLai({ items }: { items: { hang: Hang; kg: number; times: number }[] }) {
  const { gio, set } = useGio(), rest = items.filter((i) => !gio.kg[khoa(i.hang)]);
  return (
    <section aria-label="Mua lại nhanh" className="mb-9"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2>Nhà mình hay mua</h2><button type="button" className="lien-nho" onClick={() => { rest.forEach((i) => set(khoa(i.hang), i.kg)); moGio(); }}><RotateCcw className="size-4.5" aria-hidden="true" />{rest.length ? "Thêm tất cả vào giỏ" : "Mở giỏ"}</button></div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((i) => { const on = !!gio.kg[khoa(i.hang)]; return <li key={khoa(i.hang)} data-hang className="flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-vien"><CropPhoto id={i.hang.cropId} photo={i.hang.photo} className="size-16" /><span className="flex-1 leading-tight"><b className="font-semibold">{i.hang.name}</b><span className="phu block text-sm">Mọi lần {soKg(i.kg)}, {tien(i.kg * i.hang.price)}</span></span><button type="button" aria-label={on ? `${i.hang.name} đã ở trong giỏ, mở giỏ` : `Mua lại ${soKg(i.kg)} ${i.hang.name.toLowerCase()}`} className={`nhun grid size-12 place-items-center rounded-full ${on ? "bg-non text-la" : "bg-la text-white"}`} onClick={(e) => { if (on) return moGio(); bayVaoGio(e.currentTarget); set(khoa(i.hang), i.kg); }}>{on ? <Check className="nay size-5" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}</button></li>; })}</ul></section>
  );
}
