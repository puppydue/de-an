import { coopAnswer } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Complaint } from "@/data/types";
import { gioNgay, soKg, tien } from "@/domain/dates";
import { COMPLAINT_LABEL } from "@/services/complaints";
import { nameMaps } from "@/services/core";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Góp ý của khách" };
const AI: Record<string, string> = { may: "Máy tự hoàn", htx: "HTX trả lời", "qua-han": "Quá hạn, máy hoàn", cho: "Chợ quyết định" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), s = await db.system(getSettings), list = (await db.read(u, (r) => r.list("complaints", undefined, 100))).reverse(), x = await db.system(async (r) => ({ names: await nameMaps(r), items: new Map((await r.list("preorder_items", { id: list.flatMap((c) => c.item_id ?? []) })).map((i) => [i.id, i])) })), open = list.filter((c) => c.status === "open" && c.stage === "coop"), rest = list.filter((c) => !open.includes(c));
  const mon = (c: Complaint) => { const i = c.item_id ? x.items.get(c.item_id) : null; return i ? `${x.names.crop(i.crop_id)} ${soKg(i.kg)}` : "Cả giỏ"; };
  return (
    <><Title note={`Trả lời trong ${s.claim.replyHours} giờ. Quá hạn thì máy hoàn theo yêu cầu của khách${s.claim.bearer === "coop" ? ", trừ vào tiền rau của HTX" : ""}.`}>Góp ý của khách</Title>
      {open.length ? <ul className="grid gap-5">{open.map((c) => <li key={c.id} className="the-so grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div><h2>{COMPLAINT_LABEL[c.kind]}</h2><p className="phu mt-1">{mon(c)}. Đơn {c.preorder_id}</p><p className="mt-3">{c.message}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.photo_id && <a href={`/api/anh/${c.photo_id}`} target="_blank"><img src={`/api/anh/${c.photo_id}`} alt="Ảnh khách gửi" className="mt-3 max-h-64 rounded-lg" /></a>}</div>
        <div className="grid content-start gap-4"><p>{c.asked ? <>Khách xin hoàn <b className="text-lg font-semibold tabular-nums">{tien(c.asked)}</b></> : "Khách không xin hoàn tiền"}<span className="phu block">Hạn trả lời {gioNgay(c.reply_by!)}</span></p><ActionForm action={coopAnswer} hidden={{ id: c.id, agree: "1" }}><Submit>{c.asked ? `Đồng ý hoàn ${tien(c.asked)}` : "Đã xử lý xong"}</Submit></ActionForm><ActionForm action={coopAnswer} hidden={{ id: c.id, agree: "0" }} className="grid gap-3 border-t border-vien pt-4"><label><span className="nhan">Không đồng ý, vì sao?</span><textarea className="o" name="answer" rows={2} required maxLength={1000} /></label><Submit className="nut nut-vien">Gửi lý do cho khách</Submit></ActionForm></div></li>)}</ul> : <Empty anh="cho">Không có góp ý nào chờ HTX trả lời.</Empty>}
      {rest.length > 0 && <section className="mt-10"><h2 className="mb-4">Đã xử lý</h2><ul className="so-cai">{rest.map((c) => <li key={c.id}><span><b>{COMPLAINT_LABEL[c.kind]}</b><small>{mon(c)}, {gioNgay(c.created_at)}</small></span><span className="so-cai-tien"><b>{c.refund ? tien(c.refund) : "Không hoàn"}</b><small>{c.charged_to ? "Trừ tiền HTX" : c.refund ? "Chợ chịu" : ""}</small></span><span className="so-cai-buoc"><span className={`chip ${c.status === "open" ? "chip-nghe" : "chip-xam"}`}>{c.status === "open" ? "Chợ đang xem" : AI[c.decided_by ?? "cho"]}</span></span></li>)}</ul></section>}</>
  );
}
