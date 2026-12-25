import { getDb } from "@/data";
import { gioNgay, ngay, thuNgay } from "@/domain/dates";
import { getMarket } from "@/services/market";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { Basket } from "@/ui/basket";
import { CropPhoto } from "@/ui/photo";
import { Notices } from "@/ui/notices";
import { Empty } from "@/ui/shell";
export const metadata = { title: "Chợ" };
export default async function Page({ searchParams }: { searchParams: Promise<{ lai?: string }> }) {
  const { lai } = await searchParams, u = await requireUser("household"), db = getDb(), m = await getMarket(db), notices = await db.read(u, (r) => ownNotices(r, u, true)), [first, ...later] = m.rounds;
  // Đặt lại: điền sẵn giỏ cũ, bớt đúng phần rau không còn đủ. Khách vẫn phải xem và bấm đặt.
  const before = lai ? await db.read(u, async (r) => ((await r.get("preorders", lai)) ? r.list("preorder_items", { preorder_id: lai }) : [])) : [], again: Record<string, number> = {}, missing: string[] = [];
  for (const i of first ? before : []) { const id = i.substituted_for ?? i.crop_id, o = first.offers.find((x) => x.cropId === id), max = o ? Math.floor(o.leftKg * 10 + 1e-9) / 10 : 0, want = i.ordered_kg || i.kg; if (max > 0) again[id] = Math.min(max, Math.round(((again[id] ?? 0) + want) * 10) / 10); if (max < want) missing.push(id); }
  const when = (r: typeof first) => <p className="phu mb-3">{r.round.name}: hái {thuNgay(r.round.harvest_on)}, giao {thuNgay(r.round.deliver_on)}. Khóa đơn lúc {gioNgay(r.round.lock_at)}.</p>;
  return (
    <><Notices list={notices} max={2} />
      <h1>Rau sắp hái</h1>
      {first ? <>{when(first)}{before.length > 0 && <p role="status" className="mb-4 rounded-xl bg-non px-4 py-3 font-medium text-la-dam">{Object.keys(again).length ? "Đã chọn sẵn như đơn cũ. Xem lại rồi bấm Đặt trước." : "Đợt này không có rau như đơn cũ."}{missing.length > 0 && Object.keys(again).length > 0 && " Có loại không còn đủ như lần trước."}</p>}{first.offers.length ? <Basket key={first.round.id + (lai ?? "")} initial={again} roundId={first.round.id} offers={first.offers} /> : <Empty>Đợt này chưa có rau.</Empty>}</> : <Empty>Chưa có đợt đặt nào đang mở. Bạn xem rau đang lớn bên dưới nhé.</Empty>}
      <h1 className="mt-10">Rau đang lớn</h1>
      {later.map((r) => <section key={r.round.id} className="mb-6">{when(r)}{r.offers.length ? <Basket roundId={r.round.id} offers={r.offers} /> : <Empty>Đợt này chưa có rau.</Empty>}</section>)}
      {m.growing.length > 0 && <><p className="phu mb-3">Chưa mở đặt, đang lớn trên luống:</p><ul className="grid gap-3 sm:grid-cols-2">{m.growing.map((o) => <li key={o.cropId} className="the flex items-center gap-3"><CropPhoto id={o.cropId} photo={o.photo} className="size-16" /><div><h3>{o.name}</h3><p className="phu">{o.cooperatives.join(", ")}. Dự kiến hái {ngay(o.from)}–{ngay(o.to)}</p></div></li>)}</ul></>}
      {!later.length && !m.growing.length && <Empty>Chưa có lứa nào đang lớn.</Empty>}</>
  );
}
