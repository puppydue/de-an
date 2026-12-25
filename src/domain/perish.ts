/** Rau dễ hỏng: để thêm được mấy ngày trên luống, phải giao trong mấy giờ sau khi hái. */
import { addDays } from "./dates";
export interface Shelf { keepDays: number; deliverHours: number; assumed: boolean }
export const shelfOf = (row: { keep_days: number | null; deliver_hours: number | null } | null | undefined, base: { keepDays: number; deliverHours: number }): Shelf => ({ keepDays: row?.keep_days ?? base.keepDays, deliverHours: row?.deliver_hours ?? base.deliverHours, assumed: row?.keep_days == null || row?.deliver_hours == null });
/** Rau mau hỏng đứng trước. */
export const byHurry = <T>(list: T[], hours: (x: T) => number) => list.map((x, i) => ({ x, i })).sort((a, b) => hours(a.x) - hours(b.x) || a.i - b.i).map((y) => y.x);
/** Ngày cuối còn để trên luống được, tính từ ngày hái đã định. */
export const lastDayOnBed = (harvestOn: string, keepDays: number) => addDays(harvestOn, keepDays);
