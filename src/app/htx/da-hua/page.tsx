import { addCommitment, cancelCommitment } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { BangSo, DongSo, type So } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
import { CommitTarget } from "@/ui/commit-target";
export const metadata = { title: "Hàng đã hứa" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = await todayOf(db), x = await db.read(u, async (r) => ({ k: await farmBook(r), list: await r.list("commitments", { status: "active" }) }));
  const label = (id: string) => { const b = x.k.batches.find((y) => y.id === id); return b ? `${x.k.cropName(b.crop_id)}, ${x.k.farmerName(b.farmer_id)}, hái ${ngay(b.harvest_from)}` : id; };
  return (
    <><Title note="Số kg hứa cho khách sỉ được trừ ra trước, phần còn lại mới bán trên chợ.">Hàng đã hứa</Title>
      <ActionForm action={addCommitment} reset className="the mb-8 grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><CommitTarget batches={x.k.batches.filter((b) => b.status === "growing").map((b) => ({ id: b.id, name: label(b.id) }))} crops={x.k.crops} /></div><Field label="Khách sỉ"><input className="o" name="buyer" required maxLength={120} /></Field><Field label="Số kg"><input className="o" type="number" inputMode="decimal" name="kg" min={0.1} step="any" required /></Field><Field label="Ngày giao"><input className="o" type="date" name="on" min={today} required /></Field><div className="self-end"><Submit>Ghi hàng hứa</Submit></div></ActionForm>
      {x.list.length ? <BangSo>{[...x.list].sort((a, b) => a.deliver_on.localeCompare(b.deliver_on)).map((c) => { const b = x.k.batches.find((y) => y.id === c.batch_id); return <DongSo key={c.id} crop={c.crop_id} photo={x.k.cropPhoto(c.crop_id)} title={x.k.cropName(c.crop_id)} sub={c.buyer} so={[["Đã hứa", soKg(c.kg)], ["Giao", ngay(c.deliver_on)], ["Lấy từ", b ? x.k.farmerName(b.farmer_id) : "Vụ sau"], ...(b ? [["Hái từ", ngay(b.harvest_from)] as So] : [])]} end={<ActionForm action={cancelCommitment} hidden={{ id: c.id }} confirm={`Bỏ ${soKg(c.kg)} đã hứa cho ${c.buyer}?`}><Submit className="nut nut-ot">Bỏ hứa</Submit></ActionForm>} />; })}</BangSo> : <Empty>Chưa hứa hàng cho ai.</Empty>}</>
  );
}
