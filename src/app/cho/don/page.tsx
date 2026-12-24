import Link from "next/link";
import { getDb } from "@/data";
import { thuNgay, tien } from "@/domain/dates";
import { nameMaps } from "@/services/core";
import { orderSummary, orderTotal } from "@/services/market";
import { requireUser } from "@/services/session";
import { StatusChip } from "@/ui/order-steps";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Đơn của tôi" };
export default async function Page() {
  const u = await requireUser("household"), x = await getDb().read(u, async (r) => ({ orders: await r.list("preorders"), items: await r.list("preorder_items"), rounds: await r.list("sale_rounds"), issues: await r.list("order_issues", { status: "pending" }), names: await nameMaps(r) }));
  return (
    <><Title>Đơn của tôi</Title>{!x.orders.length && <Empty>Chưa có đơn nào. <Link className="font-semibold underline" href="/cho">Vào chợ xem rau</Link></Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{[...x.orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o) => { const items = x.items.filter((i) => i.preorder_id === o.id), r = x.rounds.find((y) => y.id === o.round_id)!; return (
        <li key={o.id}><Link href={`/cho/don/${o.id}`} className="the block h-full hover:border-la"><span className="flex items-start gap-2"><span className="flex-1 text-lg leading-snug font-semibold">{orderSummary(items, x.names.crop)}</span><StatusChip s={o.status} /></span><span className="phu mt-1 block">{r.name}, giao {thuNgay(r.deliver_on)}{o.weekly_plan_id ? ", gói tuần" : ""}. {tien(orderTotal(items))}</span>{x.issues.some((i) => i.preorder_id === o.id) && <span className="chip chip-ot mt-2">Cần bạn chọn</span>}{o.status === "placed" && <span className="mt-2 block font-semibold underline">Mở để chuyển tiền</span>}</Link></li>); })}</ul></>
  );
}
