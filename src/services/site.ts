/** Phần ai cũng xem được trên website: rau, món, tên HTX. Không có tên khách hay số riêng của HTX. */
import { getDb } from "@/data";
import { genericRecipe } from "@/domain/recipe";
import { RECIPES } from "@/data/recipes";
import { getMarket, type Offer } from "./market";

export async function getSite() {
  const db = getDb(), m = await getMarket(db);
  const x = await db.system(async (r) => ({ crops: await r.list("crops", { active: true }), dishes: await r.list("dishes", { approved: true }), ing: await r.list("dish_ingredients"), coops: await r.list("cooperatives", { active: true }) }));
  const main = (dishId: string) => x.ing.find((i) => i.dish_id === dishId && !i.substitute_for)!;
  return {
    market: m, round: m.rounds[0] ?? null,
    crops: x.crops.map((c) => ({ id: c.id, name: c.name, photo: c.photo_id, price: c.price_per_kg, sowMonths: c.sow_months, now: m.rounds[0]?.offers.find((o) => o.cropId === c.id) ?? null, later: (m.rounds.slice(1).flatMap((r) => r.offers).concat(m.growing)).find((o: Offer) => o.cropId === c.id) ?? null })),
    now: (await db.now()).getTime(),
    dishes: x.dishes.filter((d) => x.crops.some((c) => c.id === main(d.id)?.crop_id)).map((d) => ({ id: d.id, name: d.name, photo: d.photo_id, intro: d.intro, tags: d.tags, selfPrep: d.self_prep, cropId: main(d.id).crop_id, grams: main(d.id).grams_per_person, allergens: d.allergens, recipe: RECIPES[d.id] ?? genericRecipe(d.tags, x.crops.find((c) => c.id === main(d.id).crop_id)!.name, d.self_prep) })),
    coops: x.coops.map((c) => ({ id: c.id, name: c.name, address: c.address, gather: c.gather_point, certificate: c.certificate, logo: c.logo_id, cert: c.cert, photo: c.photo_id })),
  };
}
export type SiteDish = Awaited<ReturnType<typeof getSite>>["dishes"][number];
export type SiteCrop = Awaited<ReturnType<typeof getSite>>["crops"][number];
