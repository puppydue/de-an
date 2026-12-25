import { decideCoopApplication } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "HTX đăng ký" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), list = (await db.read(u, (r) => r.list("coop_applications"))).reverse(), wait = list.filter((a) => a.status === "new"), done = list.filter((a) => a.status !== "new");
  return (
    <><Title note="Gọi hỏi, xem giấy chứng nhận rồi hãy nhận. Nhận xong máy tạo HTX và tài khoản quản lý.">HTX đăng ký tham gia</Title>
      {!wait.length && <Empty>Không có đăng ký nào đang chờ.</Empty>}
      <div className="grid gap-4">{wait.map((a) => <article key={a.id} className="the"><h2>{a.name}</h2><p className="phu">Gửi {gioNgay(a.created_at)}</p><dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{[["Vùng trồng", a.area], ["Số hộ", String(a.farmers)], ["Rau đang trồng", a.crops], ["Chứng nhận (tự khai)", a.certificate ?? "Chưa có"], ["Người liên hệ", a.contact], ["Ghi chú", a.note ?? "Không có"]].map(([t, v]) => <div key={t}><dt className="phu">{t}</dt><dd>{v}</dd></div>)}</dl>
        <a className="nut nut-vien mt-4 w-full sm:w-auto" href={`tel:${a.phone}`}>Gọi {a.phone}</a>
        <ActionForm action={decideCoopApplication} hidden={{ id: a.id }} className="mt-4 grid gap-3 border-t border-vien pt-4"><Field label="Ghi chú hoặc lý do" note="Chưa nhận thì phải ghi lý do"><input className="o" name="answer" maxLength={300} /></Field><div className="grid gap-3 sm:grid-cols-2"><Submit name="ok" value="1">Nhận HTX này</Submit><Submit name="ok" value="0" className="nut nut-ot w-full">Chưa nhận</Submit></div></ActionForm></article>)}</div>
      {done.length > 0 && <section className="mt-8"><h2 className="mb-2">Đã xử lý</h2><ul className="the divide-y divide-vien py-1">{done.map((a) => <li key={a.id} className="flex items-center gap-3 py-3"><span className="flex-1"><b>{a.name}</b>{a.answer && <span className="phu block">{a.answer}</span>}</span><span className={`chip ${a.status === "approved" ? "" : "chip-xam"}`}>{a.status === "approved" ? "Đã nhận" : "Chưa nhận"}</span></li>)}</ul></section>}</>
  );
}
