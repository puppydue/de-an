import { ArrowRight, CalendarRange, CookingPot, Sprout } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { gioNgay, soKg, thuNgay, ThuNgay } from "@/domain/dates";
import { ORDER_LABEL, ORDER_STEPS } from "@/domain/order-status";
import { xepLuong } from "@/domain/vuon";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { loadShelf } from "@/services/shelf";
import { khoa, maxOf, r1 } from "@/domain/basket";
import { MuaLai } from "@/ui/mua-lai";
import { Notices } from "@/ui/notices";
import { NapGio, Quay } from "@/ui/quay";
import { Empty, Title } from "@/ui/shell";
import { DemGio } from "@/ui/tuong-tac";
import { VuonDung } from "@/ui/vuon/vuon-dung";
export const metadata = { title: "Chợ" };
export default async function Page({ searchParams }: { searchParams: Promise<{ lai?: string }> }) {
  const { lai } = await searchParams, u = await requireUser("household"), db = getDb(), now = await db.now(), [s, notices] = await Promise.all([loadShelf(db, u), db.read(u, (r) => ownNotices(r, u, true))]), first = s.market.rounds[0]?.round;
  // Đặt lại: bớt đúng phần rau không còn đủ. Khách vẫn phải xem giỏ và bấm đặt.
  const before = lai ? await db.read(u, async (r) => ((await r.get("preorders", lai)) ? r.list("preorder_items", { preorder_id: lai }) : [])) : [], want = new Map<string, number>(), missing: string[] = [];
  for (const i of before) { const id = i.substituted_for ?? i.crop_id; want.set(id, r1((want.get(id) ?? 0) + (i.ordered_kg || i.kg))); }
  const again = [...want].flatMap(([id, kg]) => { const h = s.list.find((x) => x.id === id)?.hang, max = h ? maxOf(h.left) : 0; if (max < kg) missing.push(s.list.find((x) => x.id === id)?.name.toLowerCase() ?? id); return h && max > 0 ? [{ key: khoa(h), kg: Math.min(max, kg) }] : []; });
  const often = s.usual.slice(0, 6).flatMap((x) => { const h = s.list.find((y) => y.id === x.cropId)?.hang; return h && h.left > 0 ? [{ hang: h, kg: Math.min(maxOf(h.left), x.kg), times: x.times }] : []; });
  const vuon = xepLuong(s.list.map((c) => ({ id: c.id, leftKg: c.hang?.left ?? 0 })));
  const don = await db.read(u, async (r) => { const rounds = await r.list("sale_rounds"), o = (await r.list("preorders")).filter((x) => x.status !== "delivered" && x.status !== "cancelled").map((x) => ({ x, on: rounds.find((y) => y.id === x.round_id)!.deliver_on })).sort((a, b) => a.on.localeCompare(b.on))[0]; if (!o) return null; const items = (await r.list("preorder_items", { preorder_id: o.x.id })).filter((i) => i.kg > 0); return { id: o.x.id, on: o.on, status: o.x.status, buoc: ORDER_STEPS.indexOf(o.x.status), rau: items.map((i) => `${soKg(i.kg)} ${s.list.find((c) => c.id === i.crop_id)?.name.toLowerCase() ?? "rau"}`).join(", ") }; });
  return (
    <>{first ? <VuonDung tinh luong={vuon.luong} canh={0} bien={vuon.cho.map(({ i, id }) => { const c = s.list.find((x) => x.id === id)!; return { i, id, name: c.name, note: `Còn ${soKg(c.hang!.left)}` }; })}><div className="vuon-chu"><div data-tranh="con" className="self-start *:w-fit"><h1>Rau sắp hái</h1><dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">{([["Đợt", first.name.replace(/^Đợt /, "")], ["Ngày hái", ThuNgay(first.harvest_on)], ["Ngày giao", ThuNgay(first.deliver_on)]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-white/85">{l}</dt><dd className="font-dau text-xl font-bold">{v}</dd></div>)}</dl><p className="mt-5 mb-2 text-white/90">Khóa đơn lúc {gioNgay(first.lock_at)}, còn</p><div className="!w-full max-w-sm"><DemGio until={first.lock_at} now={now.getTime()} /></div><div className="mt-5 flex flex-wrap gap-2.5"><Link href="/cho/thuc-don" className="nut nut-ma"><CalendarRange className="size-5" aria-hidden="true" />Xếp thực đơn cả tuần</Link><Link href="/cho/mon" className="nut nut-mo"><CookingPot className="size-5" aria-hidden="true" />Món tối nay</Link></div></div></div></VuonDung>
        : <><Title>Rau sắp hái</Title><div className="mb-7"><Empty>Chưa có đợt đặt nào đang mở. Bạn xem rau đang lớn bên dưới nhé.</Empty></div></>}
      <Notices list={notices} max={2} />{lai && <NapGio items={again} missing={missing} />}
      {don && <Link href={`/cho/don/${don.id}`} className="don-toi"><span><span className="phu block">Đơn sắp nhận, {don.id}</span><b className="block font-dau text-2xl font-extrabold">Giao {thuNgay(don.on)}</b><span className="mt-1 block">{don.rau}</span></span><span className="block"><span className="mb-2 flex justify-between gap-4 text-[15px]"><b className="font-semibold text-la-dam">{ORDER_LABEL[don.status]}</b><span className="phu">Bước {don.buoc + 1} trên {ORDER_STEPS.length}</span></span><span className="flex gap-1" aria-hidden="true">{ORDER_STEPS.map((k, i) => <i key={k} className={`h-2.5 flex-1 rounded-full ${i <= don.buoc ? "bg-la" : "bg-vien"}`} />)}</span></span><span className="nut nut-vien mui-ten">{don.status === "placed" ? "Chuyển tiền" : "Xem đơn"}<ArrowRight className="size-5" aria-hidden="true" /></span></Link>}
      {often.length > 0 && <MuaLai items={often} />}
      <h2 className="mb-4 flex items-center gap-2"><Sprout className="size-6 text-la" aria-hidden="true" />Mọi loại rau</h2>
      <Quay list={s.list} hang={s.hang} note={s.market.rounds.length > 1 ? `Đang nhận đặt ${s.market.rounds.length} đợt, tổng ${soKg(r1(s.hang.reduce((t, h) => t + h.left, 0)))}. Thẻ ghi sẵn ngày giao của từng loại.` : undefined} /></>
  );
}
