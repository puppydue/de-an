"use client";
import { Camera, Droplets, Leaf, ShoppingBasket, SprayCan, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { Reading } from "@/ai";
import type { LogKind } from "@/data/types";
import { dienO, ThaAnh } from "./doc-anh";
import { ActionForm, Submit } from "./form";
import { logAction } from "./outbox";

const KINDS: [LogKind, string, LucideIcon][] = [["water", "Tưới", Droplets], ["fertilize", "Bón phân", Leaf], ["spray", "Phun thuốc", SprayCan], ["harvest", "Thu hoạch", ShoppingBasket], ["note", "Chụp, ghi chú", Camera]];
/** Hai lần bấm: chọn việc, rồi bấm Lưu. */
export function QuickLog({ batchId, today }: { batchId: string; today: string }) {
  const [kind, setKind] = useState<LogKind | null>(null), box = useRef<HTMLDivElement>(null);
  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-2 *:last:col-span-2 sm:grid-cols-3">
        {KINDS.map(([k, label, I]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(kind === k ? null : k); }} className={`nut px-2 text-[15px] ${kind === k ? "nut-chon" : "nut-vien"}`}><I className="size-5 shrink-0" aria-hidden="true" />{label}</button>)}
      </div>
      {kind && (
        <div ref={box} className="mt-3 rounded-xl bg-nen p-4">
          <ActionForm key={kind} action={logAction} hidden={{ batch: batchId, kind }} reset className="grid gap-3">
            {kind === "spray" && <><ThaAnh title="Chụp nhãn thuốc" hint="Máy đọc tên thuốc và số ngày cách ly. Không thấy rõ thì máy để trống, không đoán." read="label" onRead={(r: Reading) => (r.kind === "label" ? dienO(box.current?.querySelector("form") ?? null, { pesticide: r.draft.pesticide, quarantine: r.draft.quarantineDays }) : 0)} /><label><span className="nhan">Tên thuốc</span><input className="o" name="pesticide" required maxLength={120} /></label><label><span className="nhan">Số ngày cách ly (in trên bao bì)</span><input className="o" name="quarantine" type="number" inputMode="numeric" min={0} max={90} required /></label></>}
            {kind === "harvest" && <label><span className="nhan">Số kg hái được</span><input className="o" name="kg" type="number" inputMode="decimal" min={0.1} step={0.1} required /></label>}
            {(kind === "note" || kind === "fertilize") && <label><span className="nhan">{kind === "note" ? "Tình trạng rau" : "Loại phân (không bắt buộc)"}</span><input className="o" name="note" maxLength={300} /></label>}
            {kind === "note" && <ThaAnh name="photo" title="Chụp lứa rau" hint="Không bắt buộc" />}
            <details><summary className="flex min-h-11 items-center font-semibold">Ngày: hôm nay. Bấm để đổi</summary><input className="o mt-2" type="date" name="on" aria-label="Ngày làm" defaultValue={today} max={today} /></details>
            <Submit>Lưu</Submit>
          </ActionForm>
        </div>
      )}
    </div>
  );
}
