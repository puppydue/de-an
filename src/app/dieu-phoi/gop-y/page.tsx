import { answerComplaint } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay, tien } from "@/domain/dates";
import { nameMaps } from "@/services/core";
import { COMPLAINT_LABEL } from "@/services/complaints";
import { orderSummary, orderTotal } from "@/services/market";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Góp ý" };
export default async function Page() {
  const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => { const list = (await r.list("complaints", undefined, 100)).reverse(); return { list, homes: new Map((await r.list("households")).map((h) => [h.id, h])), items: await r.list("preorder_items", { preorder_id: list.map((c) => c.preorder_id) }), names: await nameMaps(r) }; });
  const card = (c: (typeof x.list)[number]) => { const h = x.homes.get(c.household_id), items = x.items.filter((i) => i.preorder_id === c.preorder_id); return (
    <li key={c.id} className="the"><div className="flex flex-wrap items-start gap-2"><h3 className="flex-1">{COMPLAINT_LABEL[c.kind]}, {h?.name}</h3><span className={`chip ${c.status === "open" ? "chip-ot" : "chip-xam"}`}>{c.status === "open" ? c.stage === "coop" ? "Chờ HTX" : c.appealed ? "Khách nhờ xem lại" : "Chờ trả lời" : "Đã trả lời"}</span></div><p className="mt-1">{c.message}</p><p className="phu">Đơn {c.preorder_id}: {orderSummary(items, x.names.crop)}, {tien(orderTotal(items))}. {gioNgay(c.created_at)}{h?.phone && <>. Gọi <a className="lien" href={`tel:${h.phone}`}>{h.phone}</a></>}</p>
      {c.appealed && c.answer && <p className="mt-3 rounded-lg bg-nen p-3">HTX đã trả lời: {c.answer}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c.photo_id && <a href={`/api/anh/${c.photo_id}`} target="_blank"><img src={`/api/anh/${c.photo_id}`} alt="Ảnh khách gửi" className="mt-3 max-h-64 rounded-lg" /></a>}
      {c.status === "open" && c.stage === "coop" ? <p className="phu mt-3">HTX trả lời trước {gioNgay(c.reply_by!)}. Quá giờ thì máy hoàn {tien(c.asked)}.</p> : c.status === "open" ? <ActionForm action={answerComplaint} hidden={{ id: c.id }} className="mt-4 grid gap-4"><Field label="Trả lời khách"><textarea className="o" name="answer" rows={2} required maxLength={1000} /></Field><Field label="Hoàn tiền (đồng)" note={`Khách xin ${tien(c.asked)}. Ghi 0 nếu không hoàn`}><input className="o" name="refund" type="number" inputMode="numeric" min={0} step={1} defaultValue={c.asked} /></Field><Submit className="nut w-full sm:w-auto">Gửi trả lời</Submit></ActionForm> : <p className="mt-3 rounded-xl bg-nen p-3">{c.answer}{c.refund > 0 && <b className="block">Đã hoàn {tien(c.refund)}</b>}</p>}</li>); };
  const open = x.list.filter((c) => c.status === "open" && c.stage === "market"), coop = x.list.filter((c) => c.status === "open" && c.stage === "coop"), closed = x.list.filter((c) => c.status === "closed");
  return <><Title note="Máy hoàn khoản nhỏ có ảnh, HTX trả lời phần còn lại. Chỉ chuyện hai bên chưa thống nhất mới tới đây.">Góp ý của khách</Title>{open.length ? <ul className="grid gap-3">{open.map(card)}</ul> : <Empty>Không có góp ý nào chờ chợ quyết.</Empty>}{coop.length > 0 && <><h2 className="mt-10 mb-4">HTX đang trả lời</h2><ul className="grid gap-4">{coop.map(card)}</ul></>}{closed.length > 0 && <><h2 className="mt-9 mb-3">Đã trả lời</h2><ul className="grid gap-3">{closed.map(card)}</ul></>}</>;
}
