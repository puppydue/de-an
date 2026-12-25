import Link from "next/link";
import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { weatherAhead } from "@/services/weather";
import { BatchHead } from "@/ui/batch";
import { Notices } from "@/ui/notices";
import { QuickLog } from "@/ui/quick-log";
import { Empty } from "@/ui/shell";
import { Weather } from "@/ui/weather";
export const metadata = { title: "Mùa vụ" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), [k, news] = await db.read(u, async (r) => [await farmBook(r), await ownNotices(r, u, true)] as const), ahead = await db.system(async (r) => weatherAhead(r, await db.now()));
  const live = k.batches.filter((b) => b.status === "growing"), done = k.batches.filter((b) => b.status !== "growing");
  return (
    <>
      <Notices list={news} max={3} />
      <h1>Rau đang trồng</h1>
      <div className="my-4 grid grid-cols-2 gap-3"><Link href="/nong-ho/gieo" className="nut">Gieo lứa mới</Link><Link href="/nong-ho/noi" className="nut nut-sang">Nói để ghi</Link></div>
      <Weather ahead={ahead} />
      <div className="grid gap-4 md:grid-cols-2">
        {live.map((b) => (
          <article key={b.id} className="the">
            <BatchHead b={b} crop={k.cropName(b.crop_id)} photo={k.cropPhoto(b.crop_id)} place={k.plotName(b.plot_id)} today={today} />
            {b.sown_on <= today && <QuickLog batchId={b.id} today={today} />}
            <Link href={`/nong-ho/lua/${b.id}`} className="mt-3 flex min-h-11 items-center font-semibold underline underline-offset-4">Xem sổ của lứa này</Link>
          </article>
        ))}
      </div>
      {!live.length && <Empty>Chưa có lứa nào đang trồng. Bấm “Gieo lứa mới” để bắt đầu.</Empty>}
      <Link href="/nong-ho/vu-mau" className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Xem một vụ mẫu đã ghi đủ</Link>
      {done.length > 0 && <><h2 className="mt-8 mb-2">Đã thu hoạch</h2><ul className="the divide-y divide-vien py-0">{done.map((b) => <li key={b.id}><Link className="flex min-h-14 items-center justify-between gap-3" href={`/nong-ho/lua/${b.id}`}><span className="font-semibold">{k.cropName(b.crop_id)}, {k.plotName(b.plot_id)}</span><span>{b.status === "cancelled" ? "hỏng" : `${b.actual_kg} kg`}</span></Link></li>)}</ul></>}
    </>
  );
}
