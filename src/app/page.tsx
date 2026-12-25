import { ArrowRight, BadgeCheck, NotebookPen, Sprout } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ANH } from "@/config/anh";
import { getDb } from "@/data";
import { soKg, thuNgay } from "@/domain/dates";
import { sceneOf } from "@/domain/recipe";
import { needsSetup } from "@/services/accounts";
import { currentUser, HOME } from "@/services/session";
import { getSite } from "@/services/site";
import { Ruong } from "@/ui/luong";
import { Photo } from "@/ui/photo";
import { Qr, siteUrl } from "@/ui/qr";
import { Site } from "@/ui/site";
import { CropCard } from "@/ui/site-cards";
import { ChuyenGioRau, DemGio, HomNayNauGi, KeoThu, SoiTem, TheTreo, type MonChon } from "@/ui/tuong-tac";

const PICK = ["muong-xao-toi", "cai-xao-nam", "canh-chua-muong", "lau-rau"];
const GIAY = [
  { Icon: Sprout, t: "VietGAP", d: "Quy trình trồng rau an toàn của Việt Nam: đất, nước, thuốc, phân bón đều phải ghi chép. Tổ chức chứng nhận tới tận vườn kiểm tra rồi mới cấp giấy, và giấy có thời hạn." },
  { Icon: BadgeCheck, t: "Hữu cơ", d: "Không dùng thuốc hay phân hóa học tổng hợp, không dùng giống biến đổi gen. Đất phải qua một thời gian chuyển đổi mới được công nhận." },
  { Icon: NotebookPen, t: "Sổ của từng lứa", d: "Giấy nói về cả vườn, còn sổ nói về đúng giỏ rau bạn cầm: gieo ngày nào, phun gì, hết cách ly hôm nào. Lứa nào trên chợ cũng có sổ." },
];
export default async function Home() {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  const s = await getSite(), u = await currentUser(), order = u?.role === "household" ? HOME.household : "/rau", top = Math.max(0, ...s.crops.map((c) => c.now?.leftKg ?? 0)), crops = [...s.crops].sort((a, b) => (b.now?.leftKg ?? 0) - (a.now?.leftKg ?? 0)).slice(0, 4), total = s.crops.reduce((t, c) => t + (c.now?.leftKg ?? 0), 0);
  const dishes: MonChon[] = [...PICK.flatMap((id) => s.dishes.find((d) => d.id === id) ?? []), ...s.dishes.filter((d) => !PICK.includes(d.id))].map((d) => { const c = s.crops.find((x) => x.id === d.cropId)!; return { id: d.id, name: d.name, intro: d.intro, photo: d.photo, hasPhoto: !!ANH[d.id], crop: d.cropId, cropName: c.name, grams: d.grams, price: c.price, tags: d.tags, minutes: d.recipe.minutes, scenes: d.recipe.steps.map(sceneOf) }; });
  return (
    <Site>
      <section className="relative isolate overflow-clip bg-rung text-white">
        <div className="hero-anh absolute inset-0 -z-10"><Photo id="hero" decorative priority className="!absolute inset-0 size-full" sizes="100vw" /></div>
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#06200f]/85 via-[#06200f]/50 to-[#06200f]/25 lg:bg-linear-to-r lg:from-[#06200f]/85 lg:via-[#06200f]/45 lg:to-[#06200f]/5" /><div className="tia-nang absolute -top-10 right-[8%] -z-10 h-[130%] w-1/3 bg-linear-to-b from-[#ffe89a]/50 to-transparent blur-2xl" aria-hidden="true" />
        <div className="khung grid gap-8 pt-14 pb-36 lg:min-h-[720px] lg:grid-cols-[minmax(0,1fr)_350px] lg:items-center lg:gap-16 lg:pt-10 lg:pb-[17vw]">
          <div><h1 className="chu-hero text-[clamp(3.1rem,1.6rem+6.2vw,6.8rem)] leading-[.92] font-black" aria-label="Rau còn trên luống, đặt trước đi!">{"Rau còn trên luống, đặt trước đi!".split(" ").map((w, i) => <span key={i} aria-hidden="true"><span style={{ animationDelay: `${i * 80}ms` }}>{w}&nbsp;</span></span>)}</h1>
            <p className="mt-6 max-w-xl text-lg text-white/90 lg:text-xl">Hợp tác xã quanh Đà Nẵng chỉ hái khi có người đặt. Bạn đặt bao nhiêu, vườn hái bấy nhiêu.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href={order} className="nut nut-ma mui-ten px-7">Xem rau tuần này<ArrowRight className="size-5" aria-hidden="true" /></Link><a href="#soi-tem" className="nut nut-mo px-7">Rau sạch nhìn vào đâu?</a></div></div>
          {s.round && <TheTreo className="mx-auto w-full max-w-[350px]"><div className="tem"><p className="font-dau text-3xl leading-none font-black">Còn {soKg(total)}</p><p className="mt-1.5 text-mo">rau đang chờ người đặt. Khóa đơn sau</p><div className="mt-4"><DemGio until={s.round.round.lock_at} now={s.now} /></div><p className="mt-4 text-[15px]">Hái {thuNgay(s.round.round.harvest_on)}<br />Giao {thuNgay(s.round.round.deliver_on)}</p></div></TheTreo>}
        </div>
        <Ruong className="absolute inset-x-0 bottom-0 h-28 lg:h-auto" />
      </section>

      <section className="bg-[#38230f] text-white"><div className="khung pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><h2 className="tieu-de">Đang chờ bạn trên luống</h2><Link href="/rau" className="mui-ten flex min-h-11 items-center gap-2 font-semibold text-ma">Tất cả rau và mùa gieo<ArrowRight className="size-5" aria-hidden="true" /></Link></div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:grid-rows-2">{crops.map((c, i) => <CropCard key={c.id} c={c} top={top} big={i === 0} className={i === 0 ? "col-span-2 h-[400px] sm:h-[460px] lg:row-span-2 lg:h-[640px]" : i === 3 ? "col-span-2 h-[240px] lg:h-auto" : "h-[290px] lg:h-auto"} />)}</div>
      </div></section>

      <section id="soi-tem" className="gan-la"><div className="khung py-16 lg:py-28"><SoiTem qr={<Qr text={`${siteUrl()}/cach-hoat-dong`} label="Mã QR mẫu" className="size-20 shrink-0" />} />
        <h3 className="mt-20 font-dau text-3xl font-extrabold lg:text-4xl">Đọc giấy chứng nhận thế nào?</h3><div className="mt-6 grid gap-4 lg:grid-cols-3">{GIAY.map(({ Icon, t, d }) => <article key={t} className="giay hien rounded-3xl bg-white p-7 ring-1 ring-vien"><Icon className="size-10 text-[#4f9136]" strokeWidth={1.7} aria-hidden="true" /><h4 className="mt-4 font-dau text-3xl font-extrabold">{t}</h4><p className="phu-giay mt-2 text-mo">{d}</p></article>)}</div>
        <p className="mt-5 max-w-prose text-mo">Giấy của từng hợp tác xã trên chợ do họ tự khai. Chợ chưa kiểm tra lại với nơi cấp. <Link href="/hop-tac-xa" className="font-semibold text-la underline underline-offset-4">Xem từng hợp tác xã</Link></p></div></section>

      <section className="bg-rung py-16 text-white lg:py-24"><h2 className="tieu-de khung mb-10 lg:mb-8">Chuyện một giỏ rau</h2><ChuyenGioRau /></section>

      <section className="khung py-16 lg:py-28"><h2 className="tieu-de max-w-3xl">Chưa hết thuốc thì không ai hái được</h2><p className="mt-3 mb-9 max-w-prose text-lg text-mo">Kéo thanh bên dưới để tua một lứa cải ngọt từ lúc gieo. Số ngày là ví dụ, cách tính thì giống hệt trên chợ.</p><KeoThu /></section>

      <section className="gan-la"><div className="khung py-16 lg:py-28"><div className="mb-7 flex flex-wrap items-end justify-between gap-3"><h2 className="tieu-de">Hôm nay nấu gì?</h2><Link href="/mon" className="mui-ten flex min-h-11 items-center gap-2 font-semibold text-la">Xem {s.dishes.length} món<ArrowRight className="size-5" aria-hidden="true" /></Link></div><HomNayNauGi dishes={dishes} /></div></section>

      <section className="khung pt-16 lg:pt-28"><div className="the-mon relative isolate grid min-h-[460px] items-end overflow-clip rounded-[2rem] text-white"><Photo id="nongdan" decorative className="!absolute inset-0 -z-10 size-full" sizes="1200px" /><div className="absolute inset-0 -z-10 bg-linear-to-t from-[#06200f]/90 to-[#06200f]/10" /><div className="p-7 sm:p-12"><h2 className="tieu-de">Bạn là người trồng?</h2><p className="mt-3 max-w-prose text-lg text-white/90">Ghi sổ bằng vài lần chạm hoặc nói một câu. Biết trước số kg cần hái, và có gợi ý vụ sau nên gieo gì.</p><Link href="/hop-tac-xa" className="nut nut-ma mui-ten mt-7">Dành cho nông hộ và hợp tác xã<ArrowRight className="size-5" aria-hidden="true" /></Link></div></div></section>
    </Site>
  );
}
