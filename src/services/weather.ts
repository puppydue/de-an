/** Thời tiết Đà Nẵng từ Open-Meteo (miễn phí, không cần khóa): nhiệt độ các ngày đã qua để dự báo ngày hái, và 7 ngày tới để báo trước mưa to, trời lạnh. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import { vnDate } from "@/domain/dates";
import { weatherNotes, type ForecastDay } from "@/domain/weather";

export interface DayTemp { date: string; tmin: number; tmax: number; source: string }
interface Daily { time: string[]; temperature_2m_min: (number | null)[]; temperature_2m_max: (number | null)[]; precipitation_sum?: (number | null)[] }
interface Ahead { at: string; days: ForecastDay[] }
export async function fetchWeather(db: Database, get: typeof fetch = fetch): Promise<DayTemp[]> {
  const now = await db.now(), today = vnDate(now), have = (await db.system((r) => r.list("weather_daily"))).filter((w) => w.source === "open-meteo").length;
  const { lat, lon } = GIA_DINH.weatherAt, url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Asia%2FHo_Chi_Minh&past_days=${have > 30 ? 7 : 92}&forecast_days=8`;
  const res = await get(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Open-Meteo trả về ${res.status}`);
  const d = ((await res.json()) as { daily?: Daily }).daily;
  if (!d?.time?.length) throw new Error("Open-Meteo không gửi số đo");
  const all = d.time.flatMap((date, i) => { const tmin = d.temperature_2m_min[i], tmax = d.temperature_2m_max[i]; return tmin !== null && tmax !== null && tmin <= tmax ? [{ date, tmin, tmax, rain: d.precipitation_sum?.[i] ?? 0 }] : []; });
  const value: Ahead = { at: now.toISOString(), days: all.filter((x) => x.date >= today) };
  if (value.days.length) await db.write(async (w) => ((await w.get("settings", "thoi-tiet")) ? w.update("settings", "thoi-tiet", { value }) : w.insert("settings", { id: "thoi-tiet", value })));
  return all.filter((x) => x.date <= today).map(({ date, tmin, tmax }) => ({ date, tmin, tmax, source: "open-meteo" }));
}
/** 7 ngày tới và lời nhắc. Dự báo cũ quá hai ngày thì không đem ra dùng nữa. */
export async function weatherAhead(r: Reader, now: Date) {
  const x = (await r.get("settings", "thoi-tiet"))?.value as Ahead | undefined, today = vnDate(now);
  if (!x || Date.parse(x.at) < now.getTime() - 2 * 86400000) return null;
  const days = x.days.filter((d) => d.date >= today).slice(0, 7);
  return days.length ? { days, notes: weatherNotes(days, GIA_DINH) } : null;
}
