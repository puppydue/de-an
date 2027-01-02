/** Mảnh ghép của các trang tổng quan: ô số, danh sách việc, lịch lứa rau. */
import { ArrowRight, CheckCheck, Circle, CircleAlert, CircleCheck, Cog, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { addDays, diffDays, gioNgay, ngay, soKg } from "@/domain/dates";
import type { ReadyStep } from "@/domain/tu-chay";
import type { FlowStep } from "@/services/dashboard";
import { URGENCY, type Task } from "@/domain/tasks";
import { SoChay } from "./so-chay";
import { CropPhoto, Photo } from "./photo";

/** Một con số trong dải số. Bấm được thì có vạch xanh chạy dưới khi rê vào. */
export const OSo = ({ label, value, note, href, Icon, tone }: { label: string; value: ReactNode; note?: ReactNode; href?: string; Icon: LucideIcon; tone?: "ot" | "nghe" }) => {
  const body = <><span className="o-dau"><Icon className="size-4.5 shrink-0" aria-hidden="true" />{label}</span><b className="o-to">{typeof value === "string" || typeof value === "number" ? <SoChay>{String(value)}</SoChay> : value}</b>{note && <span className="phu mt-1 block text-[14.5px] leading-snug">{note}</span>}</>;
  return href ? <Link href={href} data-mau={tone}>{body}</Link> : <div data-mau={tone}>{body}</div>;
};
/** Bốn con số nằm chung một tấm, gối lên mép dưới của đầu trang. */
export const HangSo = ({ children }: { children: ReactNode }) => <div className="dai-so">{children}</div>;
/** Việc cần làm, gấp xếp trước. Việc gấp nhất đứng riêng, chữ lớn. Hết việc thì nói rõ là hết. */
export function ViecCanLam({ tasks, title = "Việc cần làm", max = 6, empty = "Không có việc nào đang chờ bạn" }: { title?: string; tasks: Task[]; max?: number; empty?: string }) {
  const gap = tasks[0] && tasks[0].urgency < 2 ? tasks[0] : null, con = gap ? tasks.slice(1) : tasks;
  const row = (t: Task) => <li key={t.key}><Link href={t.href} className="viec viec-hang" data-gap={t.urgency}><i aria-hidden="true" /><span><span className="flex flex-wrap items-baseline gap-x-2.5"><b className="leading-snug font-semibold">{t.title}</b><span className="phu text-sm">{URGENCY[t.urgency]}</span></span><span className="phu block text-[15px] leading-snug">{t.body}</span></span><span className="mui-ten flex items-center gap-1.5 font-semibold text-la"><span className="max-sm:sr-only">{t.action}</span><ArrowRight className="size-5" aria-hidden="true" /></span></Link></li>;
  return <section className="the-so" aria-labelledby="viec"><h2 id="viec" className="mb-4">{title}{tasks.length > 0 && <span className="ml-2 font-sans text-base font-semibold text-mo">{tasks.length}</span>}</h2>
    {gap && <Link href={gap.href} className="viec-dau"><span><span className="flex items-center gap-2 text-[15px] text-white/85"><CircleAlert className="size-4.5 text-ma" aria-hidden="true" />{URGENCY[gap.urgency]}</span><b className="mt-1.5 block">{gap.title}</b><span className="mt-1 block text-white/85">{gap.body}</span></span><span className="nut nut-ma mui-ten">{gap.action}</span></Link>}
    {con.length > 0 && <ul className="-mx-2 divide-y divide-vien">{con.slice(0, max).map(row)}</ul>}{con.length > max && <details><summary className="lien-nho">Xem thêm {con.length - max} việc</summary><ul className="-mx-2 divide-y divide-vien">{con.slice(max).map(row)}</ul></details>}
    {!tasks.length && <p className="flex items-center gap-3 rounded-xl bg-non px-4 py-4 font-medium text-la-dam"><CheckCheck className="size-6 shrink-0" aria-hidden="true" />{empty}</p>}</section>;
}
const CHANG: Record<string, string> = { nhan: "vuon", tien: "cho", hai: "hai", giao: "bo-rau", giu: "lau-rau", ve: "nongdan" };
/** Đường rau: sợi lạt buộc sáu chặng của một đơn lại với nhau. Chặng nào máy tự chạy thì sợi lạt liền, chặng nào làm tay thì đứt. */
export const DuongRau = ({ steps }: { steps: FlowStep[] }) => <ol className="duong-rau" aria-label="Đơn đang ở chặng nào">{steps.map((s) => <li key={s.key} data-tay={!s.auto || undefined}><Link href={s.href}><Photo id={CHANG[s.key]} decorative className="duong-anh" sizes="220px" /><span className="duong-ten">{s.name}{!s.auto && <em>Đang làm tay</em>}</span><b><SoChay>{s.big}</SoChay></b><small>{s.small}</small></Link></li>)}</ol>;
/** Danh sách chuẩn bị trước khi mở chợ. Đủ hết thì thu lại thành một dòng. */
export function CacBuocMo({ steps, on }: { steps: ReadyStep[]; on: boolean }) {
  const miss = steps.filter((s) => !s.ok), must = miss.some((s) => s.must), row = (s: ReadyStep) => <li key={s.key}><Link href={s.href} className="buoc-mo" data-ok={s.ok || undefined}>{s.ok ? <CircleCheck className="size-5 text-la" aria-label="Xong" /> : <Circle className={`size-5 ${s.must ? "text-ot" : "text-mo"}`} aria-label={s.must ? "Bắt buộc, chưa xong" : "Nên có, chưa xong"} />}<span><b>{s.title}</b><small>{s.body}</small></span></Link></li>;
  return <section className="the-so"><h2>Thiết lập</h2><p className="phu mt-1">{miss.length ? must ? on ? "Chợ đang chạy nhưng còn thiếu" : "Còn thiếu mới mở chợ được" : on ? "Làm thêm để đỡ bấm tay" : "Đủ để mở chợ" : "Đã đủ, không còn gì phải khai"}</p>{miss.length > 0 && <ul className="mt-3">{miss.map(row)}</ul>}<details className="mt-2"><summary className="lien-nho">{steps.length - miss.length} mục đã xong</summary><ul>{steps.filter((s) => s.ok).map(row)}</ul></details></section>;
}
/** Đường đi của một đợt: mở đơn, khóa, hái, giao. Biết đang ở đoạn nào. */
export function DuongDot({ r, today, now }: { r: { open_at: string; lock_at: string; harvest_on: string; deliver_on: string; status: string }; today: string; now: string }) {
  const gio = (x: string) => gioNgay(x).split(" ngày "), moc: [string, string, number, string?][] = [["Mở đơn", gio(r.open_at)[1], Date.parse(r.open_at), gio(r.open_at)[0]], ["Khóa đơn", gio(r.lock_at)[1], Date.parse(r.lock_at), gio(r.lock_at)[0]], ["Hái", ngay(r.harvest_on), Date.parse(`${r.harvest_on}T00:00:00+07:00`)], ["Giao", ngay(r.deliver_on), Date.parse(`${r.deliver_on}T06:00:00+07:00`)]], t = Date.parse(now), at = r.status === "done" ? 4 : moc.filter(([, , x]) => x <= t).length - 1;
  return <ol className="duong-dot" aria-label="Đường đi của đợt">{moc.map(([k, v, x, g], i) => <li key={k} data-qua={i < at || undefined} data-dang={i === at || undefined} aria-current={i === at ? "step" : undefined} style={i === at && moc[i + 1] ? { "--toi": `${Math.min(96, Math.max(4, ((t - x) / Math.max(1, moc[i + 1][2] - x)) * 100))}%` } as React.CSSProperties : undefined}><b>{k}</b><span>{r.harvest_on === today && k === "Hái" ? "Hôm nay" : v}{g && <small>{g}</small>}</span></li>)}</ol>;
}

export interface Luong { id: string; cropId: string; crop: string; photo: string | null; plot: string; area: number; kg: number; sownOn: string; from: string; to: string; quarantine: string | null }
export const trangThai = (b: Pick<Luong, "from" | "to" | "quarantine" | "sownOn">, today: string): [string, string] => (b.sownOn > today ? [`Gieo ${ngay(b.sownOn)}`, "chip-xam"] : b.quarantine && b.quarantine > today ? [`Cách ly tới ${ngay(b.quarantine)}`, "chip-ot"] : b.to < today ? ["Quá lứa", "chip-ot"] : b.from <= today ? ["Hái được", ""] : [`Còn ${diffDays(b.from, today)} ngày`, "chip-xam"]);
/** Lịch các lứa trên một dải thời gian: nhìn một lần là biết lứa nào hái trước. */
export function LichLua({ beds, today, href, days = 35 }: { beds: Luong[]; today: string; href: string; days?: number }) {
  const start = addDays(today, -7), total = days + 7, x = (d: string) => Math.max(0, Math.min(100, (diffDays(d, start) / total) * 100)), marks = Array.from({ length: Math.ceil(total / 7) }, (_, i) => addDays(start, i * 7));
  return (
    <div className="lich"><div className="lich-dong lich-dau" aria-hidden="true"><span /><span className="relative h-6">{marks.map((m) => <span key={m} className="absolute text-xs text-mo tabular-nums" style={{ left: `${x(m)}%` }}>{ngay(m)}</span>)}</span></div>
      <ul className="relative">{[...beds].sort((a, b) => a.from.localeCompare(b.from)).map((b) => { const [t, c] = trangThai(b, today), safe = b.quarantine && b.quarantine > b.from ? (b.quarantine > b.to ? b.to : b.quarantine) : b.from; return (
        <li key={b.id}><Link href={`${href}/${b.id}`} className="lich-dong viec rounded-xl"><span className="flex items-center gap-3"><CropPhoto id={b.cropId} photo={b.photo} className="size-11" /><span className="leading-tight"><b className="block font-semibold">{b.crop}</b><span className="phu text-sm">{b.plot}, {soKg(b.kg)}</span></span></span>
          <span className="relative block h-9" role="img" aria-label={`Hái từ ${ngay(b.from)} đến ${ngay(b.to)}`}><i className="absolute inset-y-3.5 rounded-full bg-[#cfe0bf]" style={{ left: `${x(b.sownOn)}%`, right: `${100 - x(b.from)}%` }} />{safe > b.from && <i className="cach-ly absolute inset-y-1.5 rounded-l-md" style={{ left: `${x(b.from)}%`, right: `${100 - x(safe)}%` }} />}<i className="thanh-moc absolute inset-y-1.5 rounded-md bg-la" style={{ left: `${x(safe)}%`, width: `${Math.max(1.6, x(addDays(b.to, 1)) - x(safe))}%` }} /><i className="absolute inset-y-0 w-0.5 bg-[#c77d0a]" style={{ left: `${x(today)}%` }} /></span><span className={`chip ${c} lich-nhan justify-self-start`}>{t}</span></Link></li>); })}</ul>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mo"><li className="flex items-center gap-2"><i className="h-1.5 w-5 rounded-full bg-[#cfe0bf]" />Đang lớn</li><li className="flex items-center gap-2"><i className="h-4 w-5 rounded bg-la" />Khoảng hái</li><li className="flex items-center gap-2"><i className="cach-ly h-4 w-5 rounded" />Còn cách ly</li><li className="flex items-center gap-2"><i className="h-4 w-0.5 bg-[#c77d0a]" />Hôm nay</li></ul></div>
  );
}
/** Những gì máy đã làm thay, để người dùng thấy và kiểm tra lại được. */
export const MayDaLam = ({ rows, more }: { rows: { id: string; at: string; action: string; reason: string }[]; more?: { href: string; label: string } }) => <section className="the-so"><h2 className="flex items-center gap-2"><Cog className="banh-rang size-6 text-la" aria-hidden="true" />Máy đã làm thay bạn</h2>{rows.length ? <ol className="nhat-ky-may mt-3">{rows.map((a) => <li key={a.id}><b className="block font-semibold">{a.action}</b><span className="phu block text-[15px]">{a.reason}</span><span className="phu text-sm">{gioNgay(a.at)}</span></li>)}</ol> : <p className="phu mt-2">Bảy ngày qua chưa có việc tự động nào.</p>}{more && <Link href={more.href} className="lien-nho mt-1">{more.label}</Link>}</section>;
