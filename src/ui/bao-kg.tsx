"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { reportHarvest } from "@/app/hanh-dong";
import { soKg, ThuNgay } from "@/domain/dates";
import { ActionForm, Submit } from "./form";
import { Stepper } from "./gio";
import { LuoiSo } from "./o-so";
import { CropPhoto } from "./photo";
export interface CanHai { roundId: string; batchId: string; on: string; kg: number; crop: string; cropId: string; plot: string; reported: number | null }
/** Báo số kg đã hái: đủ thì một chạm, hụt thì chỉnh rồi gửi. */
export function BaoKg({ h, today }: { h: CanHai; today: string }) {
  const [edit, setEdit] = useState(false), [kg, setKg] = useState(h.reported ?? h.kg), due = h.on <= today, ids = { round: h.roundId, batch: h.batchId };
  return (
    <li className="the-so"><div className="flex items-center gap-4"><CropPhoto id={h.cropId} className="size-16" /><div className="flex-1"><p className="text-lg leading-snug font-semibold">{h.crop}</p><p className="phu">{h.plot}</p></div>{h.reported !== null && <span className={`chip ${h.reported < h.kg ? "chip-ot" : ""}`}><Check className="mr-1 size-4" aria-hidden="true" />Đã báo {soKg(h.reported)}</span>}</div><LuoiSo className="mt-4" so={[["Ngày hái", ThuNgay(h.on)], ["Cần hái", soKg(h.kg), "la"]]} />
      {!due ? <p className="phu mt-3">Tới ngày hái thì báo số kg ở đây.</p> : edit ? <div className="hien-ra mt-4 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center"><Stepper label="đã hái" value={kg} max={h.kg} step={0.5} onChange={setKg} /><ActionForm action={reportHarvest} hidden={{ ...ids, kg }} onDone={() => setEdit(false)}><Submit>Báo {soKg(kg)}</Submit></ActionForm></div>
        : <div className="mt-4 grid gap-2 sm:grid-cols-2">{h.reported === null && <ActionForm action={reportHarvest} hidden={{ ...ids, kg: h.kg }}><Submit>Đã hái đủ {soKg(h.kg)}</Submit></ActionForm>}<button type="button" className="nut nut-vien" onClick={() => setEdit(true)}>{h.reported === null ? "Hái được ít hơn" : "Báo lại số khác"}</button></div>}</li>
  );
}
