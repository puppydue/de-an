import { Camera, CalendarClock, Mic, Newspaper, NotebookPen, Sprout, Store, WandSparkles } from "lucide-react";
import Link from "next/link";
import { getAi } from "@/ai";
import { getDb } from "@/data";
import { doc } from "@/domain/chart";
import { soKg, thuNgay, ThuNgay } from "@/domain/dates";
import { getBulletin } from "@/services/bulletin";
import { farmerHome } from "@/services/dashboard";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { Bang, CotChong, Khung, ThanhNgang } from "@/ui/bieu-do";
import { Notices } from "@/ui/notices";
import { HangSo, LichLua, OSo, ViecCanLam } from "@/ui/tong-quan";
import { VuonLam } from "@/ui/vuon/vuon-lam";
import { Weather } from "@/ui/weather";
export const metadata = { title: "Hôm nay" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), [h, b, news] = await Promise.all([farmerHome(db, u), getBulletin(db, u, false), db.read(u, (r) => ownNotices(r, u, true))]), next = [...h.beds].filter((x) => x.from >= h.today).sort((x, y) => x.from.localeCompare(y.from))[0], money = h.money.some((m) => m.income || m.expense);
  const MAY = [["/nong-ho/noi", Mic, "Nói để ghi sổ", getAi() ? "AI nghe câu nói, điền nháp" : "Máy nghe câu nói, điền nháp"], ["/nong-ho/mua-vu", Camera, "Chụp nhãn thuốc", "Tự lấy số ngày cách ly"], ["/nong-ho/gieo", Sprout, "Chụp gói hạt", "Tự chọn loại rau, tên giống"], ["/nong-ho/ban-tin", Newspaper, "Bản tin nhà nông", "Thời tiết, giá, đất, nên gieo gì"]] as const;
  return (
    <><VuonLam lua={h.beds} trong={h.freePlots} today={h.today} href="/nong-ho/lua"><p className="text-lg text-white/90">{ThuNgay(h.today)}</p><h1 className="mt-1 max-w-[13ch]">Chào {u.name}</h1><p className="mt-3 max-w-md text-lg text-white/90">{next ? `${next.crop} ở ${next.plot.toLowerCase()} hái được từ ${thuNgay(next.from)}.` : h.beds.length ? "Rau trên luống đang tới lứa hái." : "Vườn đang trống. Gieo lứa đầu tiên nhé."}</p><div className="hai-nut mt-5 flex flex-wrap gap-2.5"><Link href="/nong-ho/noi" className="nut nut-ma"><Mic className="size-5" aria-hidden="true" />Nói để ghi</Link><Link href="/nong-ho/gieo" className="nut nut-mo">Gieo lứa mới</Link></div></VuonLam>
      <HangSo><OSo Icon={Sprout} label="Lứa đang trồng" value={h.beds.length} note={h.freePlots ? `${h.freePlots} luống đang trống` : "Luống nào cũng có rau"} href="/nong-ho/mua-vu" /><OSo Icon={CalendarClock} label="Hái trong 14 ngày" value={soKg(h.soonKg)} note={next ? `Gần nhất ${next.crop.toLowerCase()}, ${thuNgay(next.from)}` : undefined} href="/nong-ho/mua-vu" /><OSo Icon={Store} label="Khách đã đặt, chờ hái" value={soKg(h.harvest.reduce((s, x) => s + x.kg, 0))} note={h.openKg > 0 ? `Còn ${soKg(h.openKg)} chưa ai đặt` : undefined} href="/nong-ho/ban-hang" /><OSo Icon={NotebookPen} label="Dòng sổ tuần này" value={h.notes} note={h.voice ? `${h.voice} dòng ghi bằng giọng nói` : "Chưa ghi bằng giọng nói lần nào"} href="/nong-ho/nhat-ky" tone={h.notes ? undefined : "nghe"} /></HangSo>
      <div className="mt-5"><Notices list={news} max={2} /></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
        <div className="grid gap-5"><ViecCanLam tasks={h.tasks} empty="Hôm nay chưa có việc gì gấp. Ra vườn ngó một vòng là được." />
          {h.beds.length > 0 && <Khung title="Lứa nào hái trước?" action={<Link href="/nong-ho/mua-vu" className="lien-nho">Mở mùa vụ</Link>}><LichLua beds={h.beds} today={h.today} href="/nong-ho/lua" /></Khung>}
        <div className="vuot grid gap-5 sm:max-lg:grid-cols-2"><Khung title="Thu và chi từng tháng" action={<Link href="/nong-ho/thu-chi" className="lien-nho">Ghi thu chi</Link>} table={money ? <Bang head={["Tháng", "Thu", "Chi", "Còn"]} rows={h.money.map((m) => [`Tháng ${Number(m.month.slice(5))}`, doc(m.income, "tien"), doc(m.expense, "tien"), doc(m.income - m.expense, "tien")])} /> : undefined}><CotChong title="Thu và chi từng tháng" side fmt="tien" series={[{ key: "thu", name: "Thu" }, { key: "chi", name: "Chi" }]} data={h.money.map((m) => ({ label: `T${Number(m.month.slice(5))}`, full: `Tháng ${Number(m.month.slice(5))}`, values: { thu: m.income, chi: m.expense }, note: `còn ${doc(m.income - m.expense, "tien")}` }))} /></Khung>
        <Khung title="Rau nào có lời nhất?" note="Tiền còn lại trên mỗi m², các lứa đã hái xong" table={h.crops.length ? <Bang head={["Rau", "Số lứa", "Đã hái", "Còn lời"]} rows={h.crops.map((c) => [c.name, c.times, soKg(c.kg), doc(c.net, "tien")])} /> : undefined}><ThanhNgang fmt="tien" rows={h.crops.slice(0, 5).map((c) => ({ key: c.cropId, name: c.name, value: Math.round(c.perM2), note: `${c.times} lứa, ${soKg(c.kg)}` }))} /></Khung></div></div>
        <div className="cot-phu grid gap-5"><Weather sky={b.sky} notes={b.notes} />
          <section className="rounded-3xl bg-rung p-5 text-white sm:p-6"><h2 className="flex items-center gap-2 text-[1.3rem]"><WandSparkles className="size-6 text-ma" aria-hidden="true" />Máy làm giúp bạn</h2><ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-1">{MAY.map(([href, I, t, d]) => <li key={href + t}><Link href={href} className="flex h-full gap-x-3.5 gap-y-2.5 rounded-2xl bg-white/10 p-3 transition-colors hover:bg-white/20 max-sm:flex-col sm:items-center"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ma text-rung"><I className="size-5.5" aria-hidden="true" /></span><span className="leading-tight"><b className="font-semibold">{t}</b><span className="mt-0.5 block text-sm text-white/80">{d}</span></span></Link></li>)}</ul><p className="mt-3 text-sm text-white/80">Máy cũng tự tính ngày hái mỗi sáng theo thời tiết, và tự khóa ngày hái khi còn cách ly thuốc.</p></section></div>
      </div></>
  );
}
