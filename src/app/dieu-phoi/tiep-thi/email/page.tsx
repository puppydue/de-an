import Link from "next/link";
import { getDb } from "@/data";
import type { Email } from "@/data/types";
import { gioNgay } from "@/domain/dates";
import { renderEmail } from "@/domain/email";
import { getSmtp, senderOf } from "@/services/email";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Các thư" };
const LABEL: Record<Email["status"], [string, string]> = { queued: ["Đang chờ gửi", "chip-nghe"], sent: ["Đã gửi", ""], failed: ["Không gửi được", "chip-ot"], cancelled: ["Đã bỏ", "chip-xam"], preview: ["Chỉ xem thử", "chip-xam"] };
export default async function Page({ searchParams }: { searchParams: Promise<{ thu?: string }> }) {
  const { thu } = await searchParams, u = await requireUser("coordinator"), db = getDb(), x = await db.read(u, async (r) => ({ list: (await r.list("emails", undefined, 60)).reverse(), homes: new Map((await r.list("households")).map((h) => [h.id, h.name])) }));
  const e = x.list.find((y) => y.id === thu), s = await db.system(getSettings), html = e && renderEmail(e.content, senderOf(s, await getSmtp(db)), e.marketing).html;
  return (
    <><Link href="/dieu-phoi/tiep-thi" className="mb-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Về trang Mời mua</Link><Title note={db.mode === "demo" ? "Bản xem thử không gửi thư thật. Bấm vào một dòng để xem lá thư." : "Sáu mươi thư gần nhất. Bấm vào một dòng để xem lá thư."}>Các thư</Title>
      {e && html && <section className="the mb-6" id="xem"><p className="phu">Tới {x.homes.get(e.household_id ?? "") ?? e.to_addr}</p><h2 className="mb-3">{e.subject}</h2>{e.error && <p className="mb-3 font-semibold text-ot">{e.error}</p>}<iframe title={`Xem thư: ${e.subject}`} sandbox="" srcDoc={html} className="h-[640px] w-full rounded-xl border border-vien bg-nen" /></section>}
      {x.list.length ? <ul className="the divide-y divide-vien py-1">{x.list.map((y) => <li key={y.id}><Link href={`/dieu-phoi/tiep-thi/email?thu=${y.id}`} aria-current={y.id === thu ? "true" : undefined} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 hover:text-la"><span className="flex-1 basis-56"><b className="block">{y.subject}</b><span className="phu">{x.homes.get(y.household_id ?? "") ?? y.to_addr}, {gioNgay(y.created_at)}</span></span><span className={`chip ${LABEL[y.status][1]}`}>{LABEL[y.status][0]}</span></Link></li>)}</ul> : <Empty>Chưa có thư nào. Thư được soạn khi có thông báo cho nhà đã xác nhận email.</Empty>}</>
  );
}
