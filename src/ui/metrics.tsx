import type { Metric } from "@/services/metrics";
const f = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
export function MetricList({ list }: { list: Metric[] }) {
  return <div className="grid gap-6">{[...new Set(list.map((m) => m.group))].map((g) => (
    <section key={g}><h2 className="mb-2">{g}</h2><ul className="the divide-y divide-vien py-1 sm:py-1.5">{list.filter((m) => m.group === g).map((m) => (
      <li key={m.name} className="py-3"><div className="flex items-baseline gap-3"><span className="flex-1 font-semibold">{m.name}</span><span className="so-lon text-2xl text-la">{m.value.rate === null ? "Chưa có" : `${Math.round(m.value.rate * 100)}%`}</span></div>
        <div className="my-1.5 h-3 overflow-hidden rounded-full bg-non" aria-hidden="true"><div className="h-full rounded-full bg-la" style={{ width: `${Math.round((m.value.rate ?? 0) * 100)}%` }} /></div>
        <p className="phu">{f(m.value.part)} trên {f(m.value.total)} {m.unit}. {m.note}.</p></li>))}</ul></section>))}</div>;
}
