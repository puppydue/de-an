"use client";
/** Trang Nấu gì: món có ảnh thật xếp thành bàn ăn kéo ngang, dưới là danh sách món, rê vào thì ảnh chạy theo con trỏ. */
import { ArrowLeft, ArrowRight, Clock, Search } from "lucide-react";
import Link from "next/link";
import { useRef, useState, ViewTransition, type PointerEvent } from "react";
import { Photo } from "./photo";
export interface MonAn { id: string; name: string; intro: string; photo: string | null; coAnh: boolean; crop: string; cropName: string; cropPhoto: string | null; minutes: number; steps: number; tags: string[]; grams: number }
const khongDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

export function BanAn({ list }: { list: MonAn[] }) {
  const ray = useRef<HTMLUListElement>(null), di = (d: number) => ray.current?.scrollBy({ left: d * Math.min(ray.current.clientWidth * 0.8, 900), behavior: "smooth" });
  return (
    <div className="ban-an"><ul ref={ray} aria-label="Món có ảnh" tabIndex={0}>{list.map((d, i) => <li key={d.id}><Link href={`/mon/${d.id}`} className="dia"><ViewTransition name={`mon-${d.id}`} share="anh-di"><span className="dia-anh"><Photo id={d.id} photo={d.photo} decorative priority={i < 2} className="size-full" sizes="(min-width: 1024px) 560px, 82vw" /></span></ViewTransition><span className="dia-chu"><b>{d.name}</b><span><Clock className="size-4.5" aria-hidden="true" />{d.minutes} phút</span></span></Link></li>)}</ul>
      <div className="khung mt-5 flex justify-end gap-2 max-sm:hidden"><button type="button" aria-label="Món trước" onClick={() => di(-1)} className="nut nut-mo size-13 !px-0"><ArrowLeft className="size-6" aria-hidden="true" /></button><button type="button" aria-label="Món sau" onClick={() => di(1)} className="nut nut-ma size-13 !px-0"><ArrowRight className="size-6" aria-hidden="true" /></button></div></div>
  );
}
export function ThucDonDai({ list, rau, dau }: { list: MonAn[]; rau: { id: string; name: string }[]; dau?: string }) {
  const [loc, setLoc] = useState(dau ?? ""), [q, setQ] = useState(""), [xem, setXem] = useState<MonAn | null>(null), anh = useRef<HTMLDivElement>(null), key = khongDau(q.trim());
  const ra = list.filter((d) => (!loc || d.crop === loc) && (!key || [d.name, d.cropName, ...d.tags].some((t) => khongDau(t).includes(key))));
  const di = (e: PointerEvent) => { if (e.pointerType === "mouse" && anh.current) anh.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2"><div role="group" aria-label="Lọc theo rau" className="flex flex-wrap gap-2">{[{ id: "", name: "Tất cả" }, ...rau].map((c) => <button key={c.id} type="button" aria-pressed={loc === c.id} onClick={() => setLoc(c.id)} className="kieu">{c.name}</button>)}</div><label className="o-hinh w-full sm:ml-auto sm:w-72"><span className="sr-only">Tìm món</span><input type="search" className="o rounded-full" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm món, ví dụ: canh" /><Search aria-hidden="true" /></label></div>
      <p className="sr-only" role="status">{ra.length} món</p>
      <ul className="thuc-don-dai mt-7" onPointerMove={di} onPointerLeave={() => setXem(null)}>{ra.map((d) => <li key={d.id} onPointerEnter={(e) => { if (e.pointerType === "mouse") setXem(d); }}><Link href={`/mon/${d.id}`}><Photo id={d.id} photo={d.photo} fallback={d.crop} decorative className="anh-nho" sizes="72px" /><span className="mon-ten">{d.name}</span><span className="mon-rau">{d.cropName}<small>{d.grams} g mỗi người</small></span><span className="mon-phut">{d.minutes} phút<small>{d.steps} bước</small></span><ArrowRight className="mon-di size-6" aria-hidden="true" /></Link></li>)}</ul>
      {!ra.length && <p className="py-10 text-lg text-mo">Không thấy món nào. Thử chữ khác hoặc bỏ lọc.</p>}
      <div ref={anh} className="anh-theo" data-mo={!!xem || undefined} aria-hidden="true">{xem && <span key={xem.id}><Photo id={xem.id} photo={xem.photo} fallback={xem.crop} decorative className="size-full" sizes="300px" />{!xem.coAnh && !xem.photo && <i>Ảnh {xem.cropName.toLowerCase()}</i>}</span>}</div>
    </div>
  );
}
