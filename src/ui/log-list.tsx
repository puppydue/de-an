import type { FarmLog } from "@/data/types";
import { ngay, soKg } from "@/domain/dates";
import { LOG_LABEL } from "@/services/farm";
import { Empty } from "./shell";
export function LogList({ logs, title }: { logs: FarmLog[]; title?: (l: FarmLog) => string }) {
  if (!logs.length) return <Empty>Chưa ghi việc nào.</Empty>;
  return (
    <ul className="the divide-y divide-vien py-1 sm:py-1.5">
      {[...logs].sort((a, b) => b.happened_on.localeCompare(a.happened_on) || b.created_at.localeCompare(a.created_at)).map((l) => (
        <li key={l.id} className="flex gap-4 py-3.5"><span className="w-12 shrink-0 font-semibold">{ngay(l.happened_on)}</span>
          <div><p className="font-semibold">{LOG_LABEL[l.kind]}{l.kg ? <span className="ml-2 text-la">{soKg(l.kg)}</span> : null}</p>{title && <p className="phu text-sm">{title(l)}</p>}
            {l.kind === "spray" && <p className="mt-1 flex flex-wrap gap-1.5"><span className="chip chip-xam">{l.pesticide}</span><span className="chip chip-nghe">Cách ly {l.quarantine_days} ngày</span></p>}{l.note && <p className="phu">{l.note}</p>}{l.source === "voice" && <p className="phu">Ghi bằng giọng nói</p>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.photo && <img src={l.photo.startsWith("data:") ? l.photo : `/api/anh/${l.photo}`} loading="lazy" alt="Ảnh chụp lứa rau" className="mt-2 max-h-56 rounded-lg" />}</div></li>
      ))}
    </ul>
  );
}
