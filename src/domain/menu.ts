/** Thực đơn một tuần: từ điều nhà mình thích và số rau chợ đang có thật, chọn món cho từng bữa rồi cộng ra rau cần mua. Chạy được cả ở máy chủ lẫn trình duyệt. */
import { maxOf } from "./basket";
import { addDays, diffDays, toUtc } from "./dates";
import { containsAvoided, type DishInfo, type IngredientInfo } from "./dishes";

export interface MenuWish {
  size: number;
  /** Bữa nào nấu ở nhà: 1 = thứ hai … 7 = chủ nhật. */ days: number[];
  /** mot: một món rau; hai: một món canh và một món rau. */ tray: "mot" | "hai";
  /** Kiểu món thích. */ tags: string[];
  /** Món nấu tối đa mấy phút. null = lúc nào cũng được. */ minutes: number | null;
  /** Tiền rau tối đa cả tuần, đồng. null = không giới hạn. */ budget: number | null;
  /** Dị ứng, không ăn. Luôn loại, không bao giờ chỉ "trừ điểm". */ avoid: string[];
  /** Loại rau nhà không thích. */ skipCrops: string[];
}
export interface MenuDish extends DishInfo { minutes: number }
/** Một loại rau của một đợt: giao ngày nào, còn bao nhiêu. */
export interface MenuStock { key: string; cropId: string; name: string; deliverOn: string; left: number; price: number; /** Để tủ lạnh ngon được mấy ngày kể từ ngày giao. */ keep: number }
export interface MenuInput { wish: MenuWish; from: string; dishes: MenuDish[]; ingredients: IngredientInfo[]; stock: MenuStock[]; /** Rau chợ đang cần người đặt. */ hurry: string[]; /** Món AI thấy hợp nhà này. Chỉ cộng điểm. */ liked?: string[] }
export interface MenuPick { dishId: string; cropId: string; /** Đợt lấy rau. */ stock: string; grams: number; money: number; why: string }
export interface MenuDay { date: string; picks: MenuPick[]; /** Vì sao bữa này chưa đủ món. */ missing: string | null }
export interface Menu { days: MenuDay[]; basket: { key: string; cropId: string; name: string; kg: number; money: number; left: number }[]; money: number }

export const TRAY = { mot: "Một món rau", hai: "Canh và món rau" } as const;
export const weekday = (d: string) => new Date(toUtc(d)).getUTCDay() || 7;
const isSoup = (d: { tags: string[] }) => d.tags.some((t) => t === "canh" || t === "lẩu");
const kgOfGrams = (g: number) => Math.ceil(g / 100 - 1e-9) / 10;

