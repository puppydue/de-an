import { chooseDishes } from "@/ai";
import type { AiProvider } from "@/ai/provider";
import type { Database, Reader } from "@/data/db";
import type { Household, User } from "@/data/types";
import { vnDate } from "@/domain/dates";
import { allowedDishes, suggestByRule, type Suggestion } from "@/domain/dishes";
import { spendAi } from "./ai-limit";
import { trackedAi } from "./ai-log";
import { nameMaps, requireRole } from "./core";
import { getMarket } from "./market";
import { boostedCrops, rescueList } from "./rescue";

const cache = new Map<string, { until: number; value: { picks: Suggestion[]; by: "ai" | "luat" } }>();

async function kitchen(r: Reader, today: string) {
  return { dishes: await r.list("dishes", { approved: true }), ingredients: await r.list("dish_ingredients"), names: await nameMaps(r), boosted: boostedCrops(await rescueList(r, today)) };
}
export async function getSuggestions(db: Database, user: User, ai: AiProvider | null = trackedAi(db, "Gợi ý món")) {
  requireRole(user, "household");
  const now = await db.now(), home = (await db.read(user, (r) => r.get("households", user.household_id!)))!, market = (await getMarket(db)).rounds[0] ?? null;
  const k = await db.system((r) => kitchen(r, vnDate(now)));
  const left = Object.fromEntries((market?.offers ?? []).map((o) => [o.cropId, o.leftKg])), allowed = allowedDishes(home, k.dishes, k.ingredients, left, k.names.crop);
  // Quá số lần gọi AI trong ngày thì tự chuyển sang luật.
  const within = async () => (ai && (await spendAi(db, user)) ? ai : null);
  // Nhớ kết quả một giờ để không gọi AI mỗi lần mở trang.
  const key = JSON.stringify([ai?.name, home.size, home.tastes, home.avoid, home.meals_per_week, allowed.map((a) => a.dishId + a.cropId), k.boosted]), hit = cache.get(key);
  const value = hit && hit.until > Date.now() ? hit.value : await chooseDishes(await within(), { eater: home, allowed, dishes: k.dishes, boosted: k.boosted, cropName: k.names.crop });
  if (cache.size > 500) cache.clear();
  // AI hỏng thì chỉ nhớ một phút, để khi AI chạy lại khách được dùng ngay.
  cache.set(key, { until: Date.now() + (ai && value.by === "luat" ? 60_000 : 3600_000), value });
  return { ...value, household: home, market, dishes: k.dishes, boosted: k.boosted, allowed };
}
/** Bản dùng cho tin nhắn tự động: theo luật, không tốn tiền AI cho từng nhà. */
export async function ruleSuggestions(r: Reader, today: string, home: Household, leftKg: Record<string, number>) {
  const k = await kitchen(r, today), picks = suggestByRule(home, allowedDishes(home, k.dishes, k.ingredients, leftKg, k.names.crop), k.dishes, k.boosted);
  return picks.map((p) => k.dishes.find((d) => d.id === p.dishId)!.name);
}
