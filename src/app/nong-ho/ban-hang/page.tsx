import { getDb } from "@/data";
import { grams, kgOf, ngay, soKg, thuNgay } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { farmerHome } from "@/services/dashboard";
import { requireUser } from "@/services/session";
import { BaoKg } from "@/ui/bao-kg";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Bán hàng" };
export default async function Page() {
  const u = await requireUser("farmer"), h = await farmerHome(getDb(), u), x = await getDb().read(u, async (r) => ({ k: await farmBook(r), commits: await r.list("commitments", { status: "active" }), allocs: await r.list("allocations", { status: "active" }), rounds: await r.list("sale_rounds") }));
  const mine = x.commits.filter((c) => c.batch_id && x.k.batches.some((b) => b.id === c.batch_id));
  const lines = new Map<string, { round: string; day: string; crop: string; g: number; baskets: Set<string>; done: boolean }>();
  for (const a of x.allocs) { const r = x.rounds.find((y) => y.id === a.round_id)!, key = `${r.id}|${a.crop_id}`, l = lines.get(key) ?? { round: r.name, day: r.harvest_on, crop: x.k.cropName(a.crop_id), g: 0, baskets: new Set<string>(), done: true }; l.g += grams(a.actual_kg ?? a.kg); l.baskets.add(a.preorder_id); l.done &&= a.actual_kg !== null; lines.set(key, l); }
  return (
    <><Title note="Đơn từ sàn tự đổ về đây. Hàng hứa cho khách sỉ do quản lý HTX ghi.">Bán hàng</Title>
      {h.harvest.length > 0 && <section className="mb-8"><h2>Cần hái cho khách</h2><p className="phu mt-1 mb-3">Hái xong bấm báo số kg. Cả HTX báo đủ thì phiếu chốt được ngay, khỏi gọi điện.</p><ul className="grid gap-4 md:grid-cols-2">{h.harvest.map((n) => <BaoKg key={n.roundId + n.batchId + n.reported} h={n} today={h.today} />)}</ul></section>}
      <h2 className="mb-2">Đơn từ sàn</h2>
      {lines.size ? <ul className="the divide-y divide-vien py-1 sm:py-1.5">{[...lines.values()].sort((a, b) => b.day.localeCompare(a.day)).map((l) => <li key={l.round + l.crop} className="flex items-center gap-3 py-3"><div className="flex-1"><p className="font-semibold">{soKg(kgOf(l.g))} {l.crop.toLowerCase()}, {l.baskets.size} giỏ</p><p className="phu">{l.round}, hái {thuNgay(l.day)}</p></div><span className={`chip ${l.done ? "" : "chip-nghe"}`}>{l.done ? "Đã hái" : "Cần hái"}</span></li>)}</ul> : <Empty>Chưa có đơn nào chia cho luống của bạn.</Empty>}
      <h2 className="mt-7 mb-2">Đã hứa cho khách sỉ</h2>
      {mine.length ? <ul className="the divide-y divide-vien py-1 sm:py-1.5">{mine.map((c) => <li key={c.id} className="flex gap-3 py-3"><span className="flex-1 font-semibold">{soKg(c.kg)} {x.k.cropName(c.crop_id).toLowerCase()} cho {c.buyer}</span><span>{ngay(c.deliver_on)}</span></li>)}</ul> : <Empty>Chưa hứa hàng cho ai.</Empty>}</>
  );
}
