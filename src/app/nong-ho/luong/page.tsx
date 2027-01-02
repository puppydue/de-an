import { Sprout } from "lucide-react";
import Link from "next/link";
import { savePlot } from "@/app/hanh-dong";
import { GIA_DINH } from "@/config/gia-dinh";
import { getDb } from "@/data";
import type { Plot } from "@/data/types";
import { ngay } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { freePlots } from "@/services/plots";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { LuoiSo } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Luống của tôi" };
const Form = ({ p }: { p?: Plot }) => (
  <ActionForm action={savePlot} hidden={p ? { id: p.id } : {}} reset={!p} className="grid grid-cols-2 gap-4"><div className="col-span-2"><Field label="Tên luống" note={p ? undefined : "Đặt tên sao cho mình dễ nhớ"}><input className="o" name="name" defaultValue={p?.name} required maxLength={60} placeholder="Luống sau nhà" /></Field></div><Field label="Diện tích (m²)" note={p ? undefined : "Dài nhân rộng"}><input className="o" name="area" type="number" inputMode="decimal" min={1} max={10000} step="any" defaultValue={p?.area_m2} required /></Field><Field label="Đất nghỉ (ngày)" note={p ? undefined : "Nghỉ giữa hai vụ"}><input className="o" name="rest" type="number" inputMode="numeric" min={0} max={60} defaultValue={p?.rest_days ?? GIA_DINH.restDays} required /></Field>
    <div className="col-span-2 flex flex-wrap gap-3"><Submit className="nut flex-1" name="active" value="1">{!p ? "Thêm luống" : p.active ? "Lưu" : "Dùng lại luống này"}</Submit>{p?.active && <Submit className="nut nut-ot" name="active" value="0">Ngừng dùng</Submit>}</div></ActionForm>
);
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), k = await db.read(u, farmBook), mine = k.plots.filter((p) => p.farmer_id === u.farmer_id), free = freePlots(mine, k.batches, today), live = mine.filter((p) => p.active), off = mine.filter((p) => !p.active);
  return (
    <><Title note="Có luống mới thì tự thêm ở đây. HTX được báo ngay để tính vào kế hoạch gieo.">Luống của tôi</Title>
      <LuoiSo className="luoi-trang mb-6 max-w-xl" so={[["Đang dùng", `${live.length} luống`], ["Tổng diện tích", `${Math.round(live.reduce((s, p) => s + p.area_m2, 0))} m²`], ["Đang trống", `${Math.round(free.filter((f) => live.some((p) => p.id === f.id)).reduce((s, f) => s + f.free, 0))} m²`, "la"]]} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"><div className="grid gap-4">
        {!live.length && <Empty>Bạn chưa khai luống nào. Thêm luống đầu tiên ở khung bên cạnh.</Empty>}
        {live.map((p) => { const beds = k.batches.filter((b) => b.plot_id === p.id && b.status === "growing"), left = free.find((f) => f.id === p.id)!.free; return <article key={p.id} className="the-so"><div className="flex flex-wrap items-start justify-between gap-3"><h2>{p.name}</h2><span className={`chip ${left > 0 ? "" : "chip-xam"}`}>{left >= p.area_m2 ? "Đang trống" : left > 0 ? "Còn chỗ" : "Đã kín"}</span></div>
          <LuoiSo className="mt-3" so={[["Diện tích", `${p.area_m2} m²`], ["Còn trống", `${left} m²`, left > 0 ? "la" : undefined], ["Đất nghỉ giữa vụ", `${p.rest_days} ngày`]]} />
          {beds.length > 0 && <ul className="mt-3 divide-y divide-vien">{beds.map((b) => <li key={b.id}><Link href={`/nong-ho/lua/${b.id}`} className="grid min-h-12 grid-cols-[1fr_auto_auto] items-center gap-4 py-2"><b className="font-semibold">{k.cropName(b.crop_id)}</b><span className="tabular-nums">{b.area_m2} m²</span><span className="phu">Hái từ {ngay(b.harvest_from)}</span></Link></li>)}</ul>}
          <div className="mt-2 flex flex-wrap items-center gap-x-5">{left > 0 && <Link href="/nong-ho/gieo" className="lien-nho"><Sprout className="size-4.5" aria-hidden="true" />Gieo vào luống này</Link>}</div><details><summary className="lien-nho">Sửa luống</summary><div className="mt-3"><Form p={p} /></div></details></article>; })}
        {off.length > 0 && <details className="the-so"><summary className="flex min-h-11 items-center font-semibold">{off.length} luống đã ngừng dùng</summary><ul className="mt-3 grid gap-6">{off.map((p) => <li key={p.id}><Form p={p} /></li>)}</ul></details>}</div>
        <section id="them" className="the-so scroll-mt-20 max-lg:order-first"><h2 className="mb-4">Thêm luống mới</h2><Form /></section></div></>
  );
}
