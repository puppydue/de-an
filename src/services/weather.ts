/** Lấy nhiệt độ thấp nhất, cao nhất mỗi ngày ở Đà Nẵng từ Open-Meteo (miễn phí, không cần khóa). */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import { vnDate } from "@/domain/dates";

export interface DayTemp { date: string; tmin: number; tmax: number; source: string }
export async function fetchWeather(db: Database, get: typeof fetch = fetch): Promise<DayTemp[]> {
  const today = vnDate(await db.now()), have = (await db.system((r) => r.list("weather_daily"))).filter((w) => w.source === "open-meteo").length;
  const { lat, lon } = GIA_DINH.weatherAt, url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_min,temperature_2m_max&timezone=Asia%2FHo_Chi_Minh&past_days=${have > 30 ? 7 : 92}&forecast_days=1`;
  const res = await get(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Open-Meteo trả về ${res.status}`);
  const d = ((await res.json()) as { daily?: { time: string[]; temperature_2m_min: (number | null)[]; temperature_2m_max: (number | null)[] } }).daily;
  if (!d?.time?.length) throw new Error("Open-Meteo không gửi số đo");
  return d.time.flatMap((date, i) => { const tmin = d.temperature_2m_min[i], tmax = d.temperature_2m_max[i]; return date <= today && tmin !== null && tmax !== null && tmin <= tmax ? [{ date, tmin, tmax, source: "open-meteo" }] : []; });
}
