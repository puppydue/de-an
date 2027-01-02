import { PiggyBank, ShoppingBasket, Wallet, Weight } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { soKg, tien } from "@/domain/dates";
import { nameMaps } from "@/services/core";
import { orderDue } from "@/services/market";
import { requireUser } from "@/services/session";
import { DonList, type DonRow } from "@/ui/don-list";
import { Title } from "@/ui/shell";
import { HangSo, OSo } from "@/ui/tong-quan";
export const metadata = { title: "Đơn của tôi" };
export default async function Page({ searchParams }: { searchParams: Promise<{ moi?: string }> }) {
  const { moi } = await searchParams, u = await requireUser("household"), x = await getDb().read(u, async (r) => ({ orders: await r.list("preorders"), items: await r.list("preorder_items"), rounds: await r.list("sale_rounds"), issues: await r.list("order_issues", { status: "pending" }), reviews: await r.list("reviews"), crops: await r.list("crops"), names: await nameMaps(r) }));
  const rows: DonRow[] = [...x.orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o) => { const items = x.items.filter((i) => i.preorder_id === o.id), r = x.rounds.find((y) => y.id === o.round_id)!; return { id: o.id, status: o.status, at: o.created_at.slice(0, 10), round: r.name, deliverOn: r.deliver_on, plan: !!o.weekly_plan_id, total: orderDue(o, items), items: items.filter((i) => i.kg > 0).map((i) => ({ cropId: i.crop_id, name: x.names.crop(i.crop_id), kg: soKg(i.kg), photo: x.crops.find((c) => c.id === i.crop_id)?.photo_id ?? null })), needChoice: x.issues.some((i) => i.preorder_id === o.id), reviewed: x.reviews.some((v) => v.preorder_id === o.id), refundDue: o.refund_due }; });
  const got = x.orders.filter((o) => o.status === "delivered"), mine = x.items.filter((i) => got.some((o) => o.id === i.preorder_id)), wait = rows.filter((r) => r.status === "placed"), due = x.orders.reduce((s, o) => s + o.refund_due, 0);
  return (
    <><Title action={<Link href="/cho" className="nut nut-ma">Đặt rau tiếp</Link>}>Đơn của tôi</Title>
      {moi && <p role="status" className="mb-5 rounded-2xl bg-non px-4 py-3 font-medium text-la-dam">Đã giữ chỗ. Mỗi đợt giao một ngày nên giỏ tách thành từng đơn, bạn chuyển tiền cho từng đơn nhé.</p>}
      {rows.length ? <><HangSo><OSo Icon={Wallet} label="Chờ chuyển tiền" value={tien(wait.reduce((s, r) => s + r.total, 0))} note={wait.length ? `${wait.length} đơn` : "Không có đơn nào"} tone={wait.length ? "nghe" : undefined} /><OSo Icon={ShoppingBasket} label="Đơn đã nhận" value={got.length} /><OSo Icon={Weight} label="Rau đã mua" value={soKg(mine.reduce((s, i) => s + i.kg, 0))} /><OSo Icon={PiggyBank} label={due ? "Chờ hoàn cho bạn" : "Đã chi"} value={tien(due || got.reduce((s, o) => s + orderDue(o, x.items.filter((i) => i.preorder_id === o.id)), 0))} /></HangSo><div className="mt-7"><DonList list={rows} /></div></>
        : <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-vien"><p className="text-lg font-semibold">Chưa có đơn nào</p><Link className="nut mt-4" href="/cho">Vào chợ xem rau</Link></div>}</>
  );
}
