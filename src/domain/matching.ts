import { grams, kgOf, soKg } from "./dates";

export interface MatchBatch { id: string; cooperativeId: string; cropId: string; sellableKg: number; harvestTo: string }
export interface MatchItem { itemId: string; cropId: string; kg: number }
export interface MatchBasket { id: string; items: MatchItem[] }
export interface Names { cooperative: (id: string) => string; crop: (id: string) => string }
export interface MatchAllocation { basketId: string; itemId: string; batchId: string; cooperativeId: string; cropId: string; kg: number; reason: string }
export interface MatchShortage { basketId: string; itemId: string; cropId: string; kg: number }
export interface MatchResult {
  allocations: MatchAllocation[];
  shortages: MatchShortage[];
  leftovers: { batchId: string; cooperativeId: string; cropId: string; kg: number }[];
}
/** Số kg mỗi HTX mở bán và đã nhận từ trước, dùng khi khớp bổ sung sau lần khớp chính. */
export interface Load { openKg: number; takenKg: number }

/**
 * Mục 4.3. Khớp từng giỏ theo thứ tự đặt trước.
 * Đầu vào `batches` phải là những lứa đã lọc: đúng khoảng ngày, đã hết cách ly, còn kg.
 * Mọi phép cộng trừ làm bằng gam để không lệch số lẻ.
 */
export function matchOrders(batches: MatchBatch[], baskets: MatchBasket[], names: Names, prior: Record<string, Load> = {}): MatchResult {
  const left = new Map(batches.map((b) => [b.id, Math.max(0, grams(b.sellableKg))]));
  const coops = [...new Set(batches.map((b) => b.cooperativeId))].sort();
  const open = new Map(coops.map((c) => [c, prior[c] ? grams(prior[c].openKg) : batches.filter((b) => b.cooperativeId === c).reduce((s, b) => s + left.get(b.id)!, 0)]));
  const taken = new Map(coops.map((c) => [c, prior[c] ? grams(prior[c].takenKg) : 0]));
  const allocations: MatchAllocation[] = [], shortages: MatchShortage[] = [];

  const ratio = (c: string) => (open.get(c)! > 0 ? taken.get(c)! / open.get(c)! : 1);
  const byLoad = (a: string, b: string) => ratio(a) - ratio(b) || a.localeCompare(b);
  const stock = (c: string, crop: string) => batches.filter((b) => b.cooperativeId === c && b.cropId === crop).reduce((s, b) => s + left.get(b.id)!, 0);
  const percent = (c: string) => `${Math.round(ratio(c) * 100)}%`;

  /** Lấy rau ở một HTX, lứa sắp quá lứa lấy trước. */
  const take = (basket: MatchBasket, item: MatchItem, coop: string, want: number, reason: string) => {
    const own = batches.filter((b) => b.cooperativeId === coop && b.cropId === item.cropId).sort((a, b) => a.harvestTo.localeCompare(b.harvestTo) || a.id.localeCompare(b.id));
    let need = want;
    for (const b of own) {
      const g = Math.min(need, left.get(b.id)!);
      if (g <= 0) continue;
      left.set(b.id, left.get(b.id)! - g);
      taken.set(coop, taken.get(coop)! + g);
      allocations.push({ basketId: basket.id, itemId: item.itemId, batchId: b.id, cooperativeId: coop, cropId: item.cropId, kg: kgOf(g), reason });
      need -= g;
    }
    return want - need;
  };

  for (const basket of baskets) {
    const needByCrop = new Map<string, number>();
    for (const i of basket.items) needByCrop.set(i.cropId, (needByCrop.get(i.cropId) ?? 0) + grams(i.kg));
    const whole = coops.filter((c) => [...needByCrop].every(([crop, g]) => stock(c, crop) >= g)).sort(byLoad);

    if (whole.length) {
      const c = whole[0], name = names.cooperative(c);
      const tie = whole.length > 1 && ratio(whole[1]) === ratio(c);
      const reason = whole.length === 1 ? `Chỉ ${name} còn đủ rau để lo trọn giỏ.`
        : tie ? `${whole.length} HTX lo được trọn giỏ và đang nhận đơn ngang nhau, nên chọn ${name} theo thứ tự mã HTX.`
        : `${whole.length} HTX lo được trọn giỏ; chọn ${name} vì đang nhận ít đơn nhất (${percent(c)} số kg mở bán).`;
      for (const item of basket.items) take(basket, item, c, grams(item.kg), reason);
      continue;
    }
    for (const item of basket.items) {
      let need = grams(item.kg);
      const crop = names.crop(item.cropId).toLowerCase();
      const full = coops.filter((c) => stock(c, item.cropId) >= need && need > 0).sort(byLoad);
      if (full.length) {
        const c = full[0];
        take(basket, item, c, need, basket.items.length > 1
          ? `Không HTX nào lo trọn giỏ nên chia theo loại rau; ${names.cooperative(c)} lo phần ${crop}.`
          : `${names.cooperative(c)} còn đủ ${crop}.`);
        continue;
      }
      for (const c of coops.filter((x) => stock(x, item.cropId) > 0).sort(byLoad)) {
        if (need <= 0) break;
        const g = Math.min(need, stock(c, item.cropId));
        need -= take(basket, item, c, g, `Không HTX nào đủ ${crop} cho giỏ này nên gom từng phần; ${names.cooperative(c)} góp ${soKg(kgOf(g))}.`);
      }
      if (need > 0) shortages.push({ basketId: basket.id, itemId: item.itemId, cropId: item.cropId, kg: kgOf(need) });
    }
  }
  return {
    allocations, shortages,
    leftovers: batches.map((b) => ({ batchId: b.id, cooperativeId: b.cooperativeId, cropId: b.cropId, kg: kgOf(left.get(b.id)!) })).filter((l) => l.kg > 0),
  };
}

