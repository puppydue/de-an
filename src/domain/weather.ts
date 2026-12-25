/** Dự báo thời tiết 7 ngày: chỉ báo những ngày có thể làm lệch ngày hái. Không dạy kỹ thuật trồng. */
import { addDays, ngay } from "./dates";
export interface ForecastDay { date: string; tmin: number; tmax: number; rain: number }
export interface WeatherNote { kind: "rain" | "cold" | "hot"; from: string; to: string; text: string }
export function weatherNotes(days: ForecastDay[], limit: { heavyRainMm: number; coldTmin: number; hotTmax: number }): WeatherNote[] {
  const rules: [WeatherNote["kind"], (d: ForecastDay) => boolean, (w: string) => string][] = [
    ["rain", (d) => d.rain >= limit.heavyRainMm, (w) => `Mưa to ${w}. Rau tới ngày hái nên xem lại sớm, luống trũng dễ ngập.`],
    ["cold", (d) => d.tmin <= limit.coldTmin, (w) => `Trời lạnh ${w}. Rau lớn chậm hơn, ngày hái có thể lùi.`],
    ["hot", (d) => d.tmax >= limit.hotTmax, (w) => `Nắng nóng ${w}. Rau dễ già sớm, xem lại ngày hái.`],
  ];
  return rules.flatMap(([kind, bad, say]) => {
    const out: WeatherNote[] = [], list = days.filter(bad).map((d) => d.date).sort();
    for (const d of list) { const last = out.at(-1); if (last && addDays(last.to, 1) === d) last.to = d; else out.push({ kind, from: d, to: d, text: "" }); }
    return out.map((n) => ({ ...n, text: say(n.from === n.to ? `ngày ${ngay(n.from)}` : `từ ${ngay(n.from)} tới ${ngay(n.to)}`) }));
  }).sort((a, b) => a.from.localeCompare(b.from));
}
