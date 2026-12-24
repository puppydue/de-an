import { diffDays } from "./dates";

export type RescueStage = "none" | "feature" | "message" | "call" | "decide";
/** Mục 4.4: còn bao nhiêu ngày tới ngày hái thì làm gì với rau chưa có người đặt. */
export function rescueStage(today: string, harvestOn: string, leftKg: number): RescueStage {
  if (leftKg <= 0) return "none";
  const n = diffDays(harvestOn, today);
  return n <= 0 ? "decide" : n <= 1 ? "call" : n <= 3 ? "message" : n <= 7 ? "feature" : "none";
}
export const RESCUE_LABEL: Record<RescueStage, string> = {
  none: "Chưa cần làm gì",
  feature: "Đang được đưa lên đầu phần gợi ý món",
  message: "Đã soạn tin cứu rau cho nhà hay ăn món này",
  call: "Nên gọi quán ăn, bếp ăn trong danh bạ",
  decide: "Tới ngày hái: chỉ hái số đã đặt, HTX quyết định phần còn lại",
};
