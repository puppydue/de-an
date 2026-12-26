import type { OrderStatus } from "@/data/types";

export const ORDER_LABEL: Record<OrderStatus, string> = { placed: "Mới đặt", paid: "Đã trả tiền", locked: "Đã khóa", matched: "Đã khớp HTX", harvesting: "Đang hái", delivering: "Đang giao", delivered: "Đã giao", cancelled: "Đã hủy" };
export const ORDER_STEPS: OrderStatus[] = ["placed", "paid", "locked", "matched", "harvesting", "delivering", "delivered"];
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  placed: ["paid", "cancelled"], paid: ["locked", "cancelled"], locked: ["matched"], matched: ["harvesting", "cancelled"], harvesting: ["delivering", "cancelled"], delivering: ["delivered", "cancelled"], delivered: [], cancelled: [],
};
export const canMove = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);
/** Khách được hủy miễn phí khi đợt chưa khóa và chưa quá giờ khóa. */
export const canCustomerCancel = (status: OrderStatus, lockAt: string, now: Date) => (status === "placed" || status === "paid") && now.toISOString() < new Date(lockAt).toISOString();
