import Link from "next/link";
import { createRound } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { addDays, ngay } from "@/domain/dates";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
import { DuongDot } from "@/ui/tong-quan";
export const metadata = { title: "Đợt đặt" };
const LABEL = { open: "Đang mở", matched: "Đã khớp", done: "Đã xong" } as const;
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), today = await todayOf(db), now = (await db.now()).toISOString(), x = await db.read(u, async (r) => ({ rounds: await r.list("sale_rounds"), orders: await r.list("preorders"), issues: await r.list("order_issues", { status: "pending" }) }));
  const next = addDays([...x.rounds.map((r) => r.harvest_on), today].sort().at(-1)!, 7);
  return (
    <><Title note="Máy mở đợt theo lịch, khóa đơn, chia cho HTX rồi cho đi giao.">Đợt và đơn</Title>
      <ul className="grid gap-3">{[...x.rounds].sort((a, b) => b.harvest_on.localeCompare(a.harvest_on)).map((r) => { const os = x.orders.filter((o) => o.round_id === r.id), n = (f: (o: (typeof os)[number]) => boolean) => os.filter(f).length, wait = n((o) => o.status === "placed"), refund = n((o) => o.refund_due > 0), ask = x.issues.filter((i) => i.round_id === r.id).length; return (
        <li key={r.id}>{r.status !== "done" ? <Link href={`/dieu-phoi/dot/${r.id}`} className="dot-chay"><span className="flex items-start justify-between gap-x-4 gap-y-3"><span><span className="block text-white/85">{LABEL[r.status]}</span><b className="block font-dau text-[1.9rem] sm:text-4xl leading-tight font-extrabold">{r.name}</b></span><span className="flex flex-wrap items-center justify-end gap-1.5"><span className="chip chip-nghe !bg-white/15 !text-white">{n((o) => o.status !== "cancelled")} đơn</span>{wait > 0 && r.status === "open" && <span className="chip chip-nghe">{wait} đơn chờ tiền</span>}{ask > 0 && <span className="chip chip-ot">{ask} việc chờ khách</span>}{refund > 0 && <span className="chip chip-ot">{refund} đơn cần hoàn tiền</span>}</span></span><span className="mt-5 block sm:mt-7"><DuongDot r={r} today={today} now={now} /></span></Link> : <Link href={`/dieu-phoi/dot/${r.id}`} className="the-so o-so grid grid-cols-[6.2rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:gap-x-6 sm:grid-cols-[minmax(150px,1fr)_minmax(0,1.6fr)_auto] sm:items-center"><span><span className="block text-lg leading-snug font-semibold">{r.name}</span><span className="chip chip-xam mt-1">{LABEL[r.status]}</span></span><span className="grid grid-cols-3 gap-3">{([["Hái", ngay(r.harvest_on)], ["Giao", ngay(r.deliver_on)], ["Số đơn", n((o) => o.status !== "cancelled")]] as const).map(([l, v]) => <span key={l} className="leading-snug"><span className="block text-sm text-mo">{l}</span><b className="font-semibold tabular-nums">{v}</b></span>)}</span><span className="flex flex-wrap gap-2 empty:hidden max-sm:col-span-2 sm:max-w-52 sm:justify-end">{ask > 0 && <span className="chip chip-ot">{ask} việc chờ khách</span>}{refund > 0 && <span className="chip chip-ot">{refund} đơn cần hoàn tiền</span>}</span></Link>}</li>); })}</ul>
      <details className="the-so mt-7"><summary className="flex min-h-11 items-center text-lg font-semibold">Mở thêm một đợt ngoài lịch</summary><ActionForm key={next} action={createRound} className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Ngày hái"><input className="o" type="date" name="harvest" min={addDays(today, 2)} defaultValue={next} required /></Field><Field label="Ngày giao"><input className="o" type="date" name="deliver" min={addDays(today, 2)} defaultValue={next} required /></Field><Field label="Khóa đơn ngày"><input className="o" type="date" name="lock" min={today} defaultValue={addDays(next, -1)} required /></Field><Field label="Lúc mấy giờ"><input className="o" type="number" name="hour" min={0} max={23} defaultValue={18} required /></Field><div className="sm:col-span-2"><Submit>Mở đợt</Submit></div></ActionForm></details></>
  );
}
