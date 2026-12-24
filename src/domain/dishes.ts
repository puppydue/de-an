export interface DishInfo { id: string; name: string; intro: string; tags: string[]; allergens: string[]; self_prep: string[]; approved: boolean }
export interface IngredientInfo { dish_id: string; crop_id: string; grams_per_person: number; substitute_for: string | null }
export interface Eater { size: number; tastes: string[]; avoid: string[]; meals_per_week: number }
export interface Suggestion { swapped?: boolean; dishId: string; cropId: string; grams: number; intro: string }

const clean = (s: string) => ` ${s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const strip = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const SAME: Record<string, string[]> = { "hải sản": ["tôm", "cua", "cá", "mực"], lạc: ["đậu phộng"], "hột gà": ["trứng"], "đậu hũ": ["đậu nành"], gluten: ["bột mì"], "thịt": ["thịt", "xương", "bò", "heo"] };

/** Món có chứa thứ khách tránh không. Khai không dấu thì so không dấu: thà loại nhầm còn hơn sót món dị ứng. */
export function containsAvoided(dish: DishInfo, cropNames: string[], avoid: string[]): boolean {
  const text = clean([dish.name, ...dish.allergens, ...dish.self_prep, ...cropNames].join(" , "));
  return avoid.flatMap((a) => [a, ...(SAME[clean(a).trim()] ?? [])]).some((a) => {
    const c = clean(a);
    if (!c.trim()) return false;
    return text.includes(c) || (strip(c) === c && strip(text).includes(c));
  });
}

/** Mọi món khách được phép ăn và còn đủ rau. Đây là danh sách DUY NHẤT mà AI được chọn trong đó. */
export function allowedDishes(eater: Eater, dishes: DishInfo[], ingredients: IngredientInfo[], leftKg: Record<string, number>, cropName: (id: string) => string): Suggestion[] {
  return dishes.filter((d) => d.approved).flatMap((d) => {
    const rows = ingredients.filter((i) => i.dish_id === d.id).sort((a, b) => Number(!!a.substitute_for) - Number(!!b.substitute_for));
    const use = rows.find((i) => (leftKg[i.crop_id] ?? 0) * 1000 >= i.grams_per_person * eater.size && !containsAvoided(d, [cropName(i.crop_id)], eater.avoid));
    if (!use) return [];
    return [{ dishId: d.id, cropId: use.crop_id, grams: use.grams_per_person * eater.size, ...(use.substitute_for ? { swapped: true } : {}), intro: use.substitute_for ? `Nấu với ${cropName(use.crop_id).toLowerCase()} thay cho ${cropName(use.substitute_for).toLowerCase()}.` : d.intro }];
  });
}
export const howMany = (meals: number) => Math.min(5, Math.max(3, meals));

/** Chọn theo luật khi không có AI: rau cần bán gấp trước, hợp khẩu vị, món đúng rau gốc, dùng nhiều rau, không lặp một loại quá 2 món. */
export function suggestByRule(eater: Eater, allowed: Suggestion[], dishes: DishInfo[], boosted: string[]): Suggestion[] {
  const tags = new Map(dishes.map((d) => [d.id, d.tags]));
  const score = (s: Suggestion) => (boosted.includes(s.cropId) ? 1e6 : 0) + (tags.get(s.dishId)!.some((t) => eater.tastes.includes(t)) ? 1e5 : 0) + (s.swapped ? 0 : 1e4) + s.grams;
  const sorted = [...allowed].sort((a, b) => score(b) - score(a) || a.dishId.localeCompare(b.dishId));
  const picked: Suggestion[] = [], count: Record<string, number> = {}, n = howMany(eater.meals_per_week);
  for (const s of sorted) if (picked.length < n && (count[s.cropId] ?? 0) < 2) { picked.push(s); count[s.cropId] = (count[s.cropId] ?? 0) + 1; }
  for (const s of sorted) if (picked.length < Math.min(3, n) && !picked.includes(s)) picked.push(s);
  return picked;
}

/** Lọc kết quả AI: chỉ giữ mã có trong danh sách được phép, bỏ câu nói rau chữa bệnh. */
const MEDICAL = /(chữa|trị|bệnh|thuốc|ung thư|tiểu đường|huyết áp|giảm cân|thải độc|giải độc|dạ dày|tim mạch|miễn dịch|táo bón|nhuận tràng|bổ máu|kháng viêm|cholesterol|đường huyết)/i;
export const isMedicalClaim = (s: string) => MEDICAL.test(s.normalize("NFC"));
export function acceptAiPicks(picks: { dish_id: string; intro: string }[], allowed: Suggestion[]): Suggestion[] {
  const seen = new Set<string>();
  return picks.flatMap((p) => {
    const a = allowed.find((x) => x.dishId === p.dish_id);
    if (!a || seen.has(a.dishId)) return [];
    seen.add(a.dishId);
    const intro = p.intro.trim().slice(0, 160);
    return [{ ...a, intro: !intro || isMedicalClaim(intro) ? a.intro : intro }];
  }).slice(0, 5);
}
/** Cộng rau của các món thành giỏ, làm tròn lên 0,1 kg. */
export function basketFromDishes(picks: { cropId: string; grams: number }[]): { cropId: string; kg: number }[] {
  const m = new Map<string, number>();
  for (const p of picks) m.set(p.cropId, (m.get(p.cropId) ?? 0) + p.grams);
  return [...m].map(([cropId, g]) => ({ cropId, kg: Math.ceil(g / 100) / 10 }));
}
