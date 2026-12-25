/** Thực đơn tuần: gom món đã duyệt và rau đang bán thật để trình duyệt xếp; lưu lại lựa chọn của nhà. */
import { likedDishes } from "@/ai";
import type { AiProvider } from "@/ai/provider";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import type { SavedMenu, User } from "@/data/types";
import { khoa } from "@/domain/basket";
import { addDays, isDate } from "@/domain/dates";
import { containsAvoided } from "@/domain/dishes";
import type { MenuInput, MenuWish } from "@/domain/menu";
import { spendAi } from "./ai-limit";
import { trackedAi } from "./ai-log";
import { fail, must, requireRole } from "./core";
import { rescueList, boostedCrops } from "./rescue";
import { getSite } from "./site";
import { vnDate } from "@/domain/dates";

const keepOf = (crop: string) => GIA_DINH.fridgeDays[crop] ?? GIA_DINH.fridgeDefault;
/** Mọi thứ cần để xếp thực đơn. Không có tên khách hay số riêng của HTX nào. */
export async function menuBase(db: Database): Promise<Omit<MenuInput, "wish"> | null> {
  const site = await getSite(), rounds = site.market.rounds;
  if (!rounds.length) return null;
  const x = await db.system(async (r) => ({ dishes: await r.list("dishes", { approved: true }), ingredients: await r.list("dish_ingredients"), hurry: boostedCrops(await rescueList(r, vnDate(await db.now()))) }));
  const from = rounds.map((r) => r.round.deliver_on).sort()[0], end = addDays(from, 6);
  return {
    from, hurry: x.hurry,
    dishes: x.dishes.map((d) => ({ id: d.id, name: d.name, intro: d.intro, tags: d.tags, allergens: d.allergens, self_prep: d.self_prep, approved: d.approved, photo_id: d.photo_id, minutes: site.dishes.find((s) => s.id === d.id)?.recipe.minutes ?? 20 })),
    ingredients: x.ingredients.map((i) => ({ dish_id: i.dish_id, crop_id: i.crop_id, grams_per_person: i.grams_per_person, substitute_for: i.substitute_for })),
    stock: rounds.filter((r) => r.round.deliver_on <= end).flatMap((r) => r.offers.filter((o) => o.leftKg > 0).map((o) => ({ key: khoa({ round: r.round.id, cropId: o.cropId }), cropId: o.cropId, name: o.name, deliverOn: r.round.deliver_on, left: o.leftKg, price: o.pricePerKg, keep: keepOf(o.cropId) }))),
  };
}
function cleanWish(w: MenuWish): MenuWish {
  const text = (xs: unknown, max: number) => (Array.isArray(xs) ? [...new Set(xs.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, max) : []);
  const size = Math.round(Number(w?.size)), days = Array.isArray(w?.days) ? [...new Set(w.days.map(Number))].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).sort() : [];
  if (!(size >= 1 && size <= 20)) fail("Số người từ 1 tới 20.");
  if (!days.length) fail("Hãy chọn ít nhất một ngày nấu ở nhà.");
  return { size, days, tray: w.tray === "mot" ? "mot" : "hai", tags: text(w.tags, 12), minutes: [15, 25].includes(Number(w.minutes)) ? Number(w.minutes) : null, budget: Number(w.budget) >= 10000 && Number(w.budget) <= 5_000_000 ? Math.round(Number(w.budget)) : null, avoid: text(w.avoid, 20), skipCrops: text(w.skipCrops, 20) };
}
/** Lưu câu trả lời và thực đơn. Thứ dị ứng mới khai được ghi thêm vào hồ sơ nhà, để mọi trang khác cũng tránh. */
export async function saveMenu(db: Database, user: User, json: string) {
  requireRole(user, "household");
  let raw: SavedMenu;
  try { raw = JSON.parse(json.slice(0, 20_000)) as SavedMenu; } catch { return fail("Thực đơn không đọc được. Bạn bấm lưu lại nhé."); }
  const wish = cleanWish(raw?.wish), now = await db.now();
  await db.write(async (w) => {
    const h = await must(w.get("households", user.household_id!), "nhà mình"), dishes = await w.list("dishes", { approved: true }), crops = await w.list("crops");
    const meals = (Array.isArray(raw.meals) ? raw.meals : []).slice(0, 7).flatMap((m) => {
      if (!isDate(String(m?.date))) return [];
      return [{ date: m.date, dishes: (Array.isArray(m.dishes) ? m.dishes : []).slice(0, 3).flatMap((x) => { const d = dishes.find((y) => y.id === x?.dishId), c = crops.find((y) => y.id === x?.cropId); return d && c && !containsAvoided(d, [c.name], wish.avoid) ? [{ dishId: d.id, cropId: c.id }] : []; }) }];
    });
    await w.update("households", h.id, { menu: { wish, meals, savedAt: now.toISOString() }, avoid: [...new Set([...h.avoid, ...wish.avoid])].slice(0, 20) });
  });
}
export async function aiLikes(db: Database, user: User, json: string, ai: AiProvider | null = trackedAi(db, "Hiểu khẩu vị")) {
  requireRole(user, "household");
  let x: { text?: unknown; tags?: unknown; avoid?: unknown };
  try { x = JSON.parse(json.slice(0, 4000)); } catch { return { liked: [], by: "luat" as const }; }
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((t): t is string => typeof t === "string").slice(0, 20) : []);
  if (!ai || !(await spendAi(db, user))) return { liked: [], by: "luat" as const };
  const dishes = (await db.system((r) => r.list("dishes", { approved: true }))).filter((d) => !containsAvoided(d, [], list(x.avoid)));
  return likedDishes(ai, { text: String(x.text ?? ""), tags: list(x.tags), dishes });
}
