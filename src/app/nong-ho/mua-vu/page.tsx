import Link from "next/link";
import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { BatchHead } from "@/ui/batch";
import { QuickLog } from "@/ui/quick-log";
import { ngay, soKg } from "@/domain/dates";
import { BangSo, DongSo } from "@/ui/o-so";
import { Empty } from "@/ui/shell";
export const metadata = { title: "Mùa vụ" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), k = await db.read(u, farmBook);
  const live = k.batches.filter((b) => b.status === "growing"), done = k.batches.filter((b) => b.status !== "growing");
  return (
    <>
      <h1>Rau đang trồng</h1>
      <div className="mt-4 mb-6 grid grid-cols-2 gap-3 sm:flex"><Link href="/nong-ho/gieo" className="nut">Gieo lứa mới</Link><Link href="/nong-ho/noi" className="nut nut-sang">Nói để ghi</Link><Link href="/nong-ho/luong" className="nut nut-vien max-sm:col-span-2">Luống của tôi, {k.plots.filter((p) => p.active).length} luống</Link></div>
      <div className="grid gap-4 md:grid-cols-2">
        {live.map((b) => (
          <article key={b.id} className="the-so">
            <BatchHead b={b} crop={k.cropName(b.crop_id)} photo={k.cropPhoto(b.crop_id)} place={k.plotName(b.plot_id)} today={today} />
            {b.sown_on <= today && <QuickLog batchId={b.id} today={today} />}
            <Link href={`/nong-ho/lua/${b.id}`} className="mt-3 flex min-h-11 items-center font-semibold lien">Xem sổ của lứa này</Link>
          </article>
        ))}
      </div>
      {!live.length && <Empty>Chưa có lứa nào đang trồng. Bấm “Gieo lứa mới” để bắt đầu.</Empty>}
      <Link href="/nong-ho/vu-mau" className="mt-4 inline-flex min-h-11 items-center font-semibold lien">Xem một vụ mẫu đã ghi đủ</Link>
      {done.length > 0 && <><h2 className="mt-8 mb-3">Đã thu hoạch</h2><BangSo>{done.map((b) => <DongSo key={b.id} crop={b.crop_id} photo={k.cropPhoto(b.crop_id)} title={k.cropName(b.crop_id)} sub={k.plotName(b.plot_id)} so={[["Gieo", ngay(b.sown_on)], ["Diện tích", `${b.area_m2} m²`], ["Dự kiến", soKg(b.expected_kg)], ["Thu được", b.status === "cancelled" ? "Hỏng" : soKg(b.actual_kg ?? 0), b.status === "cancelled" ? "ot" : "la"]]} end={<Link className="lien-nho" href={`/nong-ho/lua/${b.id}`}>Xem sổ</Link>} />)}</BangSo></>}
    </>
  );
}
