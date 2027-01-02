"use client";
import { useRef, useState, useTransition } from "react";
import { sendInvite, writeInvite } from "@/app/hanh-dong";
import { ActionForm, Submit } from "./form";

export interface Row { id: string; name: string; score: number; reasons: string[]; busy: boolean; email: boolean }
/** Soạn lời mời: chọn nhà, để máy viết nháp, người sửa rồi mới gửi. */
export function InviteComposer({ crop, draft, rows }: { crop: string; draft: { title: string; body: string }; rows: Row[] }) {
  const [m, setM] = useState({ ...draft, by: "luat" }), [note, setNote] = useState(""), [pending, start] = useTransition(), free = rows.filter((r) => !r.busy), [on, setOn] = useState(() => new Set(free.map((r) => r.id))), box = useRef<HTMLDivElement>(null);
  const write = () => start(async () => { const r = await writeInvite(crop); if ("error" in r) return setNote(r.error); setM({ title: r.title, body: r.body, by: r.by }); setNote(r.note ?? (r.by === "ai" ? "AI viết bản nháp này từ số liệu của đợt. Đọc lại rồi hãy gửi." : "Đây là câu mẫu, vì chưa bật AI.")); box.current?.scrollIntoView({ block: "nearest" }); });
  const flip = (id: string) => setOn((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const dong = (r: Row) => <li key={r.id}><label className={`flex min-h-14 items-center gap-3 px-3.5 py-2.5 ${r.busy ? "" : "cursor-pointer hover:bg-nen"}`}><input type="checkbox" name="home" value={r.id} className="size-5 shrink-0 accent-la" disabled={r.busy} checked={!r.busy && on.has(r.id)} onChange={() => flip(r.id)} /><span className="flex-1"><span className="block font-semibold">{r.name}</span><span className="phu block text-[14.5px] leading-snug max-sm:line-clamp-2">{r.reasons.join(". ")}{r.busy ? ". Đã nhận đủ tin, để hôm khác" : ""}</span></span><span className="shrink-0 text-right text-sm"><b className="block tabular-nums">{r.score} điểm</b>{r.email && <span className="text-mo">có email</span>}</span></label></li>;
  return (
    <ActionForm action={sendInvite} hidden={{ crop, by: m.by }} confirm={`Gửi lời mời này cho ${on.size} nhà?`} className="grid gap-5">
      <fieldset><legend className="nhan text-lg">Mời ai</legend><p className="phu mb-3">Xếp theo mức hợp. Bỏ chọn nhà nào không muốn mời.</p>
        <ul className="divide-y divide-vien rounded-xl border border-vien">{rows.slice(0, 4).map(dong)}</ul>{rows.length > 4 && <details className="mt-1"><summary className="lien-nho">Xem thêm {rows.length - 4} nhà</summary><ul className="divide-y divide-vien rounded-xl border border-vien">{rows.slice(4).map(dong)}</ul></details>}</fieldset>
      <div ref={box} className="grid gap-4"><button type="button" className="nut nut-sang w-full sm:w-auto sm:justify-self-start" disabled={pending} onClick={write}>{pending ? "Đang viết…" : "Viết nháp giúp tôi"}</button>{note && <p role="status" className="phu">{note}</p>}
        <label><span className="nhan">Tiêu đề</span><input className="o" name="title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} maxLength={80} required /></label>
        <label><span className="nhan">Nội dung</span><textarea className="o" name="body" rows={4} value={m.body} onChange={(e) => setM({ ...m, body: e.target.value })} maxLength={400} required /></label></div>
      <Submit disabled={!on.size}>{on.size ? `Gửi cho ${on.size} nhà` : "Chưa chọn nhà nào"}</Submit>
    </ActionForm>
  );
}
