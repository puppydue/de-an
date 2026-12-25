import { CalendarRange, CookingPot, Sprout } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { gioNgay, soKg, ThuNgay } from "@/domain/dates";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { loadShelf } from "@/services/shelf";
import { khoa, maxOf, r1 } from "@/domain/basket";
import { MuaLai } from "@/ui/mua-lai";
import { Notices } from "@/ui/notices";
import { NapGio, Quay } from "@/ui/quay";
import { Photo } from "@/ui/photo";
import { Empty } from "@/ui/shell";
import { DemGio } from "@/ui/tuong-tac";
export const metadata = { title: "Chợ" };
export default async function Page({ searchParams }: { searchParams: Promise<{ lai?: string }> }) {
  const { lai } = await searchParams, u = await requireUser("household"), db = getDb(), now = await db.now(), [s, notices] = await Promise.all([loadShelf(db, u), db.read(u, (r) => ownNotices(r, u, true))]), first = s.market.rounds[0]?.round;
  // Đặt lại: bớt đúng phần rau không còn đủ. Khách vẫn phải xem giỏ và bấm đặt.
  const before = lai ? await db.read(u, async (r) => ((await r.get("preorders", lai)) ? r.list("preorder_items", { preorder_id: lai }) : [])) : [], want = new Map<string, number>(), missing: string[] = [];
  for (const i of before) { const id = i.substituted_for ?? i.crop_id; want.set(id, r1((want.get(id) ?? 0) + (i.ordered_kg || i.kg))); }
  const again = [...want].flatMap(([id, kg]) => { const h = s.list.find((x) => x.id === id)?.hang, max = h ? maxOf(h.left) : 0; if (max < kg) missing.push(s.list.find((x) => x.id === id)?.name.toLowerCase() ?? id); return h && max > 0 ? [{ key: khoa(h), kg: Math.min(max, kg) }] : []; });
  const often = s.usual.slice(0, 6).flatMap((x) => { const h = s.list.find((y) => y.id === x.cropId)?.hang; return h && h.left > 0 ? [{ hang: h, kg: Math.min(maxOf(h.left), x.kg), times: x.times }] : []; });
  return (
    <><Notices list={notices} max={2} />
      {lai && <NapGio items={again} missing={missing} />}
      {first ? <section className="relative isolate mb-7 grid gap-5 overflow-clip rounded-[2rem] bg-rung p-5 text-white sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center"><Photo id="vuon" decorative priority className="!absolute inset-0 -z-10 size-full opacity-35" sizes="1200px" />
        <div><h1 className="text-[clamp(2.2rem,1.6rem+2.6vw,3.6rem)] leading-none font-black">Rau sắp hái</h1><dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">{([["Đợt", first.name.replace(/^Đợt /, "")], ["Ngày hái", ThuNgay(first.harvest_on)], ["Ngày giao", ThuNgay(first.deliver_on)]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-white/80">{l}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}</dl><div className="mt-4 flex flex-wrap gap-2"><Link href="/cho/thuc-don" className="nut nut-ma"><CalendarRange className="size-5" aria-hidden="true" />Xếp thực đơn cả tuần</Link><Link href="/cho/mon" className="nut nut-mo"><CookingPot className="size-5" aria-hidden="true" />Món tối nay</Link></div></div>
        <div className="rounded-3xl bg-white/12 p-4 backdrop-blur-sm"><p className="mb-2 text-[15px]">Khóa đơn lúc {gioNgay(first.lock_at)}, còn</p><DemGio until={first.lock_at} now={now.getTime()} /></div></section>
        : <div className="mb-7"><h1 className="mb-3">Rau sắp hái</h1><Empty>Chưa có đợt đặt nào đang mở. Bạn xem rau đang lớn bên dưới nhé.</Empty></div>}
      {often.length > 0 && <MuaLai items={often} />}
      <h2 className="mb-4 flex items-center gap-2"><Sprout className="size-6 text-la" aria-hidden="true" />Mọi loại rau</h2>
      <Quay list={s.list} hang={s.hang} note={s.market.rounds.length > 1 ? `Đang nhận đặt ${s.market.rounds.length} đợt, tổng ${soKg(r1(s.hang.reduce((t, h) => t + h.left, 0)))}. Thẻ ghi sẵn ngày giao của từng loại.` : undefined} /></>
  );
}
