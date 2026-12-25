import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import type { Hang } from "@/domain/basket";
import type { Rau } from "@/ui/quay";
import { getMarket, type MarketRound } from "./market";
import { ratings, usual } from "./shop";
/** Mọi loại rau đang nhận đặt, theo từng đợt, cho giỏ hàng. */
export const hangCua = (rounds: MarketRound[]): Hang[] => rounds.flatMap((r) => r.offers.map((o) => ({ round: r.round.id, roundName: r.round.name, deliverOn: r.round.deliver_on, lockAt: r.round.lock_at, cropId: o.cropId, name: o.name, price: o.pricePerKg, left: o.leftKg, photo: o.photo })));
export const loadHang = async (db: Database) => hangCua((await getMarket(db)).rounds);
/** Quầy rau: mỗi loại một thẻ, lấy đợt gần nhất còn bán loại đó. */
export async function loadShelf(db: Database, user: User | null) {
  const home = user?.role === "household" ? user : null;
  const [m, stars, mine, h, x] = await Promise.all([getMarket(db), ratings(db), home ? usual(db, home) : [], home ? db.read(home, (r) => r.get("households", home.household_id!)) : null, db.system(async (r) => ({ crops: await r.list("crops", { active: true }), dishes: await r.list("dishes", { approved: true }), ing: await r.list("dish_ingredients") }))]);
  const hang = hangCua(m.rounds), all = m.rounds.flatMap((r) => r.offers).concat(m.growing);
  const list: Rau[] = x.crops.map((c) => {
    const mineHang = hang.filter((y) => y.cropId === c.id), one = mineHang.find((y) => y.left > 0) ?? mineHang[0] ?? null, o = all.find((y) => y.cropId === c.id), use = new Set(x.ing.filter((i) => i.crop_id === c.id).map((i) => i.dish_id));
    return { id: c.id, name: c.name, price: c.price_per_kg, photo: c.photo_id, hang: one, from: o?.from ?? null, to: o?.to ?? null, coops: o?.cooperatives ?? [], rating: stars[c.id] ?? null, fav: !!h?.favorites.includes(c.id), times: mine.find((y) => y.cropId === c.id)?.times ?? 0, dishes: x.dishes.filter((d) => use.has(d.id)).map((d) => d.name) };
  });
  return { market: m, hang, list, usual: mine, household: h };
}
