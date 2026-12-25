import { getDb } from "@/data";
import { grams, kgOf, ngay, soKg, ThuNgay } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { farmerHome } from "@/services/dashboard";
import { requireUser } from "@/services/session";
import { BaoKg } from "@/ui/bao-kg";
import { BangSo, DongSo } from "@/ui/o-so";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Bán hàng" };
export default async function Page() {
  const u = await requireUser("farmer"), h = await farmerHome(getDb(), u), x = await getDb().read(u, async (r) => ({ k: await farmBook(r), commits: await r.list("commitments", { status: "active" }), allocs: await r.list("allocations", { status: "active" }), rounds: await r.list("sale_rounds") }));
  const mine = x.commits.filter((c) => c.batch_id && x.k.batches.some((b) => b.id === c.batch_id));
  const lines = new Map<string, { round: string; day: string; crop: string; cropId: string; g: number; baskets: Set<string>; done: boolean }>();
  for (const a of x.allocs) { const r = x.rounds.find((y) => y.id === a.round_id)!, key = `${r.id}|${a.crop_id}`, l = lines.get(key) ?? { round: r.name, day: r.harvest_on, crop: x.k.cropName(a.crop_id), cropId: a.crop_id, g: 0, baskets: new Set<string>(), done: true }; l.g += grams(a.actual_kg ?? a.kg); l.baskets.add(a.preorder_id); l.done &&= a.actual_kg !== null; lines.set(key, l); }
  return (
    <><Title note="Đơn từ sàn tự đổ về đây. Hàng hứa cho khách sỉ do quản lý HTX ghi.">Bán hàng</Title>
      {h.harvest.length > 0 && <section className="mb-8"><h2>Cần hái cho khách</h2><p className="phu mt-1 mb-3">Hái xong bấm báo số kg. Cả HTX báo đủ thì phiếu chốt được ngay, khỏi gọi điện.</p><ul className="grid gap-4 md:grid-cols-2">{h.harvest.map((n) => <BaoKg key={n.roundId + n.batchId + n.reported} h={n} today={h.today} />)}</ul></section>}
      <h2 className="mb-3">Đơn từ sàn</h2>
      {lines.size ? <BangSo>{[...lines.values()].sort((a, b) => b.day.localeCompare(a.day)).map((l) => <DongSo key={l.round + l.crop} crop={l.cropId} photo={x.k.cropPhoto(l.cropId)} title={l.crop} sub={l.round} so={[["Ngày hái", ThuNgay(l.day)], ["Số kg", soKg(kgOf(l.g))], ["Số giỏ", l.baskets.size]]} end={<span className={`chip ${l.done ? "" : "chip-nghe"}`}>{l.done ? "Đã hái" : "Cần hái"}</span>} />)}</BangSo> : <Empty>Chưa có đơn nào chia cho luống của bạn.</Empty>}
      <h2 className="mt-8 mb-3">Đã hứa cho khách sỉ</h2>
      {mine.length ? <BangSo>{mine.map((c) => <DongSo key={c.id} crop={c.crop_id} photo={x.k.cropPhoto(c.crop_id)} title={x.k.cropName(c.crop_id)} sub={c.buyer} so={[["Đã hứa", soKg(c.kg)], ["Ngày giao", ngay(c.deliver_on)]]} />)}</BangSo> : <Empty>Chưa hứa hàng cho ai.</Empty>}</>
  );
}
