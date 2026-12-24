"use client";
import { useState } from "react";
import { savePlan } from "@/app/hanh-dong";
import { tien } from "@/domain/dates";
import { Stepper } from "./basket";
import { CropArt } from "./crop-art";
import { ActionForm, Submit } from "./form";
export function PlanForm({ crops, init }: { crops: { id: string; name: string; price: number }[]; init: Record<string, number> }) {
  const [kg, setKg] = useState(init), total = crops.reduce((s, c) => s + (kg[c.id] ?? 0) * c.price, 0);
  return <ActionForm action={savePlan}><ul className="the divide-y divide-vien py-1">{crops.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 py-3"><CropArt id={c.id} className="size-14" /><span className="min-w-24 flex-1 font-semibold">{c.name}<span className="phu block font-normal">{tien(c.price)}/kg</span></span><Stepper label={c.name.toLowerCase()} value={kg[c.id] ?? 0} max={20} onChange={(n) => setKg({ ...kg, [c.id]: n })} />{(kg[c.id] ?? 0) > 0 && <input type="hidden" name={`kg:${c.id}`} value={kg[c.id]} />}</li>)}</ul><p className="my-3 text-lg font-bold">Khoảng {tien(total)} mỗi tuần</p><Submit disabled={total <= 0}>Lưu gói tuần</Submit></ActionForm>;
}