/** Món dùng được cho một ô, xếp từ hợp nhất. `used` là các món khác đã có trong tuần. */
export function dishesFor(i: MenuInput, date: string, slot: "canh" | "rau" | "nao", used: (MenuPick & { date: string })[]): (MenuPick & { score: number })[] {
  const { wish } = i, grams = new Map<string, number>(), had = new Set(used.map((u) => u.dishId));
  for (const u of used) grams.set(u.stock, (grams.get(u.stock) ?? 0) + u.grams);
  const spent = costOf(i, used), out: (MenuPick & { score: number })[] = [];
  for (const d of i.dishes) {
    if (!d.approved || had.has(d.id) || (slot === "canh" && !isSoup(d)) || (slot === "rau" && isSoup(d)) || (wish.minutes && d.minutes > wish.minutes)) continue;
    for (const row of i.ingredients.filter((x) => x.dish_id === d.id && !wish.skipCrops.includes(x.crop_id))) for (const s of i.stock) {
      if (s.cropId !== row.crop_id || s.deliverOn > date || diffDays(date, s.deliverOn) > s.keep || containsAvoided(d, [s.name], wish.avoid)) continue;
      const g = row.grams_per_person * wish.size, before = grams.get(s.key) ?? 0, kg = kgOfGrams(before + g);
      if (kg > maxOf(s.left)) continue; // không bao giờ vượt số chợ còn bán
      const money = Math.round((kg - (before ? kgOfGrams(before) : 0)) * s.price);
      if (wish.budget !== null && spent + money > wish.budget) continue;
      const near = used.filter((u) => Math.abs(diffDays(u.date, date)) <= 1), like = d.tags.filter((t) => wish.tags.includes(t)), days = used.filter((u) => u.cropId === s.cropId).length;
      const score = like.length * 30 + (i.liked?.includes(d.id) ? 22 : 0) + (i.hurry.includes(s.cropId) ? 14 : 0) - (row.substitute_for ? 45 : 0)
        - (used.some((u) => u.date === date && u.cropId === s.cropId) ? 60 : 0) - near.filter((u) => u.date !== date && u.cropId === s.cropId).length * 16 - days * 9
        // Rau để được lâu thì dành cho cuối tuần.
        - (s.keep - diffDays(date, s.deliverOn)) * 2 - near.filter((u) => i.dishes.find((x) => x.id === u.dishId)?.tags[0] === d.tags[0] && u.date !== date).length * 5;
      const why = row.substitute_for ? `Nấu bằng ${s.name.toLowerCase()} thay rau gốc` : like.length ? `Nhà mình thích ${like.join(", ")}` : i.hurry.includes(s.cropId) ? `${s.name} đang cần người đặt` : diffDays(date, s.deliverOn) >= 4 ? `${s.name} để được tới hôm nay` : i.liked?.includes(d.id) ? "AI thấy hợp nhà mình" : "Đổi món cho khỏi ngán";
      out.push({ dishId: d.id, cropId: s.cropId, stock: s.key, grams: g, money, why, score });
    }
  }
  return out.sort((a, b) => b.score - a.score || a.dishId.localeCompare(b.dishId) || a.stock.localeCompare(b.stock));
}
const costOf = (i: MenuInput, picks: { stock: string; grams: number }[]) => basketOf(i, picks).reduce((s, b) => s + b.money, 0);
/** Cộng rau của mọi món, làm tròn lên 0,1 kg cho từng loại. */
export function basketOf(i: Pick<MenuInput, "stock">, picks: { stock: string; grams: number }[]): Menu["basket"] {
  return i.stock.flatMap((s) => { const g = picks.filter((p) => p.stock === s.key).reduce((t, p) => t + p.grams, 0), kg = kgOfGrams(g); return g > 0 ? [{ key: s.key, cropId: s.cropId, name: s.name, kg, money: Math.round(kg * s.price), left: s.left }] : []; });
}
export const slotsOf = (w: MenuWish): ("canh" | "rau" | "nao")[] => (w.tray === "hai" ? ["canh", "rau"] : ["nao"]);
/** Chọn món cho cả tuần. Xếp từ cuối tuần về đầu tuần, để rau giữ được lâu còn phần cho mấy ngày cuối. */
export function planWeek(i: MenuInput): Menu {
  const dates = Array.from({ length: 7 }, (_, n) => addDays(i.from, n)).filter((d) => i.wish.days.includes(weekday(d))), days: MenuDay[] = [], used: (MenuPick & { date: string })[] = [];
  for (const date of [...dates].reverse()) {
    const picks: MenuPick[] = [];
    for (const slot of slotsOf(i.wish)) { const best = dishesFor(i, date, slot, used)[0]; if (best) { const { score: _, ...p } = best; picks.push(p); used.push({ ...p, date }); } }
    days.push({ date, picks, missing: picks.length < slotsOf(i.wish).length ? whyMissing(i, date) : null });
  }
  return finish(i, days.reverse());
}
/** Cộng lại giỏ sau khi đổi món. */
export const finish = (i: Pick<MenuInput, "stock">, days: MenuDay[]): Menu => { const basket = basketOf(i, days.flatMap((d) => d.picks)); return { days, basket, money: basket.reduce((s, b) => s + b.money, 0) }; };
function whyMissing(i: MenuInput, date: string): string {
  if (!i.stock.some((s) => s.deliverOn <= date && diffDays(date, s.deliverOn) <= s.keep && s.left > 0)) return "Rau giao tuần này để tới hôm đó không còn ngon. Bữa này đợi rau đợt sau.";
  const free = { ...i, wish: { ...i.wish, budget: null } };
  if (i.wish.budget !== null && slotsOf(i.wish).some((s) => dishesFor(free, date, s, []).length)) return "Đã chạm mức tiền rau bạn chọn.";
  return slotsOf(i.wish).every((s) => dishesFor(free, date, s, []).length) ? "Món hợp nhà mình đã xếp ở ngày khác, bữa này ít món hơn." : "Chợ chưa có món nào hợp mọi điều bạn chọn cho bữa này.";
}
/** Đổi một món: những món còn lại hợp ô đó, đã tính cả rau và tiền của các bữa khác. */
export function swapFor(i: MenuInput, days: MenuDay[], date: string, index: number): MenuPick[] {
  const others = days.flatMap((d) => d.picks.flatMap((p, n) => (d.date === date && n === index ? [] : [{ ...p, date: d.date }]))), seen = new Set<string>(), day = days.find((d) => d.date === date)!, now = day.picks[index];
  const dish = i.dishes.find((d) => d.id === now?.dishId), slot = i.wish.tray === "hai" ? (dish ? (isSoup(dish) ? "canh" : "rau") : "nao") : "nao";
  return dishesFor(i, date, slot, others).filter((p) => p.dishId !== now?.dishId && !seen.has(p.dishId) && !!seen.add(p.dishId)).slice(0, 6).map(({ score: _, ...p }) => p);
}