export interface MatchSummary { orderedKg: number; servedKg: number; baskets: number; fullBaskets: number; shortageKg: number; leftoverKg: number }
export function summarize(batches: MatchBatch[], baskets: MatchBasket[], r: MatchResult): MatchSummary {
  const sum = (xs: { kg: number }[]) => kgOf(xs.reduce((s, x) => s + grams(x.kg), 0));
  const short = new Set(r.shortages.map((s) => s.basketId));
  return { orderedKg: sum(baskets.flatMap((b) => b.items)), servedKg: sum(r.allocations), baskets: baskets.length, fullBaskets: baskets.filter((b) => !short.has(b.id)).length, shortageKg: sum(r.shortages), leftoverKg: sum(r.leftovers) };
}

/**
 * Cách bán để so sánh: mỗi gia đình chỉ mua của một HTX quen, HTX đó thiếu thì chịu thiếu.
 * GIẢ ĐỊNH: khách chia đều cho các HTX, lần lượt theo thứ tự đặt.
 */
export function matchSeparately(batches: MatchBatch[], baskets: MatchBasket[], names: Names): MatchResult {
  const coops = [...new Set(batches.map((b) => b.cooperativeId))].sort();
  const all: MatchResult = { allocations: [], shortages: [], leftovers: [] };
  if (!coops.length) return matchOrders(batches, baskets, names);
  coops.forEach((c, k) => {
    const r = matchOrders(batches.filter((b) => b.cooperativeId === c), baskets.filter((_, i) => i % coops.length === k), names);
    all.allocations.push(...r.allocations); all.shortages.push(...r.shortages); all.leftovers.push(...r.leftovers);
  });
  return all;
}

/** Rau thay: cùng nấu được một món, còn đủ kg. Ưu tiên món khách đã chọn, rồi tới loại còn nhiều nhất. */
export function pickSubstitute(cropId: string, kg: number, chosenDishes: string[], ingredients: { dish_id: string; crop_id: string }[], leftKg: Record<string, number>): string | null {
  const dishes = new Set(ingredients.filter((i) => i.crop_id === cropId).map((i) => i.dish_id));
  const options = new Map<string, boolean>();
  for (const i of ingredients) if (dishes.has(i.dish_id) && i.crop_id !== cropId && (leftKg[i.crop_id] ?? 0) >= kg) options.set(i.crop_id, options.get(i.crop_id) || chosenDishes.includes(i.dish_id));
  return [...options].sort(([a, x], [b, y]) => Number(y) - Number(x) || leftKg[b] - leftKg[a] || a.localeCompare(b))[0]?.[0] ?? null;
}
