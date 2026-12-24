import { addCommitment, cancelCommitment } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Field, Title } from "@/ui/shell";
import { CommitTarget } from "@/ui/commit-target";
export const metadata = { title: "Hàng đã hứa" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = await todayOf(db), x = await db.read(u, async (r) => ({ k: await farmBook(r), list: await r.list("commitments", { status: "active" }) }));
  const label = (id: string) => { const b = x.k.batches.find((y) => y.id === id); return b ? `${x.k.cropName(b.crop_id)}, ${x.k.farmerName(b.farmer_id)}, hái ${ngay(b.harvest_from)}` : id; };
  return (
    <><Title note="Số kg hứa cho khách sỉ được trừ ra trước, phần còn lại mới bán trên chợ.">Hàng đã hứa</Title>
      <ActionForm action={addCommitment} reset className="the mb-6 grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><CommitTarget batches={x.k.batches.filter((b) => b.status === "growing").map((b) => ({ id: b.id, name: label(b.id) }))} crops={x.k.crops} /></div><Field label="Khách sỉ"><input className="o" name="buyer" required maxLength={120} /></Field><Field label="Số kg"><input className="o" type="number" inputMode="decimal" name="kg" min={0.1} step="any" required /></Field><Field label="Ngày giao"><input className="o" type="date" name="on" min={today} required /></Field><div className="self-end"><Submit>Ghi hàng hứa</Submit></div></ActionForm>
      {x.list.length ? <ul className="the divide-y divide-vien py-1 sm:py-1.5">{[...x.list].sort((a, b) => a.deliver_on.localeCompare(b.deliver_on)).map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 py-3"><div className="min-w-48 flex-1"><p className="font-semibold">{soKg(c.kg)} {x.k.cropName(c.crop_id).toLowerCase()} cho {c.buyer}</p><p className="phu">Giao {ngay(c.deliver_on)}. {c.batch_id ? label(c.batch_id) : "Hứa cho vụ sau, dùng để tính kế hoạch gieo"}</p></div><ActionForm action={cancelCommitment} hidden={{ id: c.id }} confirm={`Bỏ ${soKg(c.kg)} đã hứa cho ${c.buyer}?`}><Submit className="nut nut-ot">Bỏ</Submit></ActionForm></li>)}</ul> : <Empty>Chưa hứa hàng cho ai.</Empty>}</>
  );
}
