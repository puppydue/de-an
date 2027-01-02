import { CircleCheck, CircleDashed, Target } from "lucide-react";
import type { Metric } from "@/services/metrics";
const f = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
/** Mỗi chỉ số một thẻ: phần trăm lớn, thanh so với mục tiêu, và cách tính. */
export function MetricList({ list }: { list: Metric[] }) {
  return <div className="grid gap-9">{[...new Set(list.map((m) => m.group))].map((g) => (
    <section key={g}><h2 className="mb-3">{g}</h2><ul className="grid gap-2.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.filter((m) => m.group === g).map((m) => { const r = m.value.rate, p = r === null ? 0 : Math.round(r * 100), ok = r !== null && !!m.target && r >= m.target; return (
      <li key={m.name} className="the-so flex flex-col max-sm:!py-3.5"><div className="max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-4"><p className="leading-snug font-semibold">{m.name}</p><p className="so-lon text-[1.75rem] leading-tight sm:mt-1 sm:text-4xl">{r === null ? <span className="text-lg whitespace-nowrap text-mo sm:text-2xl">Chưa có</span> : `${p}%`}</p></div>
        <div className="relative mt-2.5 mb-2 h-2.5 sm:mt-3 sm:h-3" aria-hidden="true"><div className="h-full overflow-clip rounded-full bg-non"><i className="thanh-moc block h-full rounded-r bg-la" style={{ width: `${Math.min(100, p)}%` }} /></div>{m.target && <i className="absolute -inset-y-1 w-0.5 rounded bg-muc" style={{ left: `${m.target * 100}%` }} />}</div>
        {m.target && <p className="flex items-center gap-1.5 text-[15px] font-medium">{r === null ? <Target className="size-4.5" aria-hidden="true" /> : ok ? <CircleCheck className="size-4.5 text-la" aria-hidden="true" /> : <CircleDashed className="size-4.5 text-[#a05f00]" aria-hidden="true" />}Mục tiêu {Math.round(m.target * 100)}%{r === null ? "" : ok ? ", đã đạt" : ", chưa đạt"}</p>}
        <p className="phu mt-auto pt-2 text-sm">{f(m.value.part)} trên {f(m.value.total)} {m.unit}. {m.note}.</p></li>); })}</ul></section>))}</div>;
}
