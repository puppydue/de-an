"use client";
import { Camera, Droplets, Leaf, ShoppingBasket, SprayCan, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { addLog } from "@/app/hanh-dong";
import type { LogKind } from "@/data/types";
import { ActionForm, Submit } from "./form";

const KINDS: [LogKind, string, LucideIcon][] = [["water", "Tưới", Droplets], ["fertilize", "Bón phân", Leaf], ["spray", "Phun thuốc", SprayCan], ["harvest", "Thu hoạch", ShoppingBasket], ["note", "Chụp, ghi chú", Camera]];
/** Thu nhỏ ảnh ngay trên điện thoại để gửi nhanh và nhẹ. */
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.7, 0.5, 0.3]) { const s = c.toDataURL("image/jpeg", q); if (s.length < 550000) return s; }
  throw new Error("Ảnh quá lớn");
}
/** Hai lần bấm: chọn việc, rồi bấm Lưu. */
export function QuickLog({ batchId, today }: { batchId: string; today: string }) {
  const [kind, setKind] = useState<LogKind | null>(null), [photo, setPhoto] = useState(""), [err, setErr] = useState(""), box = useRef<HTMLDivElement>(null);
  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-2 *:last:col-span-2 sm:grid-cols-3">
        {KINDS.map(([k, label, I]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(kind === k ? null : k); setPhoto(""); setErr(""); }} className={`nut px-2 text-[15px] ${kind === k ? "nut-chon" : "nut-vien"}`}><I className="size-5 shrink-0" aria-hidden="true" />{label}</button>)}
      </div>
      {kind && (
        <div ref={box} className="mt-3 rounded-xl bg-nen p-4">
          <ActionForm key={kind} action={addLog} hidden={{ batch: batchId, kind, photo }} className="grid gap-3">
            {kind === "spray" && <><label><span className="nhan">Tên thuốc</span><input className="o" name="pesticide" required maxLength={120} /></label><label><span className="nhan">Số ngày cách ly (in trên bao bì)</span><input className="o" name="quarantine" type="number" inputMode="numeric" min={0} max={90} required /></label></>}
            {kind === "harvest" && <label><span className="nhan">Số kg hái được</span><input className="o" name="kg" type="number" inputMode="decimal" min={0.1} step={0.1} required /></label>}
            {(kind === "note" || kind === "fertilize") && <label><span className="nhan">{kind === "note" ? "Tình trạng rau" : "Loại phân (không bắt buộc)"}</span><input className="o" name="note" maxLength={300} /></label>}
            {kind === "note" && <label><span className="nhan">Ảnh (không bắt buộc)</span><input className="block w-full py-2" type="file" accept="image/*" onChange={async (e) => { setErr(""); setPhoto(""); const f = e.target.files?.[0]; if (f) try { setPhoto(await shrink(f)); } catch { setErr("Không đọc được ảnh này."); } }} />{/* eslint-disable-next-line @next/next/no-img-element */}{photo && <img src={photo} alt="Ảnh vừa chọn" className="mt-1 h-28 rounded-lg" />}{err && <span className="text-ot">{err}</span>}</label>}
            <details><summary className="min-h-8 font-semibold">Ngày: hôm nay. Bấm để đổi</summary><input className="o mt-2" type="date" name="on" aria-label="Ngày làm" defaultValue={today} max={today} /></details>
            <Submit>Lưu</Submit>
          </ActionForm>
        </div>
      )}
    </div>
  );
}
