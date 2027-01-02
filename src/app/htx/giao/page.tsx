import { UserPlus } from "lucide-react";
import { assignShipment } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { ShipStatus } from "@/domain/giao-hang";
import { SHIP_LABEL } from "@/domain/giao-hang";
import { nameMaps } from "@/services/core";
import { orderSummary } from "@/services/market";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { CourierForm } from "@/ui/nguoi-giao-form";
import { siteUrl } from "@/services/dia-chi";
import { AutoRefresh, CopyButton } from "@/ui/refresh";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Giao hàng" };
const TONE: Record<ShipStatus, string> = { waiting: "chip-xam", picked: "", moving: "chip-nghe", delivered: "", failed: "chip-ot", returned: "chip-xam" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), now = await db.now(), id = u.cooperative_id!, couriers = await db.read(u, (r) => r.list("couriers"));
  // HTX chỉ thấy giỏ có rau của mình, và chỉ thấy khu, không thấy địa chỉ khách.
  const x = await db.system(async (r) => { const mine = new Set((await r.list("allocations", { cooperative_id: id, status: "active" })).map((a) => a.preorder_id)), live = (await r.list("shipments")).filter((s) => mine.has(s.preorder_id) && (!["delivered", "returned"].includes(s.status) || now.getTime() - Date.parse(s.updated_at) < 86400000)), orders = new Map((await r.list("preorders", { id: live.map((s) => s.preorder_id) })).map((o) => [o.id, o])); return { live, orders, items: await r.list("preorder_items", { preorder_id: [...orders.keys()] }), who: new Map((await r.list("couriers")).map((c) => [c.id, c.name])), names: await nameMaps(r) }; });
  const own = couriers.filter((c) => c.active), xin = couriers.filter((c) => c.pending), treo = x.live.filter((s) => s.carrier === "own" && !s.courier_id);
  return (
    <div className="grid gap-6"><AutoRefresh seconds={60} /><Title note="Người của HTX được ưu tiên chở rau của HTX. Chưa có ai thì người của chợ chở.">Giao hàng</Title>
      {xin.length > 0 && <section className="the-so"><h2>Xin giao rau cho HTX</h2><p className="phu mt-1">Người giao thấy địa chỉ khách, nên hãy gọi hỏi trước khi nhận.</p><ul className="mt-2 divide-y divide-vien">{xin.map((c) => <li key={c.id} className="py-4"><p className="font-semibold">{c.name}, <a className="lien" href={`tel:${c.phone}`}>{c.phone}</a></p><p className="phu">{c.districts.join(", ")}</p><details><summary className="lien-nho">Xem và nhận</summary><div className="mt-3"><CourierForm c={c} /></div></details></li>)}</ul></section>}
      {x.live.length ? <section><h2 className="mb-4">Giỏ đang đi</h2><ul className="so-cai">{x.live.map((s) => { const o = x.orders.get(s.preorder_id)!; return <li key={s.id}><span><b>{o.ship_way === "pickup" ? "Khách tới lấy" : o.ship_district}</b><small>{orderSummary(x.items.filter((i) => i.preorder_id === o.id), x.names.crop)}</small></span><span className="so-cai-tien !text-left"><b className="!font-sans !text-base !font-medium">{s.carrier === "ahamove" ? "Ahamove" : s.carrier === "pickup" ? "Tự lấy" : s.courier_id ? x.who.get(s.courier_id) : "Chưa có người"}</b><small>{o.ship_slot}</small></span><span className="so-cai-buoc"><span className={`chip ${TONE[s.status]}`}>{SHIP_LABEL[s.status]}</span></span>{!s.courier_id && s.carrier === "own" && own.length > 0 && <ActionForm action={assignShipment} hidden={{ id: s.id }} className="col-span-full flex flex-wrap gap-2"><select className="o flex-1" name="to" required defaultValue="" aria-label="Giao cho"><option value="" disabled>Giao cho ai?</option>{own.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><Submit className="nut">Giao</Submit></ActionForm>}</li>; })}</ul></section> : <Empty anh="cho">Chưa có giỏ nào. Chốt phiếu hái xong là giỏ hiện ở đây.</Empty>}
      <section className="the-so"><h2>Người giao của HTX</h2>{treo.length > 0 && !own.length && <p className="mt-2 font-medium text-ot">{treo.length} giỏ chưa ai chở. Thêm người là máy tự chia.</p>}{own.length > 0 && <ul className="mt-2 divide-y divide-vien">{own.map((c) => <li key={c.id} className="py-4"><div className="flex flex-wrap items-center gap-3"><div className="min-w-44 flex-1"><p className="font-semibold">{c.name}</p><p className="phu">{c.phone}. {c.districts.join(", ") || "Mọi khu"}</p></div><CopyButton text={`${siteUrl()}/giao/${c.token}`} label="Chép đường dẫn" /></div><details><summary className="lien-nho">Sửa</summary><div className="mt-3"><CourierForm c={c} /></div></details></li>)}</ul>}
        <details className="mt-3" open={!own.length}><summary className="lien-nho"><UserPlus className="size-5" aria-hidden="true" />Thêm người giao</summary><div className="mt-3"><CourierForm /></div></details><p className="phu mt-3">Gửi đường dẫn cho đúng người đó. Ai có đường dẫn là thấy địa chỉ khách.</p></section></div>
  );
}
