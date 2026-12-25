import Link from "next/link";
import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { BatchHead } from "@/ui/batch";
import { QuickLog } from "@/ui/quick-log";
import { Empty } from "@/ui/shell";
export const metadata = { title: "Mùa vụ" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), k = await db.read(u, farmBook);
  const live = k.batches.filter((b) => b.status === "growing"), done = k.batches.filter((b) => b.status !== "growing");
  return (
    <>
      <h1>Rau đang trồng</h1>
      <div className="my-4 grid grid-cols-2 gap-3"><Link href="/nong-ho/gieo" className="nut">Gieo lứa mới</Link><Link href="/nong-ho/noi" className="nut nut-sang">Nói để ghi</Link></div>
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
      {done.length > 0 && <><h2 className="mt-8 mb-2">Đã thu hoạch</h2><ul className="the divide-y divide-vien py-0">{done.map((b) => <li key={b.id}><Link className="flex min-h-14 items-center justify-between gap-3" href={`/nong-ho/lua/${b.id}`}><span className="font-semibold">{k.cropName(b.crop_id)}, {k.plotName(b.plot_id)}</span><span>{b.status === "cancelled" ? "hỏng" : `${b.actual_kg} kg`}</span></Link></li>)}</ul></>}
    </>
  );
}
