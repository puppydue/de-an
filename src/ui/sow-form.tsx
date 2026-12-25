"use client";
import { useState } from "react";
import type { Reading } from "@/ai";
import { createBatch } from "@/app/hanh-dong";
import { ngay } from "@/domain/dates";
import { ThaAnh } from "./doc-anh";
import { CropPhoto } from "./photo";
import { ActionForm, Submit } from "./form";

export interface SowDefaults { crop?: string; plot?: string; area?: number | null; kg?: number | null; sown?: string }
export function SowForm({ crops, plots, today, init = {}, onSave }: { /** Gọi lúc bấm lưu. */ onSave?: () => void; crops: { id: string; name: string; yield: number; photo?: string | null }[]; plots: { id: string; name: string; free: number }[]; today: string; init?: SowDefaults }) {
  const free = plots.filter((p) => p.free > 0), [crop, setCrop] = useState(init.crop ?? ""), [plot, setPlot] = useState(init.plot && free.some((p) => p.id === init.plot) ? init.plot : [...free].sort((a, b) => b.free - a.free)[0]?.id ?? "");
  const seed = (r: Reading) => { if (r.kind !== "seed") return 0; if (r.draft.cropId) setCrop(r.draft.cropId); if (r.draft.variety) setVariety(r.draft.variety); return Number(!!r.draft.cropId) + Number(!!r.draft.variety); };
  const [variety, setVariety] = useState(""), [area, setArea] = useState(init.area ? String(init.area) : ""), room = free.find((p) => p.id === plot)?.free ?? 0, m2 = Number(area) || room, y = crops.find((c) => c.id === crop)?.yield;
  if (!free.length) return <p className="the">Mọi luống đều đang có rau. Hãy kết thúc một lứa đã thu hoạch xong rồi gieo tiếp.</p>;
  return (
    <ActionForm action={(prev, d) => { onSave?.(); return createBatch(prev, d); }} className="grid gap-5">
      <ThaAnh title="Chụp gói hạt giống" hint="Máy tự chọn loại rau và ghi tên giống" read="seed" onRead={seed} />
      <fieldset><legend className="nhan">Gieo rau gì?</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{crops.map((c) => <label key={c.id} className="chon flex-col justify-center p-2.5 text-center"><CropPhoto id={c.id} photo={c.photo} className="aspect-[4/3] w-full" /><span className="flex items-center gap-2"><input type="radio" name="crop" value={c.id} required checked={crop === c.id} onChange={() => setCrop(c.id)} />{c.name}</span></label>)}</div></fieldset>
      <fieldset><legend className="nhan">Luống nào?</legend><div className="grid gap-2 sm:grid-cols-3">{free.map((p) => <label key={p.id} className="chon"><input type="radio" name="plot" value={p.id} checked={plot === p.id} onChange={() => { setPlot(p.id); setArea(""); }} />{p.name}<span className="phu ml-auto text-sm font-normal">Trống {p.free} m²</span></label>)}</div></fieldset>
      <details className="the" open={!!(init.area || init.kg || (init.sown && init.sown !== today) || variety)}>
        <summary className="flex min-h-11 items-center gap-4"><span className="grid flex-1 grid-cols-3 gap-3 leading-snug">{([["Ngày gieo", init.sown && init.sown !== today ? ngay(init.sown) : "Hôm nay"], ["Diện tích", `${m2} m²`], ["Dự kiến", y ? `${Math.round(m2 * y * 10) / 10} kg` : "Chọn rau"]] as const).map(([l, v]) => <span key={l}><span className="block text-sm text-mo">{l}</span><b className="font-semibold tabular-nums">{v}</b></span>)}</span><span className="font-semibold text-la">Đổi</span></summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label><span className="nhan">Ngày gieo</span><input className="o" type="date" name="sown" defaultValue={init.sown ?? today} /></label>
          <label><span className="nhan">Diện tích (m²)</span><input className="o" type="number" inputMode="decimal" name="area" min={1} max={room} step="any" value={area} placeholder={String(room)} onChange={(e) => setArea(e.target.value)} /></label>
          <label><span className="nhan">Sản lượng dự kiến (kg)</span><input className="o" type="number" inputMode="decimal" name="kg" min={0.1} step="any" defaultValue={init.kg ?? undefined} placeholder={y ? String(Math.round(m2 * y * 10) / 10) : ""} /><span className="phu">Để trống thì tính theo năng suất giả định</span></label>
          <label><span className="nhan">Bạn đoán ngày nào hái?</span><input className="o" type="date" name="guess" /><span className="phu">Để so với máy dự báo</span></label>
          <label><span className="nhan">Giống</span><input className="o" name="variety" maxLength={80} value={variety} onChange={(e) => setVariety(e.target.value)} /></label>
        </div>
      </details>
      <Submit>Lưu lứa mới</Submit>
    </ActionForm>
  );
}
