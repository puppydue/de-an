import { CircleCheck, CircleDashed, Target } from "lucide-react";
import type { Metric } from "@/services/metrics";
const f = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
/** Mỗi chỉ số một thẻ: phần trăm lớn, thanh so với mục tiêu, và cách tính. */
export function MetricList({ list }: { list: Metric[] }) {
  return <div className="grid gap-9">{[...new Set(list.map((m) => m.group))].map((g) => (
    <section key={g}><h2 className="mb-3">{g}</h2><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.filter((m) => m.group === g).map((m) => { const r = m.value.rate, p = r === null ? 0 : Math.round(r * 100), ok = r !== null && !!m.target && r >= m.target; return (
      <li key={m.name} className="the-so flex flex-col"><p className="font-semibold">{m.name}</p><p className="so-lon mt-1 text-4xl leading-tight">{r === null ? <span className="text-2xl text-mo">Chưa có</span> : `${p}%`}</p>
        <div className="relative mt-3 mb-2 h-3" aria-hidden="true"><div className="h-full overflow-clip rounded-full bg-non"><i className="thanh-moc block h-full rounded-r bg-la" style={{ width: `${Math.min(100, p)}%` }} /></div>{m.target && <i className="absolute -inset-y-1 w-0.5 rounded bg-muc" style={{ left: `${m.target * 100}%` }} />}</div>
        {m.target && <p className="flex items-center gap-1.5 text-[15px] font-medium">{r === null ? <Target className="size-4.5" aria-hidden="true" /> : ok ? <CircleCheck className="size-4.5 text-la" aria-hidden="true" /> : <CircleDashed className="size-4.5 text-[#a05f00]" aria-hidden="true" />}Mục tiêu {Math.round(m.target * 100)}%{r === null ? "" : ok ? ", đã đạt" : ", chưa đạt"}</p>}
        <p className="phu mt-auto pt-2 text-sm">{f(m.value.part)} trên {f(m.value.total)} {m.unit}. {m.note}.</p></li>); })}</ul></section>))}</div>;
}
