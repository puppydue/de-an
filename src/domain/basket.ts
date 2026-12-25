/** Phép tính của giỏ hàng, dùng chung cho máy chủ và trình duyệt. */
import { soKg } from "./dates";
export interface Hang { round: string; roundName: string; deliverOn: string; lockAt: string; cropId: string; name: string; price: number; left: number; photo: string | null }
export const r1 = (n: number) => Math.round(n * 10) / 10;
/** Số kg lớn nhất đặt được, luôn làm tròn xuống để không vượt số còn lại. */
export const maxOf = (left: number) => Math.max(0, Math.floor(left * 10 + 1e-9) / 10);
export const khoa = (h: { round: string; cropId: string }) => `${h.round}|${h.cropId}`;
/** Các dòng trong giỏ còn bán được; phần vượt số còn lại tự rút xuống và được đánh dấu. */
export const dongGio = (kg: Record<string, number>, hang: Hang[]) => hang.flatMap((h) => { const want = kg[khoa(h)] ?? 0, now = Math.min(want, maxOf(h.left)); return now > 0 ? [{ ...h, kg: now, cut: now < want }] : []; });
/** Nhãn số còn lại trên thẻ rau: [chữ, lớp màu]. */
export function conLai(left: number): [string, string] { return left <= 0 ? ["Hết chỗ đặt", "chip-xam"] : left <= 5 ? [`Sắp hết, còn ${soKg(left)}`, "chip-ot"] : [`Còn ${soKg(left)}`, ""]; }
