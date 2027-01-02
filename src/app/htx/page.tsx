import { Banknote, HeartHandshake, Sprout, Store } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { MAU } from "@/domain/chart";
import { diffDays, ngay, soKg, thuNgay, ThuNgay, tien } from "@/domain/dates";
import { getBulletin } from "@/services/bulletin";
import { coopHome } from "@/services/dashboard";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { Bang, CotChong, Khung, ThanhNgang } from "@/ui/bieu-do";
import { Notices } from "@/ui/notices";
import { HangSo, LichLua, MayDaLam, OSo, ViecCanLam } from "@/ui/tong-quan";
import { VuonLam } from "@/ui/vuon/vuon-lam";
import { Weather } from "@/ui/weather";
export const metadata = { title: "Tổng quan HTX" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), [h, b, news] = await Promise.all([coopHome(db, u), getBulletin(db, u, false), db.read(u, (r) => ownNotices(r, u, true))]), next = h.tickets.filter((t) => t.status !== "gathered").at(-1), kinds = [...new Map(h.ahead.flatMap((w) => w.crops).map((c) => [c.id, c.name])).entries()].map(([id, name]) => ({ id, name, kg: h.ahead.reduce((s, w) => s + (w.crops.find((c) => c.id === id)?.kg ?? 0), 0) })).sort((a, c) => c.kg - a.kg);
  // Tối đa ba loại có màu riêng, còn lại gộp thành "Loại khác" để khỏi rối màu.
  const main = kinds.length > 4 ? kinds.slice(0, 3) : kinds.slice(0, 4), series = [...main.map((k, i) => ({ key: k.id, name: k.name, color: MAU[i] as string })), ...(kinds.length > main.length ? [{ key: "khac", name: "Loại khác", rest: true }] : [])], week = (d: string) => `${ngay(d)}`;
  return (
    <><VuonLam lua={h.beds} trong={0} today={h.today} href="/htx/lua"><p className="text-lg text-white/90">{ThuNgay(h.today)}</p><h1 className="mt-1 max-w-[13ch]">{h.coop.name}</h1><p className="mt-3 max-w-md text-lg text-white/90">{next ? `Phiếu ${next.round.toLowerCase()} hái ${thuNgay(next.on)}, cần ${soKg(next.kg)}.` : "Chưa có phiếu hái nào đang chờ."}</p><div className="hai-nut mt-5 flex flex-wrap gap-2.5"><Link href="/htx/phieu" className="nut nut-ma">Mở phiếu hái</Link><Link href="/htx/gieo" className="nut nut-mo">Kế hoạch gieo</Link></div></VuonLam>
      <HangSo><OSo Icon={Sprout} label="Rau đang trồng" value={soKg(h.growing)} note={`${h.beds.length} lứa, ${h.farmers.length} hộ`} href="/htx/lua" /><OSo Icon={Store} label="Còn bán được" value={soKg(h.left)} note={next ? `Phiếu gần nhất hái ${thuNgay(next.on)}` : `Đã trừ dự phòng ${Math.round(h.coop.reserve_rate * 100)}%`} href="/htx/phieu" /><OSo Icon={HeartHandshake} label="Sắp hái chưa ai đặt" value={soKg(h.rescueKg)} note={h.rescueKg ? "Nên gọi khách sỉ" : "Không có rau dư"} href="/htx/cuu-rau" tone={h.rescueKg ? "nghe" : undefined} /><OSo Icon={Banknote} label="Tiền rau đã giao qua chợ" value={tien(h.sales)} note={`Chợ đã trả ${tien(h.paid)}`} href="/htx/tien" /></HangSo>
      <div className="mt-5"><Notices list={news} max={2} /></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start"><div className="grid gap-5"><ViecCanLam tasks={h.tasks} />
        <div className="vuot grid gap-5 sm:max-lg:grid-cols-2"><Khung title="Bốn tuần tới hái được gì?" note="Theo dự báo của từng lứa, chưa trừ phần dự phòng" table={<Bang head={["Tuần từ", ...kinds.map((k) => k.name)]} rows={h.ahead.map((w) => [week(w.week), ...kinds.map((k) => soKg(w.crops.find((c) => c.id === k.id)?.kg ?? 0))])} />}><CotChong title="Rau hái được bốn tuần tới" fmt="kg" series={series} data={h.ahead.map((w, i) => ({ label: i ? week(w.week) : "Tuần này", full: `Tuần từ ${week(w.week)}`, values: Object.fromEntries(series.map((s) => [s.key, w.crops.filter((c) => (s.key === "khac" ? !main.some((m) => m.id === c.id) : c.id === s.key)).reduce((t, c) => t + c.kg, 0)])) }))} /></Khung>
        <Khung title="Rau đã hái đi đâu?" note="8 tuần gần nhất" table={<Bang head={["Tuần từ", "Bán qua chợ", "Khách sỉ", "Không bán được"]} rows={h.weeks.map((w) => [week(w.week), soKg(w.market), soKg(w.bulk), soKg(w.unsold)])} />}><CotChong title="Rau đã hái đi đâu" fmt="kg" series={[{ key: "market", name: "Bán qua chợ" }, { key: "bulk", name: "Khách sỉ" }, { key: "unsold", name: "Không bán được", rest: true }]} data={h.weeks.map((w) => ({ label: week(w.week), full: `Tuần từ ${week(w.week)}`, values: { market: w.market, bulk: w.bulk, unsold: w.unsold } }))} /></Khung>
        <Khung title="Từng hộ đang có bao nhiêu rau?" action={<Link href="/htx/nong-ho" className="lien-nho">Nông hộ</Link>} table={<Bang head={["Hộ", "Lứa", "Đang trồng", "Dự kiến cũ", "Hái thật", "Ghi sổ gần nhất"]} rows={h.farmers.map((f) => [f.name, f.beds, soKg(f.kg), soKg(f.planned), soKg(f.actual), f.last ? ngay(f.last) : "chưa"])} />}><ThanhNgang fmt="kg" rows={[...h.farmers].sort((a, c) => c.kg - a.kg).slice(0, 6).map((f) => ({ key: f.id, name: f.name, value: f.kg, note: `${f.beds} lứa. ${f.last ? diffDays(h.today, f.last) > 6 ? `Chưa ghi sổ ${diffDays(h.today, f.last)} ngày` : `Ghi sổ ngày ${ngay(f.last)}` : "Chưa ghi sổ lần nào"}` }))} /></Khung></div></div>
        <div className="cot-phu grid gap-5"><MayDaLam rows={h.auto} more={{ href: "/htx/tu-dong", label: "Chọn việc máy làm thay" }} /><Weather sky={b.sky} notes={b.notes} /><Link href="/htx/ban-tin" className="nut nut-vien">Mở bản tin nhà nông</Link></div></div>
      {h.beds.length > 0 && <Khung className="mt-5" title="Lịch các lứa" note={`${h.beds.length} lứa đang trồng, lứa hái sớm xếp trên`} action={<Link href="/htx/lua" className="lien-nho">Mở lứa rau</Link>}><LichLua beds={h.beds.slice(0, 12)} today={h.today} href="/htx/lua" /></Khung>}</>
  );
}
