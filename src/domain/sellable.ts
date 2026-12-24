import { grams, kgOf } from "./dates";

/** Mục 4.2: còn bán = max(0, sản lượng × (1 − dự phòng) − đã hứa − đơn đã nhận). */
export function sellableKg(expectedKg: number, reserveRate: number, committedKg: number, orderedKg: number): number {
  return kgOf(Math.max(0, Math.floor(expectedKg * 1000 * (1 - reserveRate) + 1e-6) - grams(committedKg) - grams(orderedKg)));
}

export interface SupplyBatch { id: string; cropId: string; harvestFrom: string; harvestTo: string; quarantineUntil: string | null; growing: boolean }
export interface SupplyRound { id: string; harvestOn: string }

/** Lứa có hái được vào ngày đó không: đúng khoảng ngày và đã hết cách ly. */
export const fitsDate = (b: SupplyBatch, day: string) =>
  b.growing && b.harvestFrom <= day && day <= b.harvestTo && (!b.quarantineUntil || b.quarantineUntil <= day);

/** Mỗi lứa chỉ mở bán ở MỘT đợt: đợt còn mở sớm nhất mà lứa hái kịp. Nhờ vậy không bán trùng một kg ở hai đợt. */
export const roundForBatch = (b: SupplyBatch, openRounds: SupplyRound[]) =>
  [...openRounds].sort((x, y) => x.harvestOn.localeCompare(y.harvestOn) || x.id.localeCompare(y.id)).find((r) => fitsDate(b, r.harvestOn)) ?? null;
