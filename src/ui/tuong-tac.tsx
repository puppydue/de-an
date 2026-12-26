"use client";
/** Các khối tương tác của website: đếm giờ khóa đơn, chọn món. */
import { Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SoNguoi } from "./bep";
import { mauRau } from "./mau-rau";
import { Photo } from "./photo";

/** Đếm tới giờ khóa đơn. `now` là giờ của máy chủ, vì bản xem thử có thể tua ngày. */
export function DemGio({ until, now }: { until: string; now: number }) {
  const [t, setT] = useState(now);
  useEffect(() => { const lag = now - Date.now(), i = setInterval(() => setT(Date.now() + lag), 1000); return () => clearInterval(i); }, [now]);
  const s = Math.max(0, Math.floor((Date.parse(until) - t) / 1000)), parts: [number, string][] = [[Math.floor(s / 86400), "ngày"], [Math.floor(s / 3600) % 24, "giờ"], [Math.floor(s / 60) % 60, "phút"], [s % 60, "giây"]];
  return <div className="grid grid-cols-4 gap-1.5" role="timer" aria-label="Còn lại tới giờ khóa đơn">{parts.map(([n, l]) => <span key={l} className="rounded-xl bg-rung py-2 text-center text-white"><b key={n} className="so-lat block text-2xl leading-none tabular-nums">{String(n).padStart(2, "0")}</b><span className="mt-1 block text-xs text-white/80">{l}</span></span>)}</div>;
}
export interface MonChon { id: string; name: string; intro: string; photo: string | null; hasPhoto: boolean; crop: string; cropName: string; grams: number; price: number; minutes: number }
/** Hôm nay nấu gì: nửa ảnh món, nửa màu của loại rau. Bấm món ở hàng dưới, hoặc để máy bốc giúp. */
export function HomNayNauGi({ dishes, tong }: { dishes: MonChon[]; tong: number }) {
  const list = dishes.filter((d) => d.photo || d.hasPhoto), [id, setId] = useState(list[0]?.id), [size, setSize] = useState(4), d = list.find((x) => x.id === id) ?? list[0];
  if (!d) return null;
  const at = list.indexOf(d), [nen, chu] = mauRau(d.crop), ke = Array.from({ length: Math.min(5, list.length - 1) }, (_, i) => list[(at + i + 1) % list.length]), boc = () => { const x = list.filter((y) => y.id !== d.id); setId(x[Math.floor(Math.random() * x.length)].id); };
  return (
    <section className="nau-nay" style={{ background: nen, color: chu }}>
      <div key={d.id} className="nau-anh"><Photo id={d.id} photo={d.photo} className="size-full" sizes="(min-width: 1024px) 55vw, 100vw" /></div>
      <div className="nau-chu"><h2>Hôm nay nấu gì?</h2>
        <div key={d.id} className="nau-mon" aria-live="polite"><p>{d.name}</p><span>{d.intro}</span></div>
        <dl><div><dt>Nấu trong</dt><dd>{d.minutes} phút</dd></div><div><dt>{d.cropName}</dt><dd>{(d.grams * size).toLocaleString("vi-VN")} g</dd></div><div><dt>Tiền rau</dt><dd>{(Math.round((d.grams * size * d.price) / 1e6) * 1000).toLocaleString("vi-VN")}đ</dd></div></dl>
        <div className="flex flex-wrap items-center gap-3"><SoNguoi value={size} onChange={setSize} /><Link href={`/mon/${d.id}?nguoi=${size}`} className="nut nau-nut">Xem cách nấu</Link><button type="button" onClick={boc} className="loc-mon"><Shuffle className="size-4.5" aria-hidden="true" />Bốc món khác</button></div>
        <div className="nau-ke"><ul>{ke.map((x) => <li key={x.id}><button type="button" onClick={() => setId(x.id)} aria-label={x.name}><Photo id={x.id} photo={x.photo} decorative className="size-full" sizes="140px" /></button></li>)}</ul><Link href="/mon">Cả {tong} món</Link></div></div></section>
  );
}
