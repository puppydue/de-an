"use client";
/** Các khối tương tác của website: đếm giờ khóa đơn, chọn món. */
import { ArrowRight, Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hoaDau } from "@/domain/dates";
import { ACT_LABEL, type Act } from "@/domain/recipe";
import { SoNguoi } from "./bep";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

/** Đếm tới giờ khóa đơn. `now` là giờ của máy chủ, vì bản xem thử có thể tua ngày. */
export function DemGio({ until, now }: { until: string; now: number }) {
  const [t, setT] = useState(now);
  useEffect(() => { const lag = now - Date.now(), i = setInterval(() => setT(Date.now() + lag), 1000); return () => clearInterval(i); }, [now]);
  const s = Math.max(0, Math.floor((Date.parse(until) - t) / 1000)), parts: [number, string][] = [[Math.floor(s / 86400), "ngày"], [Math.floor(s / 3600) % 24, "giờ"], [Math.floor(s / 60) % 60, "phút"], [s % 60, "giây"]];
  return <div className="grid grid-cols-4 gap-1.5" role="timer" aria-label="Còn lại tới giờ khóa đơn">{parts.map(([n, l]) => <span key={l} className="rounded-xl bg-rung py-2 text-center text-white"><b key={n} className="so-lat block text-2xl leading-none tabular-nums">{String(n).padStart(2, "0")}</b><span className="mt-1 block text-xs text-white/80">{l}</span></span>)}</div>;
}
export interface MonChon { id: string; name: string; intro: string; photo: string | null; hasPhoto: boolean; crop: string; cropName: string; grams: number; price: number; tags: string[]; minutes: number; acts: Act[] }
const KIEU = ["canh", "xào", "luộc", "lẩu", "gỏi", "chay"];
/** Hôm nay nấu gì: lọc theo kiểu, bốc món, xem các bước, đổi số người. */
export function HomNayNauGi({ dishes }: { dishes: MonChon[] }) {
  const [kind, setKind] = useState(""), [id, setId] = useState(dishes[0]?.id), [size, setSize] = useState(4), [spin, setSpin] = useState(false), list = dishes.filter((d) => !kind || d.tags.includes(kind)), d = list.find((x) => x.id === id) ?? list[0], timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  if (!d) return null;
  const pick = () => { if (spin || list.length < 2) return; const target = list.filter((x) => x.id !== d.id)[Math.floor(Math.random() * (list.length - 1))]; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setId(target.id); let n = 0; setSpin(true); timer.current = setInterval(() => { n++; if (n < 9) setId(list[(list.indexOf(d) + n) % list.length].id); else { clearInterval(timer.current); setId(target.id); setSpin(false); } }, 95); };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kiểu món">{["", ...KIEU].map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="kieu">{k ? hoaDau(k) : "Món nào cũng được"}</button>)}</div>
      <div className="mt-6 grid overflow-clip rounded-[2rem] bg-white shadow-[0_24px_60px_-30px_#0d3b2666] lg:grid-cols-[1.1fr_1fr]">
        <div className="relative min-h-72 overflow-clip sm:min-h-[420px]"><div key={d.id} className={`absolute inset-0 ${spin ? "" : "anh-ra"}`}>{d.photo || d.hasPhoto ? <Photo id={d.id} photo={d.photo} className="size-full" sizes="(min-width: 1024px) 640px, 100vw" /> : <DiaMon crop={d.crop} tags={d.tags} className="size-full" />}</div>
          <button type="button" onClick={pick} className="nut nut-ma absolute bottom-5 left-5 shadow-lg" aria-disabled={spin}><Shuffle className={`size-5 ${spin ? "animate-spin" : ""}`} aria-hidden="true" />Bốc món khác</button></div>
        <div className="flex flex-col p-6 sm:p-9"><div aria-live={spin ? "off" : "polite"}><h3 className="font-dau text-4xl leading-none font-extrabold">{d.name}</h3><p className="mt-3 text-lg text-mo">{d.intro}</p></div>
          <ol className="mt-6 flex flex-wrap gap-2" aria-label="Các bước">{d.acts.map((a, i) => <li key={`${d.id}${i}`} className="buoc-nho flex items-center gap-2 rounded-full bg-nen py-1.5 pr-4 pl-1.5 font-medium" style={{ animationDelay: `${i * 70}ms` }}><span className="grid size-7 place-items-center rounded-full bg-la text-sm text-white">{i + 1}</span>{ACT_LABEL[a]}</li>)}</ol>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7"><SoNguoi value={size} onChange={setSize} /><p className="leading-tight"><b key={d.grams * size} className="nay inline-block text-2xl">{(d.grams * size).toLocaleString("vi-VN")} g</b><span className="block text-mo">{d.cropName}, khoảng {(Math.round((d.grams * size * d.price) / 1e6) * 1000).toLocaleString("vi-VN")}đ</span></p></div>
          <Link href={`/mon/${d.id}?nguoi=${size}`} className="nut mui-ten mt-5">Xem cách nấu, {d.minutes} phút<ArrowRight className="size-5" aria-hidden="true" /></Link></div>
      </div>
    </div>
  );
}
