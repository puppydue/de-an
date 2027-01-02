/** Nhà nào hợp để mời mua một loại rau. Chấm điểm bằng luật, nên luôn nói được vì sao. */
import { diffDays, ngay } from "./dates";
import { allowedDishes, containsAvoided, type DishInfo, type Eater, type IngredientInfo } from "./dishes";

export interface HomeHistory {
  /** Ngày của các đơn có loại rau này, trong khoảng xem lại. */ bought: string[];
  /** Số lần chọn món nấu bằng loại rau này. */ dishTimes: number;
  /** Đơn gần nhất, bất kỳ rau gì. */ lastOrder: string | null;
  /** Đã đặt loại rau này trong đợt đang bán. */ hasNow: boolean;
}
export interface Fit { ok: boolean; score: number; reasons: string[]; /** Từng mua hoặc từng chọn món có rau này. */ habit: boolean }
const NONE = (why: string): Fit => ({ ok: false, score: 0, reasons: [why], habit: false });

/** Thang 100: mua gần đây tối đa 60, từng chọn món có rau này 15, món hợp khẩu vị 15, vẫn đang mua đều 10. */
export function fitHome(eater: Eater, h: HomeHistory, crop: { id: string; name: string }, dishes: DishInfo[], ingredients: IngredientInfo[], today: string, minScore: number): Fit {
  const name = crop.name.toLowerCase();
  if (containsAvoided({ id: "", name: crop.name, intro: "", tags: [], allergens: [], self_prep: [], approved: true }, [], eater.avoid)) return NONE(`Nhà này tránh ${name}`);
  if (h.hasNow) return NONE(`Đã đặt ${name} đợt này`);
  const reasons: string[] = [], last = [...h.bought].sort().at(-1), n = h.bought.length;
  let score = Math.min(60, n * 25);
  if (n) reasons.push(`Mua ${name} ${n} lần, gần nhất ${ngay(last!)}`);
  if (h.dishTimes) { score += 15; reasons.push(`Từng chọn món nấu với ${name}`); }
  const tagged = allowedDishes(eater, dishes, ingredients, { [crop.id]: 1e6 }, () => crop.name).filter((a) => !a.swapped).flatMap((a) => { const d = dishes.find((x) => x.id === a.dishId)!, t = d.tags.find((x) => eater.tastes.includes(x)); return t ? [{ name: d.name, t }] : []; });
  if (tagged.length) { score += 15; reasons.push(`Thích ${tagged[0].t}, hợp món ${tagged[0].name.toLowerCase()}`); }
  if (h.lastOrder && diffDays(today, h.lastOrder) <= 28) { score += 10; if (!n) reasons.push(`Vẫn đặt rau đều, đơn gần nhất ${ngay(h.lastOrder)}`); }
  return { ok: score >= minScore, score, reasons: reasons.length ? reasons : ["Chưa có dấu hiệu hay ăn rau này"], habit: n > 0 || h.dishTimes > 0 };
}

/** Còn được gửi tin mời mua cho nhà này không, xét số tin đã gửi trong ngày và trong 7 ngày. */
export function underCap(sentAt: string[], now: Date, perDay: number, perWeek: number): boolean {
  const since = (ms: number) => sentAt.filter((t) => Date.parse(t) > now.getTime() - ms).length;
  return since(86400000) < perDay && since(7 * 86400000) < perWeek;
}
/** Giờ Việt Nam có nằm trong khung được gửi tin mời mua không. */
/** Giờ hay gặp nhất, cần từ ba lần. Hai giờ bằng nhau thì lấy giờ sớm. */
export function gioNhieu(list: number[]): number | null { if (list.length < 3) return null; const d = new Map<number, number>(); for (const h of list) d.set(h, (d.get(h) ?? 0) + 1); return [...d].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]; }
/** Nhận nhiều tin mà không mở tin nào thì gửi thưa lại, khỏi làm phiền. Danh sách xếp từ mới tới cũ. */
export const nenThua = (tin: { at: string; opened: boolean }[], now: Date, sau: number, cachNgay: number) => tin.length >= sau && tin.slice(0, sau).every((t) => !t.opened) && now.getTime() - Date.parse(tin[0].at) < cachNgay * 86400000;
export const inHours = (now: Date, [from, to]: readonly [number, number] | readonly number[]) => { const h = new Date(now.getTime() + 7 * 3600000).getUTCHours(); return h >= from && h < to; };
