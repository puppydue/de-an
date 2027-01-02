import { notFound } from "next/navigation";
import { getDb } from "@/data";
import { thuNgay } from "@/domain/dates";
import { nameMaps } from "@/services/core";
import { orderSummary } from "@/services/market";
import { requireUser } from "@/services/session";
import { PrintButton } from "@/ui/print";
import { siteUrl } from "@/services/dia-chi";
import { Qr } from "@/ui/qr";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Tem QR" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => { const round = await r.get("sale_rounds", id); if (!round) return null; const orders = (await r.list("preorders", { round_id: id })).filter((o) => ["matched", "harvesting", "delivering"].includes(o.status)); return { round, orders, items: await r.list("preorder_items", { preorder_id: orders.map((o) => o.id) }), homes: await r.list("households"), names: await nameMaps(r) }; });
  if (!x) notFound();
  return <><div className="khong-in"><Title note="Dán lên từng giỏ. Khách quét để xem nguồn gốc và xác nhận đã nhận.">Tem {x.round.name}</Title>{x.orders.length > 0 && <PrintButton />}</div>{!x.orders.length && <Empty>Không có giỏ nào cần tem.</Empty>}<ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{x.orders.map((o) => <li key={o.id} className="the break-inside-avoid text-center"><Qr text={`${siteUrl()}/nhan/${o.receipt_token}`} label={`Mã QR đơn ${o.id}`} className="mx-auto w-full max-w-44" /><p className="text-lg leading-snug font-semibold">{x.homes.find((h) => h.id === o.household_id)?.name}</p><p className="text-sm">{orderSummary(x.items.filter((i) => i.preorder_id === o.id), x.names.crop)}</p><p className="phu">Giao {thuNgay(x.round.deliver_on)}</p></li>)}</ul></>;
}
