"use client";
/** Quầy rau: tìm, lọc, sắp xếp, thả tim và thêm vào giỏ ngay trên thẻ. */
import { Heart, Search, SlidersHorizontal, Star, Truck, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { conLai } from "@/domain/basket";
import { ngay, thuNgay, tien } from "@/domain/dates";
import { moGio, ThanhGio, ThemGio, TimRau, useGio, type Hang } from "./gio";
import { Photo } from "./photo";

export interface Rau { id: string; name: string; price: number; photo: string | null; /** null = chưa mở đặt. */ hang: Hang | null; from: string | null; to: string | null; coops: string[]; rating: { mean: number; n: number } | null; fav: boolean; times: number; dishes: string[] }
const khongDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
type Loc = "tat-ca" | "dang-ban" | "thich" | "hay-mua" | "sap-co";
const LOC: [Loc, string, (r: Rau) => boolean][] = [["tat-ca", "Tất cả", () => true], ["dang-ban", "Đặt được ngay", (r) => !!r.hang && r.hang.left > 0], ["hay-mua", "Nhà mình hay mua", (r) => r.times > 0], ["thich", "Đã thích", (r) => r.fav], ["sap-co", "Đang lớn", (r) => !r.hang]];
const XEP: [string, string, (a: Rau, b: Rau) => number][] = [["hop", "Gợi ý", (a, b) => Number(!!b.hang) - Number(!!a.hang) || b.times - a.times || (b.hang?.left ?? 0) - (a.hang?.left ?? 0)], ["re", "Giá thấp trước", (a, b) => a.price - b.price], ["dat", "Giá cao trước", (a, b) => b.price - a.price], ["diem", "Điểm cao trước", (a, b) => (b.rating?.mean ?? 0) - (a.rating?.mean ?? 0)], ["ten", "Tên A tới Z", (a, b) => a.name.localeCompare(b.name, "vi")]];

export const Sao = ({ mean, n }: { mean: number; n?: number }) => <span className="inline-flex items-center gap-1 text-sm font-medium"><Star className="size-4 fill-[#e0a100] text-[#e0a100]" aria-hidden="true" />{mean.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}<span className="sr-only"> trên 5</span>{n !== undefined && <span className="font-normal text-mo">({n})</span>}</span>;

export function TheRauBan({ r, guest }: { r: Rau; guest?: boolean }) {
  const tag = r.hang ? conLai(r.hang.left) : null;
  return (
    <li data-hang className="the-ban hien-ra h-full">
      <div className="relative"><Link href={`/rau/${r.id}`} className="khung-anh" aria-label={`Xem ${r.name.toLowerCase()}`}><ViewTransition name={`rau-${r.id}`} share="anh-di"><Photo id={r.id} photo={r.photo} decorative loai className="aspect-square w-full" sizes="(min-width: 1024px) 290px, 50vw" /></ViewTransition>{tag && <span className={`chip ${tag[1]} absolute bottom-2 left-2 shadow-sm`}>{tag[0]}</span>}</Link><TimRau cropId={r.id} name={r.name} on={r.fav} guest={guest} className="absolute top-2 right-2" /></div>
      <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
        <div className="flex items-start justify-between gap-x-2 max-sm:min-h-13 max-sm:flex-col"><h3 className="text-lg"><Link href={`/rau/${r.id}`} className="lien-ten">{r.name}</Link></h3>{r.rating && <Sao {...r.rating} />}</div>
        <p className="mt-0.5"><b className="text-lg font-bold">{tien(r.price)}</b><span className="phu">/kg</span></p>
        <p className="phu mt-1 text-sm leading-snug">{r.hang ? <span className="flex items-center gap-1.5"><Truck className="size-4 shrink-0" aria-hidden="true" />Giao {thuNgay(r.hang.deliverOn)}</span> : r.from ? `Dự kiến hái ${ngay(r.from)}` : "Chưa có lứa nào"}{r.coops.length > 0 && <span className="mt-0.5 line-clamp-1">{r.coops.join(", ")}</span>}</p>
        <div className="mt-auto pt-3">{r.hang ? <ThemGio h={r.hang} /> : <Link href={`/rau/${r.id}`} className="nut nut-vien w-full rounded-full text-[15px]" style={{ minHeight: 48 }}>Xem trước</Link>}</div>
      </div>
    </li>
  );
}
export function Quay({ list, hang, guest, note }: { list: Rau[]; hang: Hang[]; guest?: boolean; note?: string }) {
  const [q, setQ] = useState(""), [loc, setLoc] = useState<Loc>("tat-ca"), [xep, setXep] = useState("hop"), key = khongDau(q.trim());
  // Tìm theo tên rau, tên món nấu được và tên HTX, gõ không dấu cũng ra.
  const found = list.filter(LOC.find(([k]) => k === loc)![2]).filter((r) => !key || [r.name, ...r.coops, ...r.dishes].some((t) => khongDau(t).includes(key))).sort(XEP.find(([k]) => k === xep)![2]), tabs = LOC.filter(([k, , f]) => k === "tat-ca" || list.some(f));
  return (
    <section aria-label="Quầy rau">
      <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <label className="o-hinh"><span className="sr-only">Tìm rau</span><input className="o rounded-full pr-12" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm rau, món hoặc hợp tác xã" /><Search aria-hidden="true" /></label>
        <label className="o-hinh lg:w-60"><span className="sr-only">Sắp xếp</span><select className="o rounded-full" value={xep} onChange={(e) => setXep(e.target.value)}>{XEP.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><SlidersHorizontal aria-hidden="true" /></label>
        <div role="group" aria-label="Lọc rau" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:col-span-2 lg:mx-0 lg:px-0">{tabs.map(([k, l, f]) => <button key={k} type="button" aria-pressed={loc === k} onClick={() => setLoc(k)} className="kieu flex shrink-0 items-center gap-2">{k === "thich" && <Heart className="size-4" aria-hidden="true" />}{l}<span className="text-sm font-normal">{list.filter(f).length}</span></button>)}</div>
      </div>
      {note && <p className="phu mb-4">{note}</p>}
      <p className="sr-only" role="status">{found.length} loại rau</p>
      {found.length ? <ul key={loc + xep} className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{found.map((r) => <TheRauBan key={r.id} r={r} guest={guest} />)}</ul>
        : <div className="rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-vien"><p className="text-lg font-semibold">Không thấy rau nào khớp</p><button type="button" className="nut nut-vien mt-4" onClick={() => { setQ(""); setLoc("tat-ca"); }}><X className="size-5" aria-hidden="true" />Bỏ lọc</button></div>}
      <ThanhGio hang={hang} />
    </section>
  );
}
/** Mở từ "Đặt lại": cho đơn cũ vào giỏ rồi mở giỏ để khách xem. Không tự đặt. */
export function NapGio({ items, missing }: { items: { key: string; kg: number }[]; missing: string[] }) {
  const { set } = useGio(), done = useRef(false);
  useEffect(() => { if (done.current) return; done.current = true; for (const i of items) set(i.key, i.kg); window.history.replaceState(null, "", "/cho"); if (items.length) setTimeout(moGio, 350); }, [items, set]);
  return <p role="status" className="mb-4 rounded-2xl bg-non px-4 py-3 font-medium text-la-dam">{items.length ? "Đã cho rau của đơn cũ vào giỏ." : "Đợt này không có rau như đơn cũ."}{missing.length > 0 && ` Không còn đủ: ${missing.join(", ")}.`}</p>;
}
