import { getDb } from "@/data";
import { gioNgay, soKg, ThuNgay } from "@/domain/dates";
import { xepLuong } from "@/domain/vuon";
import { currentUser } from "@/services/session";
import { loadShelf } from "@/services/shelf";
import { getSite } from "@/services/site";
import { MuaVu } from "@/ui/mua-vu";
import { Quay } from "@/ui/quay";
import { Site } from "@/ui/site";
import { DemGio } from "@/ui/tuong-tac";
import { VuonDung } from "@/ui/vuon/vuon-dung";
export const metadata = { title: "Rau tuần này" };
export default async function Page() {
  const u = await currentUser(), [s, x] = await Promise.all([getSite(), loadShelf(getDb(), u)]), r = s.round?.round, month = Number(new Date(s.now).toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh", month: "numeric" })), vuon = xepLuong(s.crops.map((c) => ({ id: c.id, leftKg: c.now?.leftKg ?? 0 }))), bien = vuon.cho.map(({ i, id }) => { const c = s.crops.find((y) => y.id === id)!; return { i, id, name: c.name, note: `Còn ${soKg(c.now!.leftKg)}` }; });
  return (
    <Site noi>
      <VuonDung luong={vuon.luong} bien={bien} canh={0}><div className="khung flex flex-col pt-24 pb-8 lg:pt-28"><h1 className="text-[clamp(3rem,1.2rem+7vw,7.4rem)] leading-[1.08] tracking-[-.035em]">Rau tuần này</h1>
        {r ? <><dl className="so-deu mt-6 flex flex-wrap gap-x-9 gap-y-3">{([["Ngày hái", ThuNgay(r.harvest_on)], ["Ngày giao", ThuNgay(r.deliver_on)], ["Nhận đơn tới", gioNgay(r.lock_at)]] as const).map(([k, v], i) => <div key={k} className={i === 2 ? "max-sm:hidden" : ""}><dt className="text-[15px] text-white/80">{k}</dt><dd className="font-dau text-xl font-bold">{v}</dd></div>)}</dl><div className="mt-6 w-full max-w-85"><p className="mb-2 text-[15px] sm:hidden">Nhận đơn tới {gioNgay(r.lock_at)}, còn</p><DemGio until={r.lock_at} now={s.now} /></div></> : <p className="mt-5 text-lg">Chưa có đợt đặt nào đang mở.</p>}</div></VuonDung>
      <div className="gan-la mep-dat"><div className="khung py-10 lg:py-14"><Quay list={x.list} hang={x.hang} guest={u?.role !== "household"} /></div></div>
      <section className="khung py-10 sm:py-16 lg:py-24"><h2 className="tieu-de">Tháng nào gieo rau gì?</h2><p className="mt-2 mb-5 max-w-prose text-mo sm:text-lg">Rau đúng mùa thì dễ trồng, ít phải phun. Lịch này là giả định cho vùng Đà Nẵng.</p><MuaVu crops={s.crops} month={month} /></section>
    </Site>
  );
}
