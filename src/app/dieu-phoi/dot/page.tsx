import Link from "next/link";
import { createRound } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { addDays, ThuNgay } from "@/domain/dates";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Đợt đặt" };
const LABEL = { open: "Đang mở", matched: "Đã khớp", done: "Đã xong" } as const;
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), today = await todayOf(db), x = await db.read(u, async (r) => ({ rounds: await r.list("sale_rounds"), orders: await r.list("preorders"), issues: await r.list("order_issues", { status: "pending" }) }));
  const next = addDays([...x.rounds.map((r) => r.harvest_on), today].sort().at(-1)!, 7);
  return (
    <><Title note="Mỗi đợt gom đơn, khóa một lần, khớp với các HTX rồi hái đúng số.">Đợt đặt</Title>
      <ul className="grid gap-3">{[...x.rounds].sort((a, b) => b.harvest_on.localeCompare(a.harvest_on)).map((r) => { const os = x.orders.filter((o) => o.round_id === r.id), n = (f: (o: (typeof os)[number]) => boolean) => os.filter(f).length, wait = n((o) => o.status === "placed"), refund = n((o) => o.refund_due > 0), ask = x.issues.filter((i) => i.round_id === r.id).length; return (
        <li key={r.id}><Link href={`/dieu-phoi/dot/${r.id}`} className="the-so o-so grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(150px,1fr)_minmax(0,1.6fr)_auto] sm:items-center"><span><span className="block text-lg leading-snug font-semibold">{r.name}</span><span className={`chip mt-1 ${r.status === "done" ? "chip-xam" : ""}`}>{LABEL[r.status]}</span></span><span className="grid grid-cols-3 gap-3">{([["Ngày hái", ThuNgay(r.harvest_on)], ["Ngày giao", ThuNgay(r.deliver_on)], ["Số đơn", n((o) => o.status !== "cancelled")]] as const).map(([l, v]) => <span key={l} className="leading-snug"><span className="block text-sm text-mo">{l}</span><b className="font-semibold tabular-nums">{v}</b></span>)}</span><span className="flex flex-wrap gap-2 sm:max-w-52 sm:justify-end">{wait > 0 && r.status === "open" && <span className="chip chip-nghe">{wait} đơn chờ tiền</span>}{ask > 0 && <span className="chip chip-ot">{ask} việc chờ khách</span>}{refund > 0 && <span className="chip chip-ot">{refund} đơn cần hoàn tiền</span>}</span></Link></li>); })}</ul>
      <section className="the-so mt-7"><h2 className="mb-3">Mở đợt mới</h2><ActionForm key={next} action={createRound} className="grid gap-4 sm:grid-cols-2"><Field label="Ngày hái"><input className="o" type="date" name="harvest" min={addDays(today, 2)} defaultValue={next} required /></Field><Field label="Ngày giao"><input className="o" type="date" name="deliver" min={addDays(today, 2)} defaultValue={next} required /></Field><Field label="Khóa đơn ngày"><input className="o" type="date" name="lock" min={today} defaultValue={addDays(next, -1)} required /></Field><Field label="Lúc mấy giờ"><input className="o" type="number" name="hour" min={0} max={23} defaultValue={18} required /></Field><div className="sm:col-span-2"><Submit>Mở đợt</Submit></div></ActionForm></section></>
  );
}
