/** Thời tiết Đà Nẵng từ Open-Meteo (miễn phí, không cần khóa): nhiệt độ các ngày đã qua để dự báo ngày hái; những ngày tới, đất ẩm, gió để báo trước. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import { addDays, vnDate } from "@/domain/dates";
import type { NowWeather } from "@/domain/bulletin";
import { weatherNotes, type ForecastDay } from "@/domain/weather";

export interface DayTemp { date: string; tmin: number; tmax: number; source: string }
export interface AheadDay extends ForecastDay { chance?: number | null; humidity?: number | null; wind?: number | null; soilTemp?: number | null; /** Phần nước trong đất, 0 tới 1. */ soilWet?: number | null }
type Col = (number | null)[] | undefined;
interface Daily { time: string[]; temperature_2m_min: (number | null)[]; temperature_2m_max: (number | null)[]; precipitation_sum?: Col; precipitation_probability_max?: Col; relative_humidity_2m_mean?: Col; wind_speed_10m_max?: Col; soil_temperature_0_to_7cm_mean?: Col; soil_moisture_0_to_7cm_mean?: Col }
interface Current { time: string; temperature_2m: number; relative_humidity_2m: number; precipitation: number; wind_speed_10m: number }
interface Ahead { at: string; now?: NowWeather | null; days: AheadDay[] }
const round = (n: number | null | undefined, k = 1) => (typeof n === "number" && Number.isFinite(n) ? Math.round(n * k) / k : null);
async function ask(url: string, get: typeof fetch, ms: number) {
  const res = await get(url, { signal: AbortSignal.timeout(ms), cache: "no-store" });
  if (!res.ok) throw new Error(`Open-Meteo trả về ${res.status}`);
  const j = (await res.json()) as { daily?: Daily; current?: Current };
  if (!j.daily?.time?.length) throw new Error("Open-Meteo không gửi số đo");
  return j;
}
/** `ahead` = chỉ lấy những ngày tới (16 ngày, để bản xem thử tua ngày vẫn còn dự báo). */
export async function fetchWeather(db: Database, get: typeof fetch = fetch, ahead = false): Promise<DayTemp[]> {
  const now = await db.now(), today = vnDate(now), have = ahead ? 99 : (await db.system((r) => r.list("weather_daily"))).filter((w) => w.source === "open-meteo").length;
  const { lat, lon } = GIA_DINH.weatherAt, url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max,soil_temperature_0_to_7cm_mean,soil_moisture_0_to_7cm_mean&timezone=Asia%2FHo_Chi_Minh&past_days=${have > 30 ? 7 : 92}&forecast_days=16`;
  const j = await ask(url, get, ahead ? 6000 : 20000), d = j.daily!, c = j.current;
  const all = d.time.flatMap((date, i): AheadDay[] => { const tmin = d.temperature_2m_min[i], tmax = d.temperature_2m_max[i]; return typeof tmin === "number" && typeof tmax === "number" && tmin <= tmax ? [{ date, tmin, tmax, rain: d.precipitation_sum?.[i] ?? 0, chance: round(d.precipitation_probability_max?.[i]), humidity: round(d.relative_humidity_2m_mean?.[i]), wind: round(d.wind_speed_10m_max?.[i]), soilTemp: round(d.soil_temperature_0_to_7cm_mean?.[i]), soilWet: round(d.soil_moisture_0_to_7cm_mean?.[i], 100) }] : []; });
  // Bản xem thử có thể đã tua sang ngày khác, khi đó "lúc này" không còn đúng.
  const live = c && c.time.slice(0, 10) === today && [c.temperature_2m, c.relative_humidity_2m, c.wind_speed_10m].every(Number.isFinite) ? { temp: c.temperature_2m, humidity: c.relative_humidity_2m, rain: c.precipitation ?? 0, wind: c.wind_speed_10m } : null;
  const value: Ahead = { at: now.toISOString(), now: live, days: all.filter((x) => x.date >= today) };
  if (value.days.length) await db.write(async (w) => ((await w.get("settings", "thoi-tiet")) ? w.update("settings", "thoi-tiet", { value }) : w.insert("settings", { id: "thoi-tiet", value })));
  return all.filter((x) => x.date <= today).map(({ date, tmin, tmax }) => ({ date, tmin, tmax, source: "open-meteo" }));
}
/** Nhiệt độ các năm cũ, để máy học ngày hái. Chỉ thêm ngày còn thiếu, không đè số đã có. Kho số cũ chậm khoảng một tuần. */
export const OLD_SOURCE = "open-meteo, số cũ";
export async function fetchOldWeather(db: Database, from: string, get: typeof fetch = fetch): Promise<number> {
  // Bản xem thử có thể đã tua tới ngày chưa tới; kho số cũ thì chỉ có ngày đã qua.
  const real = vnDate(new Date()), shown = vnDate(await db.now()), today = shown < real ? shown : real, oldest = addDays(today, -365 * GIA_DINH.weatherYears), start = from < oldest ? oldest : from, end = addDays(today, -7);
  const have = new Set((await db.system((r) => r.list("weather_daily"))).map((w) => w.id));
  let missing = false; for (let d = start; d <= end; d = addDays(d, 1)) if (!have.has(d)) { missing = true; break; }
  if (!missing || process.env.TAT_MANG === "1") return 0;
  const { lat, lon } = GIA_DINH.weatherAt, d = (await ask(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${start}&end_date=${end}&daily=temperature_2m_min,temperature_2m_max&timezone=Asia%2FHo_Chi_Minh`, get, 20000)).daily!;
  return db.write(async (w) => {
    const now = new Set((await w.list("weather_daily")).map((x) => x.id));
    const rows = d.time.flatMap((id, i) => { const tmin = d.temperature_2m_min[i], tmax = d.temperature_2m_max[i]; return typeof tmin === "number" && typeof tmax === "number" && tmin <= tmax && tmin > -5 && tmax < 50 && id >= start && id <= end && !now.has(id) ? [{ id, tmin, tmax, source: OLD_SOURCE }] : []; });
    if (rows.length) await w.insert("weather_daily", rows);
    return rows.length;
  });
}
/** Những ngày tới và lời nhắc. Dự báo cũ quá hai ngày thì không đem ra dùng nữa. */
export async function weatherAhead(r: Reader, now: Date) {
  const x = (await r.get("settings", "thoi-tiet"))?.value as Ahead | undefined, today = vnDate(now);
  if (!x || Date.parse(x.at) < now.getTime() - 2 * 86400000) return null;
  const days = x.days.filter((d) => d.date >= today).slice(0, 7);
  return days.length ? { at: x.at, now: Date.parse(x.at) > now.getTime() - 3 * 3600000 ? x.now ?? null : null, days, notes: weatherNotes(days, GIA_DINH) } : null;
}
export type AheadWeather = NonNullable<Awaited<ReturnType<typeof weatherAhead>>>;
let asking: Promise<unknown> | null = null, waitUntil = 0;
/** Mở trang mà dự báo đã cũ quá một giờ thì hỏi lại ngay. Hỏi không được thì dùng bản đang có, 5 phút sau mới hỏi tiếp. */
export async function freshWeather(db: Database) {
  const read = async () => db.system(async (r) => weatherAhead(r, await db.now())), old = await read(), now = (await db.now()).getTime();
  if (process.env.TAT_MANG === "1" || (old && now - Date.parse(old.at) < GIA_DINH.weatherEveryMinutes * 60000 && now >= Date.parse(old.at)) || waitUntil > Date.now()) return old;
  asking ??= fetchWeather(db, fetch, true).catch((e) => { waitUntil = Date.now() + 300_000; console.warn("[THỜI TIẾT]", (e as Error).message); }).finally(() => { asking = null; });
  if (old) return old; // đã có bản dùng được thì không bắt người xem chờ
  await asking;
  return read();
}
