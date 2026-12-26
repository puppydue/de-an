import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ANH } from "@/config/anh";
import { getDb } from "@/data";
import { soKg, ThuNgay } from "@/domain/dates";
import { xepLuong } from "@/domain/vuon";
import { needsSetup } from "@/services/accounts";
import { currentUser, HOME } from "@/services/session";
import { getSite } from "@/services/site";
import { ChuHien } from "@/ui/hien";
import { Photo } from "@/ui/photo";
import { Qr, siteUrl } from "@/ui/qr";
import { Site } from "@/ui/site";
import { SoiTem } from "@/ui/soi-tem";
import { DemGio, HomNayNauGi, type MonChon } from "@/ui/tuong-tac";
import { LuongRau } from "@/ui/vuon/luong-rau";
import { VuRau } from "@/ui/vuon/vu-rau";

const PICK = ["muong-xao-toi", "cai-xao-nam", "canh-chua-muong", "lau-rau"];
export default async function Home() {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  const s = await getSite(), u = await currentUser(), order = u?.role === "household" ? HOME.household : "/rau", crops = [...s.crops].sort((a, b) => (b.now?.leftKg ?? 0) - (a.now?.leftKg ?? 0)).slice(0, 6), vuon = xepLuong(s.crops.map((c) => ({ id: c.id, leftKg: c.now?.leftKg ?? 0 }))), total = s.crops.reduce((t, c) => t + (c.now?.leftKg ?? 0), 0);
  const dishes: MonChon[] = [...PICK.flatMap((id) => s.dishes.find((d) => d.id === id) ?? []), ...s.dishes.filter((d) => !PICK.includes(d.id))].map((d) => { const c = s.crops.find((x) => x.id === d.cropId)!; return { id: d.id, name: d.name, intro: d.intro, photo: d.photo, hasPhoto: !!ANH[d.id], crop: d.cropId, cropName: c.name, grams: d.grams, price: c.price, tags: d.tags, minutes: d.recipe.minutes, acts: d.recipe.steps.map((x) => x.act) }; });
  return (
    <Site noi>
      <VuRau luong={vuon.luong} bien={vuon.cho.map(({ i, id }) => { const c = s.crops.find((x) => x.id === id)!; return { i, id, name: c.name, note: `Còn ${soKg(c.now!.leftKg)}` }; })}>
        <div className="khung flex min-h-[100svh] flex-col pt-24 pb-6 lg:pt-28"><h1 className="chu-hero max-w-[11ch] text-[clamp(3rem,min(1.2rem+7.4vw,15.5svh),7.6rem)] leading-[1.08]" data-tranh aria-label="Rau còn trên luống, đặt trước đi!">{"Rau còn trên luống, đặt trước đi!".split(" ").flatMap((w, i) => [<span key={i} aria-hidden="true"><span style={{ animationDelay: `${i * 80}ms` }}>{w}</span></span>, " "])}</h1>
          <div data-tranh className="dien-vao mt-6 max-w-md" style={{ animationDelay: "500ms" }}><p className="text-lg lg:text-xl">Hợp tác xã quanh Đà Nẵng chỉ hái khi có người đặt. Bạn đặt bao nhiêu, vườn hái bấy nhiêu.</p><div className="mt-5 flex flex-wrap gap-3"><Link href={order} className="nut nut-ma mui-ten px-7">Xem rau tuần này<ArrowRight className="size-5" aria-hidden="true" /></Link><a href="#chang-1" className="nut nut-mo px-7">Xem một vụ rau</a></div></div></div>
      </VuRau>

      <section id="cho-sang-nay" className="mep-dat relative scroll-mt-16 bg-[#0a2c1b] pt-14 text-white lg:pt-20">
        <div className="khung grid gap-8 pb-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end lg:pb-14"><div><ChuHien className="tieu-de">Đang chờ bạn trên luống</ChuHien>{s.round ? <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">{([["Còn nhận đặt", soKg(total)], ["Ngày hái", ThuNgay(s.round.round.harvest_on)], ["Ngày giao", ThuNgay(s.round.round.deliver_on)]] as const).map(([k, v]) => <div key={k}><dt className="text-white/75">{k}</dt><dd className="font-dau text-2xl font-bold">{v}</dd></div>)}</dl> : <p className="mt-4 text-lg text-white/85">Chưa có đợt đặt nào đang mở.</p>}</div>{s.round && <div><p className="mb-2 text-white/85">Khóa đơn sau</p><DemGio until={s.round.round.lock_at} now={s.now} /></div>}</div>
        <LuongRau crops={crops} /><div className="khung flex flex-wrap items-center justify-between gap-4 py-8"><p className="text-white/85">Giá theo kg. Tới giờ khóa đơn, hợp tác xã mới hái.</p><Link href={order} className="nut nut-ma mui-ten">Vào chợ chọn rau<ArrowRight className="size-5" aria-hidden="true" /></Link></div></section>

      <section id="soi-tem" className="gan-la"><div className="khung py-16 lg:py-28"><SoiTem qr={<Qr text={`${siteUrl()}/cach-hoat-dong`} label="Mã QR mẫu" className="size-[17cqw] shrink-0" />} />
        <p className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#cfdcc0] pt-6 text-lg">Còn giấy VietGAP, OCOP, hữu cơ thì đọc chỗ nào?<Link href="/hop-tac-xa#chung-nhan" className="nut nut-vien mui-ten">Xem cách đọc giấy<ArrowRight className="size-5" aria-hidden="true" /></Link></p></div></section>

      <section className="khung py-16 lg:py-28"><div className="mb-7 flex flex-wrap items-end justify-between gap-3"><ChuHien className="tieu-de">Hôm nay nấu gì?</ChuHien><Link href="/mon" className="mui-ten flex min-h-11 items-center gap-2 font-semibold text-la">Xem {s.dishes.length} món<ArrowRight className="size-5" aria-hidden="true" /></Link></div><HomNayNauGi dishes={dishes} /></section>

      <section className="relative isolate -mb-20 grid min-h-[92svh] items-end overflow-clip text-white"><div className="hien-anh absolute inset-0 -z-10"><Photo id="nongdan" decorative className="!absolute inset-0 size-full" sizes="100vw" /><span className="absolute inset-0 bg-linear-to-t from-[#06200f]/95 via-[#06200f]/40 to-transparent" /></div><div className="khung pt-40 pb-16 lg:pb-24"><ChuHien className="text-[clamp(2.9rem,1rem+8vw,8.5rem)] leading-[1.08] tracking-[-.04em]">Bạn là người trồng?</ChuHien><div className="hien-dan mt-7 flex flex-wrap items-end justify-between gap-7"><p className="max-w-lg text-lg text-white/90 lg:text-xl">Ghi sổ bằng vài lần chạm hoặc nói một câu. Biết trước số kg cần hái, và có gợi ý vụ sau nên gieo gì.</p><Link href="/hop-tac-xa" className="nut nut-ma mui-ten">Dành cho nông hộ và hợp tác xã<ArrowRight className="size-5" aria-hidden="true" /></Link></div></div></section>
    </Site>
  );
}
