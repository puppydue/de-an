import { CloudRain, CloudSun, Droplets, Sprout, Sun, ThermometerSun, TriangleAlert, Wind } from "lucide-react";
import type { FieldNote } from "@/domain/bulletin";
import { gioNgay, thuNgay, ThuNgay } from "@/domain/dates";
import type { AheadDay } from "@/services/weather";
type Sky = { at: string; now: { temp: number; humidity: number; rain: number; wind: number } | null; days: AheadDay[] };
const Hinh = ({ d, className }: { d: AheadDay; className: string }) => { const I = d.rain >= 5 ? CloudRain : d.rain >= 1 ? CloudSun : Sun; return <I className={`${className} ${d.rain >= 5 ? "text-[#9fd0ff]" : "text-[#ffd95a]"}`} aria-hidden="true" />; };
const so = (n: number | null | undefined, unit: string) => (n === null || n === undefined ? "Chưa có" : `${Math.round(n)}${unit}`);
/** Thời tiết: hôm nay to rõ, bảy ngày tới, và mỗi thời tiết nên ra vườn xem gì. */
export function Weather({ sky, notes, full }: { sky: Sky | null; notes: FieldNote[]; full?: boolean }) {
  if (!sky?.days.length) return <section className="the-so"><h2>Thời tiết</h2><p className="phu mt-1">Chưa lấy được dự báo. Máy sẽ thử lại trong ít phút.</p></section>;
  const t = sky.days[0], n = sky.now, lo = Math.min(...sky.days.map((d) => d.tmin)), hi = Math.max(...sky.days.map((d) => d.tmax)), pos = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  return (
    <section aria-label="Thời tiết" className="overflow-clip rounded-3xl bg-white ring-1 ring-vien">
      <div className="relative isolate overflow-clip bg-linear-to-br from-[#0f5273] to-[#0d3b26] p-5 text-white sm:p-6"><span className="mat-troi-mo" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4"><div><p className="text-white/85">Đà Nẵng, {thuNgay(t.date)}</p><p className="font-dau text-6xl leading-none font-black tabular-nums">{Math.round(n?.temp ?? t.tmax)}°</p><p className="mt-1.5 text-white/90">{Math.round(t.tmin)}° tới {Math.round(t.tmax)}°, {t.rain >= 1 ? `mưa ${Math.round(t.rain)} mm` : "không mưa"}</p></div><Hinh d={t} className="lay size-20" /></div>
        <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">{([[Droplets, "Độ ẩm", so(n?.humidity ?? t.humidity, "%")], [Wind, "Gió", so(n?.wind ?? t.wind, " km/h")], [CloudRain, "Dễ mưa", so(t.chance, "%")]] as const).map(([I, l, v]) => <div key={l} className="rounded-2xl bg-white/12 px-3 py-2.5"><dt className="flex items-center gap-1.5 text-white/85"><I className="size-4 shrink-0" aria-hidden="true" />{l}</dt><dd className="mt-0.5 font-bold whitespace-nowrap tabular-nums">{v}</dd></div>)}</dl></div>
      {notes.length > 0 && <ul className="grid gap-3 border-b border-vien p-5 sm:p-6">{notes.slice(0, full ? 6 : 2).map((x) => <li key={x.title} className="flex gap-3">{x.kind === "tot" ? <Sprout className="mt-0.5 size-5 shrink-0 text-la" aria-hidden="true" /> : <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#a05f00]" aria-hidden="true" />}<span><b className="font-semibold">{x.title}</b><span className="phu block">{x.body}</span></span></li>)}</ul>}
      <ul className="p-3 sm:p-4" aria-label="Bảy ngày tới">{sky.days.slice(1, full ? 7 : 5).map((d) => <li key={d.date} className="grid grid-cols-[7.4rem_1.6rem_3rem_1fr] items-center gap-2 px-2 py-2 text-[15px]"><span>{ThuNgay(d.date)}</span><span className="grid size-7 place-items-center rounded-full bg-rung"><Hinh d={d} className="size-4.5" /></span><span className="phu text-sm">{d.rain >= 1 ? `${Math.round(d.rain)} mm` : "Khô"}</span><span className="flex items-center gap-2 tabular-nums"><span className="w-7 text-right text-mo">{Math.round(d.tmin)}°</span><span className="relative h-1.5 flex-1 rounded-full bg-non"><i className="absolute inset-y-0 rounded-full bg-[#c77d0a]" style={{ left: `${pos(d.tmin)}%`, right: `${100 - pos(d.tmax)}%` }} /></span><span className="w-7 font-semibold">{Math.round(d.tmax)}°</span></span></li>)}</ul>
      <p className="phu flex items-center gap-1.5 border-t border-vien px-5 py-3 text-sm"><ThermometerSun className="size-4 shrink-0" aria-hidden="true" />Open-Meteo, lấy lúc {gioNgay(sky.at)}. Ngưỡng nhắc là giả định.</p>
    </section>
  );
}
