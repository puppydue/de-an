/** Mô hình ngày hái học từ sổ của HTX. */
import { describe, expect, it } from "vitest";
import NHIET_DO from "@/config/nhiet-do-da-nang.json";
import SO_MAU from "@/config/so-cu-mau.json";
import { addDays } from "@/domain/dates";
import { resolveForecast } from "@/domain/forecast";
import { Climate, fitHarvest, forecastByModel, tryHarvest } from "@/domain/harvest-model";
import { adoptModel, calibrations, importOldBook, loadOldWeather, loadSampleBook, setDays } from "@/services/coop-crops";
import { demoBench, REAL } from "./chung";

const heat = (d: string) => 24 + 6 * Math.sin(((Date.parse(d) / 86400000) % 365.25) / 365.25 * 2 * Math.PI);
const temps = Array.from({ length: 1500 }, (_, i) => { const date = addDays("2021-01-01", i), t = heat(date); return { date, tmin: t - 4, tmax: t + 4 }; });
/** Rau thật sự lớn theo nhiệt: nền 9 độ, cần 420 độ-ngày. */
const grow = (sownOn: string) => { let s = 0, n = 0; while (s < 420) { n++; s += heat(addDays(sownOn, n)) - 9; } return { sownOn, harvestedOn: addDays(sownOn, n) }; };
const rows = Array.from({ length: 30 }, (_, i) => grow(addDays("2022-01-10", i * 33)));
const crop = { base_temp: 8, gdd_min: 300, gdd_max: 330, days_min: 25, days_max: 30 }, set = { minRows: 12, holdout: 0.3, standDay: 14, pull: 0.5, averageOver: 7 };

describe("học ngày hái", () => {
  it("tìm lại được nền và ngưỡng nhiệt thật", () => { const m = fitHarvest(rows, new Climate(temps), 8, set)!; expect(Math.abs(m.base - 9)).toBeLessThanOrEqual(1); const back = (24 - m.base) / (24 - 9); expect(m.need / back).toBeGreaterThan(400); expect(m.need / back).toBeLessThan(440); });
  it("rau lớn theo nhiệt thì máy học hơn các cách kia", () => { const t = tryHarvest(rows, temps, crop, set, "2025-01-01")!, may = t.scores.find((s) => s.way === "may")!; expect(t.better).toBe(true); expect(may.missDays).toBeLessThan(1.6); expect(t.test).toBe(9); expect(t.scores).toHaveLength(4); });
  it("rau không theo nhiệt thì không đề nghị máy học", () => { const fixed = rows.map((r) => ({ ...r, harvestedOn: addDays(r.sownOn, 40) })); expect(tryHarvest(fixed, temps, crop, set, "2025-01-01")!.better).toBe(false); });
  it("thiếu lứa hoặc thiếu nhiệt độ thì không học", () => { expect(tryHarvest(rows.slice(0, 11), temps, crop, set, "2025-01-01")).toBeNull(); expect(tryHarvest(rows, [], crop, set, "2025-01-01")).toBeNull(); expect(fitHarvest([], new Climate(temps), 8, set)).toBeNull(); });
  it("không nhìn trước nhiệt độ của ngày chưa tới", () => {
    const m = { base: 9, need: 420, early: -1, late: 2 }, known = "2023-05-15", hot = temps.map((t) => (t.date > known ? { ...t, tmin: 40, tmax: 45 } : t));
    expect(forecastByModel("2023-05-01", new Climate(hot), m, known)).toEqual(forecastByModel("2023-05-01", new Climate(temps), m, known));
    const later = temps.map((t) => (t.date > addDays(rows[29].sownOn, 14) ? { ...t, tmin: 40, tmax: 45 } : t)), last = (x: typeof temps) => tryHarvest(rows, x, crop, set, "2025-01-01")!.lines.at(-1)!.guess;
    expect(last(later)).toEqual(last(temps));
  });
  it("trời quá lạnh thì không đoán bừa", () => expect(forecastByModel("2023-05-01", new Climate(temps.map((t) => ({ ...t, tmin: 1, tmax: 3 }))), { base: 9, need: 420, early: 0, late: 3 }, "2023-05-15")).toBeNull());
  it("thứ tự ưu tiên: sửa tay, máy học, số của HTX, nhiệt giả định, số chung; cách ly luôn thắng", () => {
    const w = (n: number) => ({ from: addDays("2026-03-01", n), to: addDays("2026-03-01", n + 3) }), i = { days: w(1), heat: w(2), manual: null, quarantine: null };
    expect(resolveForecast(i).method).toBe("gdd"); expect(resolveForecast({ ...i, ownDays: true })).toMatchObject({ method: "days", from: "2026-03-02" });
    expect(resolveForecast({ ...i, ownDays: true, learned: w(5) })).toMatchObject({ method: "learned", from: "2026-03-06" }); expect(resolveForecast({ ...i, learned: w(5), manual: w(9) }).method).toBe("manual");
    expect(resolveForecast({ ...i, learned: w(5), quarantine: "2026-03-20" })).toMatchObject({ method: "learned", from: "2026-03-20", to: "2026-03-20" });
  });
});

