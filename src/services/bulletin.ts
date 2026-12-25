/** Bản tin nhà nông: gom thời tiết (Open-Meteo), tin báo (RSS), giá do người trong chợ ghi, và sức mua của chính chợ. */
import { createHash } from "node:crypto";
import { writeDigest } from "@/ai";
import { DAT, GIA_DINH, warmOf } from "@/config/gia-dinh";
import type { Database, Reader } from "@/data/db";
import type { NewsItem, User } from "@/data/types";
import { cropFit, fieldNotes, parseRss, priceLines, topicOf } from "@/domain/bulletin";
import { addDays, diffDays, isDate, monthOf, ngay, thuNgay, tien, vnDate } from "@/domain/dates";
import { spendAi } from "./ai-limit";
import { trackedAi } from "./ai-log";
import { audit, fail, must, newId, requireRole } from "./core";
import { getSettings } from "./settings";
import { freshWeather } from "./weather";

// ----- Tin báo -----
let busy: Promise<{ added: number; bad: string[] }> | null = null;
/** Tải các nguồn đã khai. Một nguồn hỏng không làm hỏng nguồn khác. */
export function refreshNews(db: Database, force = false, get: typeof fetch = fetch) {
  busy ??= (async () => {
    const now = await db.now(), real = new Date(), x = await db.system(async (r) => ({ s: await getSettings(r), last: (await r.get("settings", "tin-tuc"))?.value as { at: string } | undefined }));
    if (!x.s.news.length || process.env.TAT_MANG === "1" || (!force && x.last && real.getTime() - Date.parse(x.last.at) < GIA_DINH.newsEveryMinutes * 60000)) return { added: 0, bad: [] };
    const bad: string[] = [], from = new Date(real.getTime() - GIA_DINH.newsDays * 86400000).toISOString(), found = (await Promise.all(x.s.news.map(async (src): Promise<NewsItem[]> => {
      try {
        const res = await get(src.url, { signal: AbortSignal.timeout(12000), headers: { "User-Agent": "ChoLuong/1.0 (RSS reader)", Accept: "application/rss+xml, application/xml, text/xml" }, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const items = parseRss(await res.text());
        if (!items.length) throw new Error("không có tin");
        return items.flatMap((i) => { const topic = topicOf(i.title, i.summary); return topic && i.at >= from && i.at <= new Date(real.getTime() + 86400000).toISOString() ? [{ id: `TIN-${createHash("sha256").update(i.url).digest("hex").slice(0, 16)}`, source: src.name, title: i.title, summary: i.summary, url: i.url, topic, published_at: i.at, created_at: now.toISOString() }] : []; });
      } catch (e) { bad.push(`${src.name}: ${(e as Error).message.slice(0, 60)}`); return []; }
    }))).flat();
    return db.write(async (w) => {
      let added = 0;
      const have = new Set((await w.list("news_items")).flatMap((n) => [n.id, n.title.toLowerCase()]));
      for (const n of found) if (!have.has(n.id) && !have.has(n.title.toLowerCase())) { await w.insert("news_items", n); have.add(n.id); have.add(n.title.toLowerCase()); added++; }
      const value = { at: real.toISOString(), bad };
      if (await w.get("settings", "tin-tuc")) await w.update("settings", "tin-tuc", { value }); else await w.insert("settings", { id: "tin-tuc", value });
      return { added, bad };
    });
  })().finally(() => { busy = null; });
  return busy;
}

// ----- Giá ngoài chợ -----
export async function addPrice(db: Database, user: User, i: { cropId: string; price: number; place: string; on: string }) {
  requireRole(user, "farmer", "manager", "coordinator");
  const now = await db.now(), today = vnDate(now), place = i.place.trim().slice(0, 80) || fail("Hãy ghi giá ở đâu."), on = i.on || today;
  if (!Number.isFinite(i.price) || i.price < 1000 || i.price > 500000) fail("Giá một kg từ 1.000 tới 500.000 đồng.");
  if (!isDate(on) || on > today || diffDays(today, on) > 30) fail("Ngày thấy giá phải trong 30 ngày gần đây.");
  return db.write(async (w) => {
    const crop = await must(w.get("crops", i.cropId), "loại rau");
    if ((await w.list("price_reports", { created_by: user.id })).filter((p) => vnDate(p.created_at) === today).length >= 20) fail("Hôm nay bạn đã ghi nhiều giá rồi, mai ghi tiếp nhé.");
    const id = newId("GIA");
    await w.insert("price_reports", { id, crop_id: crop.id, price: Math.round(i.price), place, seen_on: on, cooperative_id: user.cooperative_id, created_by: user.id, created_at: now.toISOString() });
    await audit(w, now, user, { entity: "price_report", entity_id: id, cooperative_id: user.cooperative_id, action: "Ghi giá ngoài chợ", reason: `${crop.name} ${tien(i.price)}/kg, ${place}, ngày ${ngay(on)}` });
  });
}
export const pricesOf = async (r: Reader, today: string) => priceLines((await r.list("price_reports")).filter((p) => diffDays(today, p.seen_on) <= 60));

// ----- Hợp gieo gì -----
/** Sức mua tính trên cả chợ; chỉ dùng để nói "nhiều" hay "ít", không đưa số kg của HTX nào ra ngoài. */
export async function sowingFit(r: Reader, today: string, days: Parameters<typeof cropFit>[2]) {
  const from = addDays(today, -28), crops = await r.list("crops", { active: true }), rounds = new Set((await r.list("sale_rounds")).filter((x) => x.status !== "open" && x.harvest_on >= from).map((x) => x.id));
  const sold = (await r.list("allocations", { status: "active" })).filter((a) => rounds.has(a.round_id)), short = (await r.list("order_issues", { cause: "shortage" })).filter((x) => rounds.has(x.round_id)), growing = await r.list("crop_batches", { status: "growing" }), prices = await pricesOf(r, today);
  const sum = (xs: { crop_id: string }[], id: string, kg: (x: never) => number) => xs.filter((x) => x.crop_id === id).reduce((s, x) => s + kg(x as never), 0);
  return cropFit(crops.map((c) => ({ id: c.id, name: c.name, sow_months: c.sow_months, warm: warmOf(c) })), monthOf(today), days, (id) => ({ soldKg: sum(sold, id, (a: { kg: number }) => a.kg), shortKg: sum(short, id, (a: { kg: number }) => a.kg), growingKg: sum(growing, id, (b: { expected_kg: number }) => b.expected_kg), priceMove: prices.find((p) => p.cropId === id)?.move ?? null }), GIA_DINH.heavyRainMm);
}

const cache = new Map<string, { until: number; value: { lines: string[]; by: "ai" | "luat" } }>();
export async function getBulletin(db: Database, user: User, withAi = true) {
  requireRole(user, "farmer", "manager", "coordinator");
  const now = await db.now(), today = vnDate(now), sky = await freshWeather(db);
  void refreshNews(db).catch((e) => console.warn("[TIN BÁO]", (e as Error).message));
  const x = await db.system(async (r) => ({ news: (await r.list("news_items")).sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, 40), lastNews: (await r.get("settings", "tin-tuc"))?.value as { at: string; bad: string[] } | undefined, sources: (await getSettings(r)).news, prices: await pricesOf(r, today), fit: await sowingFit(r, today, sky?.days ?? []), crops: await r.list("crops", { active: true }) }));
  const notes = sky ? fieldNotes(sky.days, GIA_DINH) : [], name = (id: string) => x.crops.find((c) => c.id === id)?.name ?? id, best = x.fit.filter((f) => f.level === "hop"), up = [...x.prices].filter((p) => p.move !== null && Math.abs(p.move) >= 0.05).sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!))[0];
  const rule = [
    ...(notes[0] ? [`${notes[0].title}. ${notes[0].body}`] : []),
    ...(up ? [`${name(up.cropId)} ngoài chợ đang ${up.move! > 0 ? "tăng" : "giảm"} khoảng ${Math.round(Math.abs(up.move!) * 100)}%, quanh ${tien(up.latest)}/kg.`] : []),
    best.length ? `Tháng ${monthOf(today)} hợp gieo ${best.slice(0, 2).map((f) => f.name.toLowerCase()).join(", ")}. Gieo hay không bạn bàn với HTX.` : `Tuần này chưa có loại nào thật thuận để gieo, xem lý do bên dưới.`,
  ];
  const facts = [`Hôm nay ${thuNgay(today)}.`, ...(sky ? sky.days.slice(0, 4).map((d) => `${thuNgay(d.date)}: ${Math.round(d.tmin)} tới ${Math.round(d.tmax)} độ, mưa ${Math.round(d.rain)} mm, ẩm ${d.humidity ?? "?"}%.`) : []), ...notes.map((n) => `${n.title}. ${n.body}`), ...x.prices.map((p) => `Giá ngoài chợ ${name(p.cropId).toLowerCase()} khoảng ${tien(p.latest)} một kg${p.move !== null ? `, ${p.move >= 0 ? "tăng" : "giảm"} ${Math.round(Math.abs(p.move) * 100)}%` : ""}.`), ...x.fit.map((f) => `${f.name}: ${{ hop: "hợp gieo", "can-nhac": "cân nhắc", "chua-nen": "chưa nên" }[f.level]}. ${[...f.good, ...f.bad].join("; ")}.`)];
  let digest = { lines: rule, by: "luat" as "ai" | "luat" };
  if (withAi) {
    const ai = trackedAi(db, "Viết bản tin"), key = `${today}:${createHash("sha256").update(facts.join()).digest("hex")}`, hit = cache.get(key);
    if (hit && hit.until > Date.now()) digest = hit.value;
    else if (ai && (await spendAi(db, user))) { digest = await writeDigest(ai, facts, rule); if (cache.size > 50) cache.clear(); cache.set(key, { until: Date.now() + (digest.by === "ai" ? 6 * 3600_000 : 60_000), value: digest }); }
  }
  return { today, sky, notes, digest, soil: DAT, ...x };
}
export type Bulletin = Awaited<ReturnType<typeof getBulletin>>;
