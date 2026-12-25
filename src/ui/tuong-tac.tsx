"use client";
/** Các khối tương tác của website: đếm giờ khóa đơn, chuyện một giỏ rau, chọn món. */
import { ArrowRight, Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ManHinh } from "@/config/man-hinh";
import { hoaDau } from "@/domain/dates";
import { ACT_LABEL, type Act } from "@/domain/recipe";
import { SoNguoi } from "./bep";
import { DienThoai } from "./dien-thoai";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

/** Đếm tới giờ khóa đơn. `now` là giờ của máy chủ, vì bản xem thử có thể tua ngày. */
export function DemGio({ until, now }: { until: string; now: number }) {
  const [t, setT] = useState(now);
  useEffect(() => { const lag = now - Date.now(), i = setInterval(() => setT(Date.now() + lag), 1000); return () => clearInterval(i); }, [now]);
  const s = Math.max(0, Math.floor((Date.parse(until) - t) / 1000)), parts: [number, string][] = [[Math.floor(s / 86400), "ngày"], [Math.floor(s / 3600) % 24, "giờ"], [Math.floor(s / 60) % 60, "phút"], [s % 60, "giây"]];
  return <div className="grid grid-cols-4 gap-1.5" role="timer" aria-label="Còn lại tới giờ khóa đơn">{parts.map(([n, l]) => <span key={l} className="rounded-xl bg-rung py-2 text-center text-white"><b key={n} className="so-lat block text-2xl leading-none tabular-nums">{String(n).padStart(2, "0")}</b><span className="mt-1 block text-xs text-white/80">{l}</span></span>)}</div>;
}
/** Thẻ treo bằng dây, nghiêng theo con trỏ. */
export function TheTreo({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const move = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--nx", String((e.clientX - r.left) / r.width - 0.5)); e.currentTarget.style.setProperty("--ny", String((e.clientY - r.top) / r.height - 0.5)); };
  return <div className={`the-treo ${className}`} onPointerMove={move} onPointerLeave={(e) => { e.currentTarget.style.setProperty("--nx", "0"); e.currentTarget.style.setProperty("--ny", "0"); }}><div className="the-treo-trong">{children}</div></div>;
}

const CHUYEN: { photo: string; screen: ManHinh; title: string; text: string }[] = [
  { photo: "cay-con", screen: "ghi-so", title: "Gieo xuống luống", text: "Nông hộ ghi ngày gieo vào sổ trên điện thoại. Từ ngày đó, máy tính được khi nào hái." },
  { photo: "vuon", screen: "soi-lua", title: "Rau lớn, chợ báo trước", text: "Bạn thấy loại nào sắp hái, còn bao nhiêu kg. Phun thuốc lúc nào, cách ly mấy ngày đều phải ghi lại." },
  { photo: "cho", screen: "cho", title: "Bạn đặt khi rau còn trên luống", text: "Chọn theo rau, theo món, hoặc xếp thực đơn cho cả tuần. Trước giờ khóa đơn, đổi ý thì hủy miễn phí." },
  { photo: "hai", screen: "phieu", title: "Có người đặt rồi mới hái", text: "Hợp tác xã nhận phiếu, hái đúng số đã đặt. Chưa hết ngày cách ly thuốc thì không được hái." },
  { photo: "bo-rau", screen: "don", title: "Rau tới nhà", text: "Đơn ghi rõ rau đang ở bước nào. Rau dập, thiếu cân thì chụp ảnh báo ngay trong đơn." },
];
export function ChuyenGioRau() {
  const [on, setOn] = useState(0), list = useRef<HTMLOListElement>(null);
  useEffect(() => { const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-48% 0px -48% 0px" }); list.current?.querySelectorAll("li").forEach((l) => o.observe(l)); return () => o.disconnect(); }, []);
  return (
    <div className="khung grid lg:grid-cols-2 lg:gap-20">
      <div className="hidden lg:block"><div className="sticky top-24 h-[calc(100dvh-8rem)] max-h-[740px] overflow-clip rounded-[2.5rem]">{CHUYEN.map((c, i) => <Photo key={c.photo} id={c.photo} decorative className={`anh-chuyen !absolute inset-0 ${i <= on ? "mo" : ""}`} sizes="620px" />)}<span className="absolute inset-0 bg-[#06200f]/30" />{CHUYEN.map((c, i) => <span key={c.screen} className={`canh-buoc absolute inset-0 ${i === on ? "dang" : ""}`}><DienThoai id={c.screen} decorative className="absolute top-1/2 left-1/2 w-[min(290px,36vh)]" /></span>)}<ol aria-hidden="true" className="absolute top-1/2 right-6 grid -translate-y-1/2 gap-2.5">{CHUYEN.map((c, i) => <li key={c.title} className={`w-2 rounded-full transition-all duration-500 ${i === on ? "h-9 bg-ma" : "h-2 bg-white/60"}`} />)}</ol></div></div>
      <ol ref={list} className="grid gap-14 lg:gap-0">{CHUYEN.map((c, i) => <li key={c.title} data-i={i} className={`transition-opacity duration-500 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center ${i === on ? "" : "lg:opacity-65"}`}><div className="hien relative mb-6 grid h-[500px] place-items-center overflow-clip rounded-3xl lg:hidden"><Photo id={c.photo} decorative className="!absolute inset-0 size-full" sizes="100vw" /><span className="absolute inset-0 bg-[#06200f]/30" /><DienThoai id={c.screen} className="w-[215px]" /></div><p className="mb-2 text-white/80 tabular-nums">Bước {i + 1} trên {CHUYEN.length}</p><h3 className="font-dau text-3xl font-extrabold lg:text-5xl">{c.title}</h3><p className="mt-3 max-w-md text-lg text-white/85 lg:text-xl">{c.text}</p></li>)}</ol>
    </div>
  );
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
