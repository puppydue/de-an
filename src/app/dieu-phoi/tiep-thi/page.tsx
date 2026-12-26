import Link from "next/link";
import { dropGroup, optOutFor, runCare, saveMarketing, sendGroup } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay, soKg, thuNgay, vnDate } from "@/domain/dates";
import { inviteByRule } from "@/domain/invite";
import { getSmtp, mailGaps } from "@/services/email";
import { draftGroups, flowStats, FLOWS, KIND_LABEL, planInvite } from "@/services/marketing";
import { requireUser } from "@/services/session";
import { getSettings, type FlowId } from "@/services/settings";
import { ActionForm, Submit } from "@/ui/form";
import { InviteComposer } from "@/ui/invite-composer";
import { CropPhoto } from "@/ui/photo";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Mời mua" };
const MODE = { auto: "Tự gửi", draft: "Soạn nháp, tôi bấm gửi", off: "Tắt" } as const, WHO = { ai: "AI viết", luat: "câu mẫu", nguoi: "người viết" } as const;
export default async function Page({ searchParams }: { searchParams: Promise<{ rau?: string }> }) {
  await requireUser("coordinator");
  const { rau } = await searchParams, db = getDb(), now = await db.now();
  const x = await db.system(async (r) => ({ plan: await planInvite(r, now, rau), drafts: await draftGroups(r), stats: await flowStats(r, now), past: (await r.list("campaigns", undefined, 10)).reverse(), homes: await r.list("households"), crops: new Map((await r.list("crops")).map((c) => [c.id, c.name])) }));
  const s = await db.system(getSettings), gaps = mailGaps(s, await getSmtp(db)), p = x.plan, ok = x.homes.filter((h) => h.accepts_messages).length, mail = x.homes.filter((h) => h.email_verified_at && h.email_marketing).length;
  return (
    <div className="grid gap-8"><Title note={`${ok} trên ${x.homes.length} nhà đồng ý nhận tin mời mua, ${mail} nhà nhận cả qua email. Nhà không đồng ý thì không bao giờ có trong danh sách.`}>Mời đúng người mua</Title>
      {x.drafts.length > 0 && <section><h2 className="mb-3">Chờ bạn gửi</h2><ul className="grid gap-3">{x.drafts.map((g) => <li key={g.kind + g.ref} className="the"><div className="flex flex-wrap items-center gap-2"><h3 className="flex-1">{KIND_LABEL[g.kind] ?? g.kind}</h3><span className="chip chip-nghe">{g.homes.length} nhà</span></div><p className="mt-2 font-semibold">{g.homes[0].title}</p><p>{g.homes[0].body}</p>
        <details className="mt-2"><summary className="flex min-h-11 items-center font-semibold">Gửi cho ai, vì sao</summary><ul className="divide-y divide-vien">{g.homes.map((h) => <li key={h.id} className="py-2"><b>{h.name}</b><span className="phu block">{h.why}</span></li>)}</ul></details>
        <div className="mt-3 flex flex-wrap gap-3"><ActionForm action={sendGroup} hidden={{ kind: g.kind, ref: g.ref }}><Submit className="nut">Gửi cho {g.homes.length} nhà</Submit></ActionForm><ActionForm action={dropGroup} hidden={{ kind: g.kind, ref: g.ref }} confirm="Bỏ các tin nháp này?"><Submit className="nut nut-vien">Bỏ</Submit></ActionForm></div></li>)}</ul></section>}
      <section><h2 className="mb-3">Mời mua một loại rau</h2>{!p ? <Empty>Chưa có đợt nào đang mở mà còn rau để mời.</Empty> : <>
        <nav aria-label="Chọn loại rau" className="mb-4 flex flex-wrap gap-2">{p.left.map((c) => <Link key={c.cropId} href={`/dieu-phoi/tiep-thi?rau=${c.cropId}`} aria-current={c.cropId === p.crop.id ? "true" : undefined} scroll={false} className={`nut ${c.cropId === p.crop.id ? "nut-chon" : "nut-vien"}`}>{c.name}, còn {soKg(c.kg)}</Link>)}</nav>
        <div className="the"><div className="mb-5 flex items-center gap-4"><CropPhoto id={p.crop.id} photo={p.crop.photo} className="size-18" /><div><h3>{p.crop.name}</h3><p className="phu">{p.round.name}, hái {thuNgay(p.round.harvest_on)}. Khóa đơn {gioNgay(p.round.lock_at)}</p></div></div>
          {p.people.length ? <InviteComposer key={p.crop.id + p.people.map((y) => y.home.id + y.busy).join()} crop={p.crop.id} draft={inviteByRule(p.facts)} rows={p.people.map((y) => ({ id: y.home.id, name: y.home.name, score: y.fit.score, reasons: y.fit.reasons, busy: y.busy, email: y.email }))} /> : <p>Chưa có nhà nào hợp để mời loại này: hoặc đã đặt, hoặc tránh món này, hoặc chưa đồng ý nhận tin.</p>}</div></>}</section>
      <section><h2 className="mb-1">Kết quả 4 tuần qua</h2><p className="phu mb-3">“Đặt” là có đơn trong 3 ngày sau khi mở tin. Con số này chưa chứng minh được tin là lý do họ đặt.</p>{x.stats.length ? <div className="the overflow-x-auto"><table className="bang"><thead><tr><th>Loại tin</th><th className="so">Gửi</th><th className="so">Email</th><th className="so">Mở</th><th className="so">Đặt</th></tr></thead><tbody>{x.stats.map((y) => <tr key={y.kind}><td>{y.name}</td><td className="so">{y.sent}</td><td className="so">{y.mailed}</td><td className="so">{y.clicked}</td><td className="so">{y.ordered}</td></tr>)}</tbody></table></div> : <Empty>Chưa gửi tin mời mua nào.</Empty>}
        {x.past.length > 0 && <details className="the mt-3"><summary className="flex min-h-11 items-center font-semibold">Các lời mời đã gửi</summary><ul className="divide-y divide-vien">{x.past.map((c) => <li key={c.id} className="py-3"><p className="font-semibold">{c.title}</p><p>{c.body}</p><p className="phu">{x.crops.get(c.crop_id)}, {c.sent} nhà, {WHO[c.written_by]}, {gioNgay(c.created_at)}</p></li>)}</ul></details>}</section>
      <section className="the"><h2>Tin tự động</h2><p className="phu mt-1 mb-4">Chỉ gửi từ 8 giờ tới 21 giờ. Tin cứu rau được ưu tiên trước các tin khác.</p>
        <ActionForm action={saveMarketing} className="grid gap-5"><div className="divide-y divide-vien">{(Object.keys(FLOWS) as FlowId[]).map((k) => <label key={k} className="grid gap-2 py-3 sm:grid-cols-[1fr_260px] sm:items-center"><span><b>{FLOWS[k].name}</b><span className="phu block">{FLOWS[k].when}</span></span><select className="o" name={`flow:${k}`} defaultValue={s.marketing.flows[k] === "draft" && k === "after" ? "auto" : s.marketing.flows[k]}>{Object.entries(MODE).filter(([v]) => k !== "after" || v !== "draft").map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>)}</div>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="Mỗi nhà, tối đa một ngày"><input className="o" type="number" name="day" min={1} max={3} defaultValue={s.marketing.perDay} required /></Field><Field label="Mỗi nhà, tối đa một tuần"><input className="o" type="number" name="week" min={1} max={7} defaultValue={s.marketing.perWeek} required /></Field><Field label="Email cả chợ, một ngày"><input className="o" type="number" name="emails" min={0} max={5000} defaultValue={s.marketing.emailsPerDay} required /></Field></div><Submit>Lưu</Submit></ActionForm>
        <ActionForm action={runCare} className="mt-4 border-t border-vien pt-4"><p className="phu mb-2">Việc hỏi thăm tự chạy mỗi ngày. Muốn chạy ngay hôm nay ({thuNgay(vnDate(now))}) thì bấm:</p><Submit className="nut nut-vien w-full sm:w-auto">Chạy việc hỏi thăm ngay</Submit></ActionForm></section>
      <section className="the"><h2>Email</h2><p className="mt-1">{db.mode === "demo" ? "Bản xem thử soạn thư nhưng không gửi đi. Bạn xem được từng lá thư." : gaps.length ? `Chưa gửi được email mời mua, còn thiếu: ${gaps.join(", ")}.` : "Email mời mua đang hoạt động."}</p><div className="mt-4 flex flex-wrap gap-3"><Link href="/dieu-phoi/tiep-thi/email" className="nut nut-vien">Xem các thư</Link>{gaps.length > 0 && db.mode === "that" && <Link href="/dieu-phoi/quan-ly/ket-noi#email" className="nut">Khai cho đủ</Link>}</div></section>
      <section className="the"><h2>Khách gọi xin ngừng nhận tin</h2><p className="phu mt-1 mb-4">Ghi ngay lúc khách nói. Máy ngừng từ phút đó và gửi thư xác nhận nếu khách có email.</p><ActionForm action={optOutFor} reset className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"><Field label="Số điện thoại hoặc email của khách"><input className="o" name="contact" required maxLength={200} /></Field><Submit className="nut">Ngừng gửi</Submit></ActionForm></section>
    </div>
  );
}
