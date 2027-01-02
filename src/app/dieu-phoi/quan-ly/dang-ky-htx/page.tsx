import { CircleCheck, CircleX, Phone, TriangleAlert } from "lucide-react";
import { decideCoopApplication } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay } from "@/domain/dates";
import { applicationChecks, takenPhones } from "@/services/applications";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Photo } from "@/ui/photo";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "HTX đăng ký" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), list = (await db.read(u, (r) => r.list("coop_applications"))).reverse(), wait = list.filter((a) => a.status === "new"), phones = await takenPhones(db, wait), checks = await db.read(u, (r) => applicationChecks(r, phones, wait)), done = list.filter((a) => a.status !== "new");
  return (
    <><Title note="Máy đã soát phần đếm được. Việc của bạn chỉ còn gọi hỏi rồi quyết. Nhận xong, máy tự tạo HTX và tài khoản quản lý.">HTX đăng ký tham gia</Title>
      {!wait.length && <Empty>Không có đăng ký nào đang chờ.</Empty>}
      <div className="grid gap-4">{wait.map((a) => { const cs = checks.get(a.id) ?? [], ok = cs.filter((c) => c.ok).length, stop = cs.some((c) => c.must && !c.ok); return <article key={a.id} className="the-so"><div className="flex flex-wrap items-center gap-3"><div className="flex-1"><h2>{a.name}</h2><p className="phu">Gửi {gioNgay(a.created_at)}</p></div><span className={`chip ${stop ? "chip-ot" : ok === cs.length ? "" : "chip-nghe"}`}>{stop ? "Vướng điều bắt buộc" : `Đạt ${ok}/${cs.length} mục`}</span></div>
        <ul className="mt-4 grid gap-2 rounded-2xl bg-nen p-4 sm:grid-cols-2">{cs.map((c) => { const I = c.ok ? CircleCheck : c.must ? CircleX : TriangleAlert; return <li key={c.text} className="flex gap-2.5 text-[15px]"><I className={`mt-0.5 size-5 shrink-0 ${c.ok ? "text-la" : c.must ? "text-ot" : "text-[#a05f00]"}`} aria-hidden="true" /><span><span className="sr-only">{c.ok ? "Đạt: " : "Chưa đạt: "}</span>{c.text}</span></li>; })}</ul>
        {a.photos.length > 0 && <ul className="mt-4 flex gap-3 overflow-x-auto">{a.photos.map((p) => <li key={p.id} className="shrink-0"><a href={`/api/anh/${p.id}`} target="_blank" rel="noreferrer" className="phong block"><Photo id={p.id} photo={p.id} className="h-36 w-48 rounded-2xl" sizes="200px" /><span className="mt-1 block text-sm font-medium">{p.label}</span></a></li>)}</ul>}<dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{[["Vùng trồng", a.area], ["Số hộ", String(a.farmers)], ["Rau đang trồng", a.crops], ["Chứng nhận (tự khai)", a.certificate ?? "Chưa có"], ["Người liên hệ", a.contact], ["Ghi chú", a.note ?? "Không có"]].map(([t, v]) => <div key={t}><dt className="phu">{t}</dt><dd>{v}</dd></div>)}</dl>
        <a className="nut nut-vien mt-4 w-full sm:w-auto" href={`tel:${a.phone}`}><Phone className="size-5" aria-hidden="true" />Gọi {a.phone}</a>
        <ActionForm action={decideCoopApplication} hidden={{ id: a.id }} className="mt-4 grid gap-3 border-t border-vien pt-4"><Field label="Ghi chú hoặc lý do" note="Chưa nhận thì phải ghi lý do"><input className="o" name="answer" maxLength={300} /></Field><div className="grid gap-3 sm:grid-cols-2"><Submit name="ok" value="1">Nhận HTX này</Submit><Submit name="ok" value="0" className="nut nut-ot w-full">Chưa nhận</Submit></div></ActionForm></article>; })}</div>
      {done.length > 0 && <section className="mt-8"><h2 className="mb-2">Đã xử lý</h2><ul className="the divide-y divide-vien py-1">{done.map((a) => <li key={a.id} className="flex items-center gap-3 py-3"><span className="flex-1"><b>{a.name}</b>{a.answer && <span className="phu block">{a.answer}</span>}</span><span className={`chip ${a.status === "approved" ? "" : "chip-xam"}`}>{a.status === "approved" ? "Đã nhận" : "Chưa nhận"}</span></li>)}</ul></section>}</>
  );
}
