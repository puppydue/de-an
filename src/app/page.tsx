import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/data";
import { gioNgay, thuNgay } from "@/domain/dates";
import { needsSetup } from "@/services/accounts";
import { currentUser, HOME } from "@/services/session";
import { getSite } from "@/services/site";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { CropCard, DishTile } from "@/ui/site-cards";

const STEPS = [["Xem rau sắp hái", "Các hợp tác xã báo trước lứa nào sắp tới ngày hái, còn bao nhiêu kg."], ["Đặt trước", "Chọn theo món hoặc theo rau. Đổi ý thì hủy miễn phí trước giờ khóa đơn."], ["Hợp tác xã hái đúng số đã đặt", "Đơn được chia cho các hợp tác xã. Rau chưa hết cách ly thuốc thì không được hái."], ["Nhận rau, quét mã", "Mỗi giỏ có mã riêng, cho biết ai trồng, gieo ngày nào, đã phun gì."]];
const PICK = ["muong-xao-toi", "cai-xao-nam", "canh-chua-muong", "lau-rau", "cai-xao-toi", "mi-xao-cai"];
export default async function Home() {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  const s = await getSite(), u = await currentUser(), order = u?.role === "household" ? HOME.household : "/rau", dishes = PICK.flatMap((id) => s.dishes.find((d) => d.id === id) ?? []);
  return (
    <Site>
      <section className="relative isolate bg-la-dam text-white">
        <Photo id="hero" decorative priority className="!absolute inset-0 -z-10 size-full" sizes="100vw" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/35 to-black/10 lg:bg-linear-to-r lg:from-black/70 lg:via-black/35 lg:to-transparent" />
        <div className="khung flex min-h-[540px] flex-col justify-end pt-32 pb-12 lg:min-h-[640px] lg:justify-center lg:py-24">
          <h1 className="max-w-2xl text-[clamp(2.4rem,1.6rem+3.4vw,4.2rem)] leading-[1.08]">Rau hái theo đơn, tươi tới bếp nhà bạn</h1>
          <p className="mt-5 max-w-xl text-lg text-white/90">Đặt trước rau an toàn từ hợp tác xã quanh Đà Nẵng. Bạn đặt bao nhiêu, vườn hái bấy nhiêu.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href={order} className="nut px-7">Xem rau tuần này</Link><Link href="/cach-hoat-dong" className="nut nut-sang px-7">Cách hoạt động</Link></div>
        </div>
      </section>

      <section className="khung py-14 lg:py-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-[clamp(1.6rem,1.3rem+1.3vw,2.25rem)]">Rau tuần này</h2>{s.round && <p className="phu mt-1">Hái {thuNgay(s.round.round.harvest_on)}, giao {thuNgay(s.round.round.deliver_on)}. Nhận đơn tới {gioNgay(s.round.round.lock_at)}.</p>}</div><Link href="/rau" className="flex min-h-11 items-center font-semibold text-la underline underline-offset-4">Xem tất cả</Link></div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-4">{s.crops.map((c) => <CropCard key={c.id} c={c} />)}</div>
      </section>

      <section className="bg-nen">
        <div className="khung grid gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
          <Photo id="vuon" className="aspect-[4/3] w-full rounded-2xl lg:aspect-[5/6]" sizes="(min-width: 1024px) 560px, 100vw" />
          <div><h2 className="text-[clamp(1.6rem,1.3rem+1.3vw,2.25rem)]">Có người đặt rồi mới hái</h2><p className="mt-3 max-w-prose text-lg text-mo">Rau hái rồi mà chưa có người mua thì héo và bỏ. Chợ Luống tìm người ăn trước, nên rau tới tay bạn còn tươi và nông dân không phải đổ bỏ.</p>
            <ol className="mt-7 divide-y divide-vien border-y border-vien">{STEPS.map(([t, d]) => <li key={t} className="py-4"><h3 className="text-lg">{t}</h3><p className="phu mt-0.5">{d}</p></li>)}</ol></div>
        </div>
      </section>

      <section className="khung py-14 lg:py-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><h2 className="text-[clamp(1.6rem,1.3rem+1.3vw,2.25rem)]">Hôm nay nấu gì?</h2><Link href="/mon" className="flex min-h-11 items-center font-semibold text-la underline underline-offset-4">Xem {s.dishes.length} món</Link></div>
        <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{dishes.map((d) => <DishTile key={d.id} d={d} crop={s.crops.find((c) => c.id === d.cropId)!.name} />)}</div>
      </section>

      <section className="khung pb-16 lg:pb-24">
        <div className="grid overflow-hidden rounded-3xl bg-non lg:grid-cols-2">
          <div className="p-7 sm:p-12 lg:py-20"><h2 className="text-[clamp(1.6rem,1.3rem+1.3vw,2.25rem)]">Dành cho nông hộ và hợp tác xã</h2><p className="mt-3 max-w-prose text-lg text-mo">Ghi sổ bằng vài lần chạm hoặc nói một câu. Biết trước số kg cần hái, và có gợi ý vụ sau nên gieo gì.</p><div className="mt-7"><Link href="/hop-tac-xa" className="nut">Tìm hiểu thêm</Link></div></div>
          <Photo id="nongdan" className="min-h-72" sizes="(min-width: 1024px) 600px, 100vw" />
        </div>
      </section>
    </Site>
  );
}
