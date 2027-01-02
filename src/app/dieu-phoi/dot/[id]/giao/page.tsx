import Link from "next/link";
import { notFound } from "next/navigation";
import { receiveOrder } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { thuNgay } from "@/domain/dates";
import { shelves } from "@/services/coop-crops";
import { nameMaps } from "@/services/core";
import { orderSummary } from "@/services/market";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { ActionForm, Submit } from "@/ui/form";
import { StatusChip } from "@/ui/order-steps";
import { Photo } from "@/ui/photo";
import { PrintButton } from "@/ui/print";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Danh sách giao" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await requireUser("coordinator"), db = getDb(), s = await db.system(getSettings);
  const x = await db.read(u, async (r) => { const round = await r.get("sale_rounds", id); if (!round) return null; const orders = (await r.list("preorders", { round_id: id })).filter((o) => ["matched", "harvesting", "delivering", "delivered"].includes(o.status)); return { round, orders, items: await r.list("preorder_items", { preorder_id: orders.map((o) => o.id) }), homes: new Map((await r.list("households")).map((h) => [h.id, h])), names: await nameMaps(r), allocs: await r.list("allocations", { round_id: id, status: "active" }), shelf: await shelves(r) }; });
  if (!x) notFound();
  const hurry = (o: (typeof x.orders)[number]) => Math.min(...x.allocs.filter((a) => a.preorder_id === o.id).map((a) => x.shelf(a.cooperative_id, a.crop_id).deliverHours), 999), first = Math.min(...x.orders.map(hurry)), slow = x.orders.some((o) => hurry(o) > first), area = (o: (typeof x.orders)[number]) => x.homes.get(o.household_id)?.district ?? "Khác", groups = [...Map.groupBy([...x.orders].sort((a, b) => hurry(a) - hurry(b) || (a.ship_address ?? "").localeCompare(b.ship_address ?? "", "vi", { numeric: true })), area)].sort((a, b) => a[0].localeCompare(b[0], "vi")), left = x.orders.filter((o) => o.status !== "delivered").length;
  // Chỉ lúc đang giao, và chỉ khi giao đúng về nhà chứ không phải địa chỉ khác.
  const gate = (o: (typeof x.orders)[number]) => { const h = x.homes.get(o.household_id); return o.status === "delivering" && h?.gate_photo && h.address && o.ship_address?.includes(h.address) ? h.gate_photo : null; };
  return (
    <><div className="khong-in"><Title note={`Giao ${thuNgay(x.round.deliver_on)}${s.deliveryHours ? `, ${s.deliveryHours}` : ""}. Còn ${left} trên ${x.orders.length} giỏ chưa giao.`}>Danh sách giao, {x.round.name}</Title>{x.orders.length > 0 && <div className="mb-6 flex flex-wrap gap-3"><PrintButton label="In danh sách" /><Link href={`/dieu-phoi/dot/${id}/tem`} className="nut nut-vien">In tem QR</Link></div>}</div>
      <h1 className="hidden print:block">Giao {thuNgay(x.round.deliver_on)}, {x.round.name}</h1>
      {!x.orders.length && <Empty>Chưa có giỏ nào. Danh sách có sau khi khóa đợt.</Empty>}
      <div className="grid gap-7">{groups.map(([name, list]) => <section key={name}><h2 className="mb-2">{name}, {list.length} giỏ</h2><ul className="the divide-y divide-vien py-1">{list.map((o) => <li key={o.id} className="flex break-inside-avoid flex-wrap items-start gap-3 py-3.5"><span className="hidden size-5 shrink-0 border border-muc print:block" /><div className="flex-1 basis-60">{slow && hurry(o) === first && <span className="chip chip-nghe mb-1">Giao trước, trong {first} giờ sau khi hái</span>}<p className="font-semibold">{o.ship_name ?? x.homes.get(o.household_id)?.name}</p><p>{o.ship_address ?? "Chưa có địa chỉ"}</p>{o.ship_note && <p className="phu">Lưu ý: {o.ship_note}</p>}<p className="phu">{orderSummary(x.items.filter((i) => i.preorder_id === o.id), x.names.crop)}, {o.id}</p><p className="mt-1 flex flex-wrap gap-x-5">{o.ship_phone && <a className="inline-flex min-h-11 items-center font-semibold text-la lien" href={`tel:${o.ship_phone}`}>{o.ship_phone}</a>}{o.ship_address && <a className="khong-in inline-flex min-h-11 items-center font-semibold text-la lien" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.ship_address}, Đà Nẵng`)}`}>Mở bản đồ</a>}</p>{gate(o) && <details className="khong-in"><summary className="lien-nho">Xem ảnh cổng nhà</summary><Photo id="cong" photo={gate(o)} className="mt-2 aspect-[4/3] w-full max-w-sm rounded-2xl" sizes="380px" /></details>}</div><div className="khong-in grid justify-items-end gap-2"><StatusChip s={o.status} />{o.status === "delivering" && <ActionForm action={receiveOrder} hidden={{ id: o.id }}><Submit className="nut">Đã giao</Submit></ActionForm>}</div></li>)}</ul></section>)}</div></>
  );
}
