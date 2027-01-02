import { LogoHtx } from "@/ui/logo-htx";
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
import { siteUrl } from "@/services/dia-chi";
import { Qr } from "@/ui/qr";
import { Site } from "@/ui/site";
import { SoiTem } from "@/ui/soi-tem";
import { DemGio, HomNayNauGi, type MonChon } from "@/ui/tuong-tac";
import { LuongRau } from "@/ui/vuon/luong-rau";
import { VuRau } from "@/ui/vuon/vu-rau";

const PICK = ["muong-xao-toi", "cai-xao-nam", "canh-chua-muong", "lau-rau"];
export default async function Home() {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  const s = await getSite(), u = await currentUser(), order = u?.role === "household" ? HOME.household : "/rau", crops = [...s.crops].sort((a, b) => (b.now?.leftKg ?? 0) - (a.now?.leftKg ?? 0)).slice(0, 6), vuon = xepLuong(s.crops.map((c) => ({ id: c.id, leftKg: c.now?.leftKg ?? 0 }))), total = s.crops.reduce((t, c) => t + (c.now?.leftKg ?? 0), 0);
  const dishes: MonChon[] = [...PICK.flatMap((id) => s.dishes.find((d) => d.id === id) ?? []), ...s.dishes.filter((d) => !PICK.includes(d.id))].map((d) => { const c = s.crops.find((x) => x.id === d.cropId)!; return { id: d.id, name: d.name, intro: d.intro, photo: d.photo, hasPhoto: !!ANH[d.id], crop: d.cropId, cropName: c.name, grams: d.grams, price: c.price, minutes: d.recipe.minutes }; });
  return (
    <Site noi>
      <VuRau luong={vuon.luong} bien={vuon.cho.map(({ i, id }) => { const c = s.crops.find((x) => x.id === id)!; return { i, id, name: c.name, note: `Còn ${soKg(c.now!.leftKg)}` }; })}>
        <div className="khung flex min-h-[100svh] flex-col pt-24 pb-6 lg:pt-28"><h1 className="chu-hero max-w-[11ch] text-[clamp(3rem,min(1.2rem+7.4vw,15.5svh),7.6rem)] leading-[1.08]" data-tranh aria-label="Rau còn trên luống, đặt trước đi!">{"Rau còn trên luống, đặt trước đi!".split(" ").flatMap((w, i) => [<span key={i} aria-hidden="true"><span style={{ animationDelay: `${i * 80}ms` }}>{w}</span></span>, " "])}</h1>
          <div data-tranh className="dien-vao mt-6 max-w-md" style={{ animationDelay: "500ms" }}><p className="text-lg lg:text-xl">Hợp tác xã quanh Đà Nẵng chỉ hái khi có người đặt. Bạn đặt bao nhiêu, vườn hái bấy nhiêu.</p><div className="hai-nut mt-5 flex flex-wrap gap-3"><Link href={order} className="nut nut-ma mui-ten px-7">Xem rau tuần này</Link><a href="#chang-1" className="nut nut-mo px-7">Xem một vụ rau</a></div></div></div>
      </VuRau>

      <section id="cho-sang-nay" className="sap-rau mep-dat scroll-mt-16">
        <div className="khung-rong sap-dau"><div><ChuHien className="tieu-de">Đang chờ bạn trên luống</ChuHien>{s.round ? <dl className="sap-so">{([["Còn nhận đặt", soKg(total)], ["Ngày hái", ThuNgay(s.round.round.harvest_on)], ["Ngày giao", ThuNgay(s.round.round.deliver_on)]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <p className="mt-3 text-lg text-mo">Chưa có đợt đặt nào đang mở.</p>}</div>{s.round && <div className="sap-gio"><p className="mb-2 font-semibold">Khóa đơn sau</p><DemGio until={s.round.round.lock_at} now={s.now} /></div>}</div>
        <LuongRau crops={crops} /><div className="khung-rong flex flex-wrap items-center justify-between gap-4 py-7"><p className="text-mo">Tới giờ khóa đơn, hợp tác xã mới hái.</p><Link href={order} className="nut px-7 max-sm:w-full">Vào chợ chọn rau</Link></div></section>

      <SoiTem qr={<Qr text={`${siteUrl()}/cach-hoat-dong`} label="Mã QR mẫu" className="size-[17cqw] shrink-0" />} />
      <HomNayNauGi dishes={dishes} tong={s.dishes.length} />

      <section className="nguoi-trong"><div className="hien-anh absolute inset-0 -z-10"><Photo id="nongdan" decorative className="!absolute inset-0 size-full" sizes="100vw" /><span className="trong-che" /></div>
        <div className="khung-rong trong-chu"><div><ChuHien className="trong-tua">Bạn là người trồng?</ChuHien><p className="mt-5 max-w-lg text-lg lg:text-xl">Ghi sổ bằng vài lần chạm hoặc nói một câu. Biết trước số kg cần hái, và có gợi ý vụ sau nên gieo gì.</p><div className="hai-nut mt-7 flex flex-wrap gap-3"><Link href="/hop-tac-xa/dang-ky" className="nut nut-ma px-7">Đăng ký hợp tác xã</Link><Link href="/hop-tac-xa" className="nut nut-mo">Chợ giúp được gì</Link></div></div>
          <div className="trong-htx"><p>Đang bán ở chợ</p><ul>{s.coops.slice(0, 4).map((c) => <li key={c.id}><LogoHtx name={c.name} photo={c.logo} className="size-12" /><span><b>{c.name}</b><span>{c.address}</span></span></li>)}</ul></div></div></section>
    </Site>
  );
}
