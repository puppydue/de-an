import Link from "next/link";
import { testMail } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Email } from "@/data/types";
import { gioNgay } from "@/domain/dates";
import { renderEmail, subjectOf } from "@/domain/email";
import { getSmtp, senderOf } from "@/services/email";
import { khoThu, MAU_THU, thuMau } from "@/services/email-noi-dung";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Các thư" };
const LABEL: Record<Email["status"], [string, string]> = { queued: ["Đang chờ gửi", "chip-nghe"], sent: ["Đã gửi", ""], failed: ["Không gửi được", "chip-ot"], cancelled: ["Đã bỏ", "chip-xam"], preview: ["Chỉ xem thử", "chip-xam"] };
export default async function Page({ searchParams }: { searchParams: Promise<{ thu?: string; mau?: string }> }) {
  const q = await searchParams, u = await requireUser("coordinator"), db = getDb(), now = await db.now(), x = await db.read(u, async (r) => ({ list: (await r.list("emails", undefined, 60)).reverse(), homes: new Map((await r.list("households")).map((h) => [h.id, h.name])) }));
  const s = await db.system(getSettings), smtp = await getSmtp(db), who = senderOf(s, smtp), e = x.list.find((y) => y.id === q.thu), mau = e ? "" : q.mau && q.mau in MAU_THU ? q.mau : "placed", m = mau ? await db.system(async (r) => thuMau(await khoThu(r, now, s), mau, "")) : null;
  const content = e?.content ?? m!.content, ads = e?.marketing ?? m!.marketing, tua = e?.subject ?? subjectOf(content.heading, ads), { html } = renderEmail(content, who, ads);
  return (
    <div className="grid gap-8"><Title note={db.mode === "demo" ? "Bản xem thử soạn thư nhưng không gửi đi" : "Chọn một mẫu để xem đúng lá thư khách nhận, rồi gửi thử cho mình"}>Các thư</Title>
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Mẫu thư" className="the-so lg:sticky lg:top-6">{(["Đơn hàng", "Mời mua"] as const).map((g) => <section key={g} className="not-first:mt-5"><h2 className="phu !font-sans !text-sm !font-medium">{g}</h2><ul className="mt-2 flex flex-wrap gap-1 lg:block">{Object.entries(MAU_THU).filter(([, y]) => y.nhom === g).map(([k, y]) => <li key={k}><Link href={`/dieu-phoi/tiep-thi/email?mau=${k}`} scroll={false} aria-current={k === mau ? "page" : undefined} className="mau-thu">{y.ten}</Link></li>)}</ul></section>)}</nav>
        <section className="thu-khung" id="xem"><div className="thu-dau"><p className="phu">{e ? `Tới ${x.homes.get(e.household_id ?? "") ?? e.to_addr}, ${gioNgay(e.created_at)}` : "Mẫu, số liệu lấy từ chợ"}</p><p className="text-lg font-semibold">{tua}</p>{e?.error && <p className="font-medium text-ot">{e.error}</p>}</div>
          <iframe key={e?.id ?? mau} title={`Xem thư: ${tua}`} sandbox="" srcDoc={html} className="h-[760px] w-full bg-nen" />
          {!e && db.mode === "that" && (smtp ? <ActionForm action={testMail} hidden={{ mau }} className="flex flex-wrap items-end gap-3 border-t border-vien p-4"><label className="flex-1 basis-60"><span className="nhan">Gửi thử mẫu này tới</span><input className="o" name="to" type="email" required maxLength={200} placeholder="ten@gmail.com" /></label><Submit className="nut">Gửi thử</Submit></ActionForm> : <p className="phu border-t border-vien p-4">Chưa khai máy chủ thư nên chưa gửi thử được. <Link href="/dieu-phoi/quan-ly/ket-noi#email" className="lien">Khai ở Kết nối</Link></p>)}</section></div>
      <section><h2 className="mb-4">Sáu mươi thư gần nhất</h2>{x.list.length ? <ul className="so-cai">{x.list.map((y) => <li key={y.id}><span><Link href={`/dieu-phoi/tiep-thi/email?thu=${y.id}#xem`} aria-current={y.id === q.thu ? "true" : undefined} className="lien-ten font-semibold">{y.subject}</Link><small>{x.homes.get(y.household_id ?? "") ?? y.to_addr}</small></span><span className="so-cai-tien"><small>{y.status === "queued" && y.next_at > now.toISOString() ? `Hẹn ${gioNgay(y.next_at)}` : gioNgay(y.sent_at ?? y.created_at)}</small></span><span className="so-cai-buoc"><span className={`chip ${LABEL[y.status][1]}`}>{LABEL[y.status][0]}</span></span></li>)}</ul> : <Empty>Chưa có thư nào. Thư được soạn khi có thông báo cho nhà đã xác nhận email.</Empty>}</section></div>
  );
}
