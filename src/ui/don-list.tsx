"use client";
import { ArrowRight, Repeat, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { OrderStatus } from "@/data/types";
import { ngay, thuNgay, tien } from "@/domain/dates";
import { ORDER_LABEL, ORDER_STEPS } from "@/domain/order-status";
import { CropPhoto } from "./photo";
export interface DonRow { id: string; status: OrderStatus; at: string; round: string; deliverOn: string; plan: boolean; total: number; items: { cropId: string; name: string; kg: string; photo: string | null }[]; needChoice: boolean; reviewed: boolean; refundDue: number }
const NHOM: [string, string, (d: DonRow) => boolean][] = [["tat-ca", "Tất cả", () => true], ["cho-tien", "Chờ chuyển tiền", (d) => d.status === "placed"], ["dang-lam", "Đang chuẩn bị", (d) => ["paid", "locked", "matched", "harvesting"].includes(d.status)], ["dang-giao", "Đang giao", (d) => d.status === "delivering"], ["xong", "Đã nhận", (d) => d.status === "delivered"], ["huy", "Đã hủy", (d) => d.status === "cancelled"]];
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
export function DonList({ list }: { list: DonRow[] }) {
  const [tab, setTab] = useState("tat-ca"), [q, setQ] = useState(""), [n, setN] = useState(8), f = NHOM.find(([k]) => k === tab)![2], key = plain(q.trim()), found = list.filter((d) => f(d) && (!key || plain([d.id, d.round, ...d.items.map((i) => i.name)].join(" ")).includes(key)));
  return (
    <div><div className="mb-5 grid gap-3"><label className="o-hinh max-w-xl"><span className="sr-only">Tìm đơn</span><input className="o rounded-full" type="search" placeholder="Tìm theo tên rau hoặc mã đơn" value={q} onChange={(e) => setQ(e.target.value)} /><Search aria-hidden="true" /></label><div role="group" aria-label="Lọc đơn" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">{NHOM.filter(([k, , g]) => k === "tat-ca" || list.some(g)).map(([k, l, g]) => <button key={k} type="button" className="kieu flex shrink-0 items-center gap-2" aria-pressed={tab === k} onClick={() => { setTab(k); setN(8); }}>{l}<span className="text-sm font-normal">{list.filter(g).length}</span></button>)}</div></div>
      <ul key={tab} className="grid gap-4">{found.slice(0, n).map((d) => { const step = ORDER_STEPS.indexOf(d.status); return (
        <li key={d.id} className="the-so hien-ra !p-0"><Link href={`/cho/don/${d.id}`} className="viec block rounded-3xl p-4 sm:p-6"><span className="flex flex-wrap items-center gap-x-3 gap-y-1"><b className="text-lg font-semibold">Giao {thuNgay(d.deliverOn)}</b><span className={`chip ${d.status === "placed" ? "chip-nghe" : d.status === "cancelled" ? "chip-xam" : ""}`}>{ORDER_LABEL[d.status]}</span>{d.needChoice && <span className="chip chip-ot">Cần bạn chọn</span>}{d.plan && <span className="chip chip-xam">Gói tuần</span>}<span className="phu text-sm sm:ml-auto">Đặt {ngay(d.at)}, {d.id}</span></span>
          <span className="mt-3 flex items-center gap-4"><span className="flex -space-x-3">{d.items.slice(0, 4).map((i) => <CropPhoto key={i.cropId} id={i.cropId} photo={i.photo} className="size-14 ring-3 ring-white" />)}</span><span className="flex-1 leading-snug">{d.items.map((i) => `${i.kg} ${i.name.toLowerCase()}`).join(", ") || "Không còn rau"}</span><b className="text-lg tabular-nums">{tien(d.total)}</b></span>
          {step >= 0 && d.status !== "delivered" && <span className="mt-4 flex gap-1" aria-hidden="true">{ORDER_STEPS.map((x, i) => <i key={x} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-la" : "bg-vien"}`} />)}</span>}</Link>
          <div className="flex flex-wrap items-center gap-2 border-t border-vien px-4 py-3 sm:px-6">{d.refundDue > 0 && <span className="mr-auto text-sm font-medium">Chờ hoàn {tien(d.refundDue)}</span>}<span className="ml-auto" />{d.status === "delivered" && !d.reviewed && <Link href={`/cho/don/${d.id}#cham`} className="nut nut-vien" style={{ minHeight: 44 }}>Chấm điểm</Link>}{(d.status === "delivered" || d.status === "cancelled") && <Link href={`/cho?lai=${d.id}`} className="nut nut-vien" style={{ minHeight: 44 }}><Repeat className="size-4.5" aria-hidden="true" />Mua lại</Link>}<Link href={`/cho/don/${d.id}`} className={`nut ${d.status === "placed" ? "" : "nut-vien"} mui-ten`} style={{ minHeight: 44 }}>{d.status === "placed" ? "Chuyển tiền" : "Xem đơn"}<ArrowRight className="size-4.5" aria-hidden="true" /></Link></div></li>); })}</ul>
      {!found.length && <p className="rounded-3xl bg-white p-10 text-center ring-1 ring-vien">Không có đơn nào khớp.</p>}
      {found.length > n && <button type="button" className="nut nut-vien mt-5 w-full" onClick={() => setN(n + 8)}>Xem thêm đơn cũ</button>}</div>
  );
}
