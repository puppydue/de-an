import Link from "next/link";
import { getDb } from "@/data";
import { soKg, thuNgay, vnDate } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { leftoversByBatch, loadSupply } from "@/services/supply";
import { weatherAhead } from "@/services/weather";
import { BatchHead } from "@/ui/batch";
import { Notices } from "@/ui/notices";
import { Empty, Title } from "@/ui/shell";
import { Weather } from "@/ui/weather";
export const metadata = { title: "Lứa rau" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = vnDate(await db.now());
  const x = await db.read(u, async (r) => ({ k: await farmBook(r), notices: await ownNotices(r, u, true), coop: (await r.get("cooperatives", u.cooperative_id!))! }));
  // Tính chung cả chợ rồi chỉ giữ lại các lứa của HTX này.
  const s = await db.system(async (r) => { const all = await loadSupply(r), own = all.batches.filter((b) => b.batch.cooperative_id === u.cooperative_id); return { own, left: (await leftoversByBatch(r, all, today)).filter((l) => l.batch.cooperative_id === u.cooperative_id) }; });
  const ahead = await db.system(async (r) => weatherAhead(r, await db.now()));
  const live = x.k.batches.filter((b) => b.status === "growing");
  return (
    <><Title note={`${live.length} lứa đang trồng. Phần dự phòng ${Math.round(x.coop.reserve_rate * 100)}% không đem bán.`}>{x.coop.name}</Title>
      <Notices list={x.notices} max={3} /><Weather ahead={ahead} />
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:hidden"><Link href="/htx/rau" className="nut nut-vien">Rau và sổ cũ</Link><Link href="/htx/da-hua" className="nut nut-vien">Hàng đã hứa cho khách sỉ</Link><Link href="/htx/nong-ho" className="nut nut-vien">Nông hộ và luống</Link><Link href="/htx/tien" className="nut nut-vien">Tiền chợ trả HTX</Link></div>
      <div className="grid gap-4 md:grid-cols-2">{live.map((b) => {
        const y = s.own.find((o) => o.batch.id === b.id)!, left = s.left.find((l) => l.batch.id === b.id)?.kg ?? 0;
        return <article key={b.id} className="the"><BatchHead b={b} crop={x.k.cropName(b.crop_id)} photo={x.k.cropPhoto(b.crop_id)} place={`${x.k.farmerName(b.farmer_id)}, ${x.k.plotName(b.plot_id).toLowerCase()}`} today={today} />
          <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-nen p-3 text-center text-sm"><div><dt>Đã hứa sỉ</dt><dd className="text-lg font-bold">{soKg(y.committedKg)}</dd></div><div><dt>{y.round ? "Khách đặt*" : "Đơn đã khớp"}</dt><dd className="text-lg font-bold">{soKg(y.round ? Math.round((y.leftKg - left) * 1000) / 1000 : y.allocatedKg)}</dd></div><div><dt>Còn bán</dt><dd className="text-lg font-bold">{soKg(y.round ? left : y.leftKg)}</dd></div></dl>
          <p className="phu mt-1">{y.round ? `Đang bán ở ${y.round.name}, hái ${thuNgay(y.round.harvest_on)}. *Tạm tính, chốt khi khóa đợt.` : "Chưa vào đợt đang mở nào."}</p>
          <Link href={`/htx/lua/${b.id}`} className="nut nut-vien mt-3 w-full">Sửa dự báo, xem sổ</Link></article>;
      })}</div>{!live.length && <Empty>HTX chưa có lứa nào đang trồng.</Empty>}</>
  );
}
