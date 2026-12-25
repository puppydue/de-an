import { CloudRain, Sun } from "lucide-react";
import { thuNgay } from "@/domain/dates";
import type { ForecastDay, WeatherNote } from "@/domain/weather";
/** Thời tiết 7 ngày tới. Chưa lấy được dự báo thì không hiện gì. */
export function Weather({ ahead }: { ahead: { days: ForecastDay[]; notes: WeatherNote[] } | null }) {
  if (!ahead) return null;
  return (
    <section aria-label="Thời tiết 7 ngày tới" className="the mb-5">{ahead.notes.map((n) => <p key={n.kind + n.from} className="mb-3 rounded-xl bg-[#fcf0d3] px-3.5 py-2.5 font-medium text-[#674600]">{n.text}</p>)}
      <ul className="flex gap-1 overflow-x-auto" tabIndex={0} aria-label="Từng ngày">{ahead.days.map((d) => { const wet = d.rain >= 1, I = wet ? CloudRain : Sun; return <li key={d.date} className="grid min-w-21 flex-1 justify-items-center gap-1 px-1 text-center"><span className="phu text-sm">{thuNgay(d.date)}</span><I className="size-6 text-mo" aria-hidden="true" /><b className="tabular-nums">{Math.round(d.tmin)}–{Math.round(d.tmax)}°</b><span className="phu text-sm">{wet ? `mưa ${Math.round(d.rain)} mm` : "không mưa"}</span></li>; })}</ul>
      <p className="phu mt-2 text-sm">Dự báo của Open-Meteo cho trung tâm Đà Nẵng.</p></section>
  );
}
