import { BadgeCheck, Banknote, Check, ClipboardList, Lock, PackageCheck, Scissors, Truck, type LucideIcon } from "lucide-react";
import type { OrderStatus } from "@/data/types";
import { gioNgay } from "@/domain/dates";
import { ORDER_LABEL, ORDER_STEPS } from "@/domain/order-status";
const ICON: Record<string, LucideIcon> = { placed: ClipboardList, paid: Banknote, locked: Lock, matched: BadgeCheck, harvesting: Scissors, delivering: Truck, delivered: PackageCheck };
export const StatusChip = ({ s }: { s: OrderStatus }) => <span className={`chip shrink-0 ${s === "cancelled" ? "chip-xam" : s === "placed" ? "chip-nghe" : ""}`}>{ORDER_LABEL[s]}</span>;
/** Đường đi của đơn, có giờ thật của từng bước đã qua. */
export function OrderSteps({ s, times = {}, plan = {} }: { s: OrderStatus; times?: Record<string, string>; /** Ngày hẹn của bước chưa tới. */ plan?: Partial<Record<OrderStatus, string>> }) {
  const at = ORDER_STEPS.indexOf(s);
  return <ol className="grid lg:grid-cols-7" aria-label={`Đơn đang ở bước ${ORDER_LABEL[s]}`}>{ORDER_STEPS.map((x, i) => { const I = ICON[x], past = i < at || s === "delivered", on = i === at; return (
    <li key={x} aria-current={on ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-0 lg:flex-col lg:items-center lg:gap-2 lg:pb-0 lg:text-center">{i < ORDER_STEPS.length - 1 && <span aria-hidden="true" className={`absolute top-10 bottom-0 left-[19px] w-0.5 lg:top-[19px] lg:bottom-auto lg:left-[calc(50%+24px)] lg:h-0.5 lg:w-[calc(100%-48px)] ${i < at ? "bg-la" : "bg-vien"}`} />}
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${past ? "bg-la text-white" : on ? "bg-ma text-rung ring-4 ring-ma/30" : "bg-[#eceeec] text-mo"}`}>{past && !on ? <Check className="size-5" aria-hidden="true" /> : <I className="size-5" aria-hidden="true" />}</span><span className="pt-1.5 leading-tight lg:pt-0"><b className={`block text-[15px] ${i <= at ? "font-semibold" : "font-medium text-mo"}`}>{ORDER_LABEL[x]}</b><span className="phu text-sm">{i <= at && times[x] ? gioNgay(times[x]) : plan[x] ?? ""}</span></span></li>); })}</ol>;
}
