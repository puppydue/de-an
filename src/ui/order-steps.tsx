import type { OrderStatus } from "@/data/types";
import { ORDER_LABEL, ORDER_STEPS } from "@/domain/order-status";
export const StatusChip = ({ s }: { s: OrderStatus }) => <span className={`chip shrink-0 ${s === "cancelled" ? "chip-xam" : s === "placed" ? "chip-nghe" : ""}`}>{ORDER_LABEL[s]}</span>;
export function OrderSteps({ s }: { s: OrderStatus }) {
  const at = ORDER_STEPS.indexOf(s);
  return <ol className="grid grid-cols-7 gap-1" aria-label={`Đơn đang ở bước ${ORDER_LABEL[s]}`}>{ORDER_STEPS.map((x, i) => <li key={x} aria-current={i === at ? "step" : undefined} className="text-center text-[13px] leading-tight"><span className={`mb-1 block h-2.5 rounded-full ${i <= at ? "bg-la" : "bg-vien"}`} /><span className={i === at ? "font-bold" : "max-sm:sr-only"}>{ORDER_LABEL[x]}</span></li>)}</ol>;
}
