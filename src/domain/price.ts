/** Giá thấp nhất nên bán: bán dưới giá này là lỗ tiền đã chi. */
export interface Floor { perKg: number; expense: number; kg: number }
/** Chi ÷ số kg bán được (sau hao hụt), làm tròn LÊN 100 đồng. Chưa ghi chi hoặc chưa có kg thì chưa tính được. */
export function floorPrice(expense: number, kg: number, lossRate = 0): Floor | null {
  const good = kg * (1 - lossRate);
  return expense > 0 && good > 0 ? { perKg: Math.ceil(expense / good / 100 - 1e-9) * 100, expense, kg: Math.round(good * 10) / 10 } : null;
}