describe.each([["bản xem thử", demoBench] as const, ...REAL])("dùng máy học: %s", (_, make) => {
  it("nhập sổ, lấy nhiệt độ, dùng thì lứa đang trồng tính lại, HTX khác không đổi", async () => {
    const b = await make(), [A, B] = b.seed.cooperatives.map((c) => c.id), boss = b.seed.users.find((u) => u.role === "manager" && u.cooperative_id === A)!, other = b.seed.users.find((u) => u.role === "manager" && u.cooperative_id === B)!, home = b.seed.users.find((u) => u.role === "household")!;
    const vn = (d: string) => d.split("-").reverse().join("/"), text = ["Loại rau,Ngày gieo,Ngày hái", ...rows.map((r) => `Cải ngọt,${vn(r.sownOn)},${vn(r.harvestedOn)}`)].join("\n");
    await importOldBook(b.db, boss, text); await expect(adoptModel(b.db, boss, "cai-ngot")).rejects.toThrow(/nhiệt độ/);
    let asked = ""; const get = (async (u: string) => { asked = u; const p = new URL(u).searchParams, time: string[] = []; for (let d = p.get("start_date")!; d <= p.get("end_date")!; d = addDays(d, 1)) time.push(d); return Response.json({ daily: { time, temperature_2m_min: time.map((d) => heat(d) - 4), temperature_2m_max: time.map((d) => heat(d) + 4) } }); }) as typeof fetch;
    const before = await b.db.system((r) => r.list("weather_daily")); await expect(loadOldWeather(b.db, home, get)).rejects.toThrow();
    expect(await loadOldWeather(b.db, boss, get)).toBeGreaterThan(1000); expect(new URL(asked).searchParams.get("start_date")).toBe(addDays("2022-01-10", -365));
    const after = new Map((await b.db.system((r) => r.list("weather_daily"))).map((w) => [w.id, w])); for (const w of before) expect(after.get(w.id)).toEqual(w);
    expect(await loadOldWeather(b.db, boss, get)).toBe(0);
    await expect(adoptModel(b.db, home, "cai-ngot")).rejects.toThrow(); await expect(adoptModel(b.db, other, "cai-ngot")).rejects.toThrow();
    const m = await adoptModel(b.db, boss, "cai-ngot"), growing = (c: string) => b.db.system((r) => r.list("crop_batches", { cooperative_id: c, crop_id: "cai-ngot", status: "growing" }));
    expect((await b.db.system((r) => r.get("coop_crops", `${A}:cai-ngot`)))!.learned).toEqual(m); const mine = await growing(A); expect(mine.length).toBeGreaterThan(0);
    for (const x of mine) { expect(x.forecast_method).toBe("learned"); if (x.quarantine_until) expect(x.harvest_from >= x.quarantine_until).toBe(true); }
    for (const x of await growing(B)) expect(x.forecast_method).not.toBe("learned");
    expect((await b.db.system((r) => r.list("audit_logs", { cooperative_id: A }))).some((l) => l.action === "Dùng máy học ngày hái" && l.reason!.startsWith("Cải ngọt: học từ"))).toBe(true);
    // Chuyển sang số ngày theo sổ thì số đó phải thật sự được dùng, không bị nhiệt giả định đè lên.
    await setDays(b.db, boss, { cropId: "cai-ngot", use: true }); for (const x of await growing(A)) expect(x.forecast_method).toBe("days");
    await setDays(b.db, boss, { cropId: "cai-ngot", use: false }); const none = (await b.db.system((r) => r.get("coop_crops", `${A}:cai-ngot`)))!; expect([none.learned, none.days_min]).toEqual([null, null]); for (const x of await growing(A)) expect(x.forecast_method).toBe("gdd");
    const cal = await b.db.read(boss, async (r) => calibrations(r, A, await b.db.now())); expect(cal.find((c) => c.cropId === "cai-ngot")!.trial!.better).toBe(true);
  });
  it("sổ mẫu chỉ có ở bản xem thử, đi cùng nhiệt độ đo thật", async () => {
    const b = await make(), boss = b.seed.users.find((u) => u.role === "manager")!, heatFile = NHIET_DO as unknown as { nguon: string; ngay: Record<string, number[]> };
    if (b.db.mode === "that") { await expect(loadSampleBook(b.db, boss, SO_MAU, heatFile)).rejects.toThrow(/xem thử/); return; }
    expect((await loadSampleBook(b.db, boss, SO_MAU, heatFile)).added).toBe(SO_MAU.length - 1); expect((await loadSampleBook(b.db, boss, SO_MAU, heatFile)).added).toBe(0);
    const cal = await b.db.read(boss, async (r) => calibrations(r, boss.cooperative_id!, await b.db.now())), got = cal.filter((c) => c.trial); expect(got.map((c) => c.cropId).sort()).toEqual(["cai-ngot", "rau-muong"]);
  });
});