/** Đọc một câu khách tự viết thành các lựa chọn. Chỉ điền nháp, khách nhìn thấy và sửa được trước khi dùng. */
export function readWish(text: string, tags: string[], crops: { id: string; name: string }[]): Partial<MenuWish> {
  const s = ` ${text.normalize("NFC").toLowerCase().replace(/\s+/g, " ")} `, out: Partial<MenuWish> = {};
  const n = /(\d{1,2}) (?:người|miệng ăn)/.exec(s); if (n && Number(n[1]) >= 1 && Number(n[1]) <= 12) out.size = Number(n[1]);
  const cut = s.split(/[,.;]| nhưng | mà /), no = cut.filter((x) => /không (ăn|thích|dùng)|dị ứng|kiêng|ghét|ngán|chừa/.test(x)), yes = cut.filter((x) => !no.includes(x)).join(" ");
  const liked = tags.filter((t) => yes.includes(` ${t}`)); if (/đồ nước|món nước|có nước/.test(yes) && tags.includes("canh")) liked.push("canh"); if (/ăn chay|đồ chay/.test(yes) && tags.includes("chay")) liked.push("chay"); if (/ít dầu|nhẹ bụng|thanh đạm|người già|em bé|bé nhỏ/.test(yes) && tags.includes("thanh đạm")) liked.push("thanh đạm");
  if (liked.length) out.tags = [...new Set(liked)];
  const skip = crops.filter((c) => no.some((x) => x.includes(c.name.toLowerCase()) || x.includes(c.name.toLowerCase().replace(/^rau /, "")))); if (skip.length) out.skipCrops = skip.map((c) => c.id);
  const avoid = ["tôm", "cua", "cá", "mực", "hải sản", "trứng", "thịt bò", "thịt", "đậu phộng", "đậu nành", "nấm", "mắm tôm"].filter((a) => no.some((x) => new RegExp(`(^|[^\\p{L}])${a}($|[^\\p{L}])`, "u").test(x))); if (avoid.length) out.avoid = avoid;
  const min = /(?:dưới|trong|tối đa|khoảng) (\d{1,2}) phút/.exec(s); if (min) out.minutes = Number(min[1]) <= 15 ? 15 : Number(min[1]) <= 25 ? 25 : null; else if (/bận|nấu nhanh|không có thời gian|đi làm về trễ/.test(s)) out.minutes = 15;
  const k = /(\d{2,3}) ?(?:k|nghìn|ngàn|ngìn)/.exec(s); if (k) out.budget = Number(k[1]) * 1000;
  return out;
}
/** Dựng lại thực đơn đã lưu theo rau đang bán hôm nay. Món nào giờ thiếu rau thì bỏ ra và nói rõ, không tự thay lén. */
export function restoreMenu(i: MenuInput, meals: { date: string; dishes: { dishId: string; cropId: string }[] }[]): Menu & { lost: string[] } {
  const used: (MenuPick & { date: string })[] = [], lost: string[] = [], days = [...meals].sort((a, b) => a.date.localeCompare(b.date)).map((m): MenuDay => {
    const picks = m.dishes.flatMap((x) => { const hit = dishesFor(i, m.date, "nao", used).find((p) => p.dishId === x.dishId && p.cropId === x.cropId); if (!hit) { lost.push(i.dishes.find((d) => d.id === x.dishId)?.name ?? x.dishId); return []; } const { score: _, ...p } = hit; used.push({ ...p, date: m.date }); return [p]; });
    return { date: m.date, picks, missing: picks.length < m.dishes.length ? "Có món không còn đủ rau. Bạn chọn món khác nhé." : null };
  });
  return { ...finish(i, days), lost };
}
