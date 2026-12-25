"use client";
/** Các khối tương tác của website: đếm giờ khóa đơn, chuyện một giỏ rau, soi tem, kéo thử 30 ngày, chọn món. */
import { ArrowRight, Lock, LockOpen, Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ngay } from "@/domain/dates";
import { canHarvest, forecastByDays, growth, quarantineUntil, resolveForecast } from "@/domain/forecast";
import { ACT_LABEL, type Scene } from "@/domain/recipe";
import { SoNguoi } from "./bep";
import { CanhBep } from "./canh-bep";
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

const CHUYEN: { photo: string; title: string; text: string }[] = [
  { photo: "nongdan", title: "Gieo xuống luống", text: "Nông hộ ghi ngày gieo vào sổ trên điện thoại. Từ ngày đó, máy tính được khi nào hái." },
  { photo: "vuon", title: "Rau lớn, chợ báo trước", text: "Bạn thấy loại nào sắp hái, còn bao nhiêu kg. Phun thuốc lúc nào, cách ly mấy ngày đều phải ghi lại." },
  { photo: "cho", title: "Bạn đặt khi rau còn trên luống", text: "Chọn theo rau hoặc theo món. Trước giờ khóa đơn, đổi ý thì hủy miễn phí." },
  { photo: "hai", title: "Có người đặt rồi mới hái", text: "Hợp tác xã hái đúng số đã đặt. Chưa hết ngày cách ly thuốc thì không được hái." },
];
export function ChuyenGioRau() {
  const [on, setOn] = useState(0), list = useRef<HTMLOListElement>(null);
  useEffect(() => { const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-48% 0px -48% 0px" }); list.current?.querySelectorAll("li").forEach((l) => o.observe(l)); return () => o.disconnect(); }, []);
  return (
    <div className="khung grid lg:grid-cols-[minmax(0,1fr)_70px_minmax(0,1fr)] lg:gap-8">
      <div className="hidden lg:block"><div className="sticky top-24 h-[calc(100dvh-8rem)] max-h-[720px] overflow-clip rounded-[2.5rem]">{CHUYEN.map((c, i) => <Photo key={c.photo} id={c.photo} decorative className={`anh-chuyen !absolute inset-0 ${i <= on ? "mo" : ""}`} sizes="560px" />)}<p aria-hidden="true" className="absolute right-7 bottom-5 text-white [text-shadow:0_2px_18px_#0009]"><span key={on} className="so-lat inline-block font-dau text-8xl leading-none font-black">{on + 1}</span><span className="text-2xl">/{CHUYEN.length}</span></p></div></div>
      <div className="than-cay hidden lg:block" aria-hidden="true"><span /></div>
      <ol ref={list} className="grid gap-12 lg:gap-0">{CHUYEN.map((c, i) => <li key={c.title} data-i={i} className={`transition-opacity duration-500 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center ${i === on ? "" : "lg:opacity-65"}`}><Photo id={c.photo} className="hien mb-5 aspect-[4/3] w-full rounded-3xl lg:hidden" sizes="100vw" /><h3 className="font-dau text-3xl font-extrabold lg:text-5xl">{c.title}</h3><p className="mt-3 max-w-md text-lg text-white/85 lg:text-xl">{c.text}</p></li>)}</ol>
    </div>
  );
}

const DONG: { k: string; v: string; why: string }[] = [
  { k: "Người trồng", v: "Hộ và hợp tác xã", why: "Bạn biết rau từ tay ai. Rau có vấn đề thì chợ tìm đúng nơi để hỏi." },
  { k: "Ngày gieo", v: "01/12", why: "Từ ngày gieo tính ra được rau bao nhiêu ngày tuổi. Rau lớn nhanh lạ thường là chỗ nên hỏi lại." },
  { k: "Đã phun", v: "Tỏi ớt, 14/12", why: "Mỗi lần phun phải ghi tên thuốc. Sổ không cho bỏ trống ô này." },
  { k: "Hết cách ly", v: "21/12", why: "Cách ly là số ngày phải chờ sau khi phun rồi mới được hái, in trên bao bì thuốc. Chưa đủ ngày thì chợ khóa nút hái." },
  { k: "Ngày hái", v: "28/12", why: "Rau chỉ hái sau khi có người đặt. Ngày hái và ngày giao đều ghi trên tem." },
];
/** Tem trên giỏ rau, bấm từng dòng để hiểu nó nói gì. Số trên tem là ví dụ. */
export function SoiTem({ qr }: { qr: React.ReactNode }) {
  const [on, setOn] = useState(3);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[430px_minmax(0,1fr)] lg:gap-20">
      <TheTreo className="mx-auto w-full max-w-[430px]"><div className="tem"><div className="flex items-start justify-between gap-4"><div><p className="font-dau text-3xl leading-tight font-black">Cải ngọt</p><p className="text-mo">1,5 kg. Tem ví dụ</p></div>{qr}</div>
        <ul className="mt-4">{DONG.map((d, i) => <li key={d.k}><button type="button" aria-pressed={on === i} onClick={() => setOn(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }} className="dong-tem flex min-h-13 w-full items-center justify-between gap-3 border-t border-dashed border-dat/35 px-3 text-left"><span className="text-mo">{d.k}</span><b className="text-right">{d.v}</b></button></li>)}</ul></div></TheTreo>
      <div><h2 className="tieu-de">Rau sạch thì phải soi được</h2><p className="mt-3 max-w-prose text-lg text-mo">Mỗi giỏ có một tem. Quét mã là thấy sổ của đúng lứa rau đó. Chạm vào từng dòng trên tem để xem nó nói gì.</p>
        <div key={on} className="loi-tem mt-7 rounded-3xl bg-rung p-7 text-white" aria-live="polite"><p className="font-dau text-3xl font-extrabold text-ma">{DONG[on].k}</p><p className="mt-2 text-lg">{DONG[on].why}</p></div></div>
    </div>
  );
}

const GIEO = "2026-03-01", CUOI = 36;
/** Kéo thử một lứa cải từ lúc gieo. Dùng đúng công thức dự báo và cách ly của chợ. */
export function KeoThu() {
  const [d, setD] = useState(17), [extra, setExtra] = useState(false), day = (n: number) => new Date(Date.parse(GIEO) + n * 86400000).toISOString().slice(0, 10), today = day(d);
  const sprays = [{ happened_on: day(14), quarantine_days: 7 }, ...(extra ? [{ happened_on: day(23), quarantine_days: 7 }] : [])], done = sprays.filter((s) => s.happened_on <= today), q = quarantineUntil(done);
  const f = resolveForecast({ days: forecastByDays(GIEO, 25, 30), heat: null, manual: null, quarantine: q }), grow = growth(GIEO, day(25), today), clean = canHarvest(today, q), ripe = today >= f.from, open = clean && ripe, late = today > f.to;
  const say = !clean ? `Đang cách ly thuốc tới ngày ${ngay(q!)}. Chợ khóa nút hái, ai bấm cũng không được.` : late ? "Đã quá khoảng ngày hái đẹp. Trước đó một tuần, chợ đã nhắn nhà hay ăn cải để rau không bị bỏ." : open ? "Hái được rồi. Hợp tác xã hái đúng số đã có người đặt." : d === 0 ? "Vừa gieo xong. Máy đã tính được khoảng ngày hái." : d < 14 ? "Rau đang lớn. Trên chợ đã thấy lứa này, có thể đặt trước." : "Đã hết cách ly nhưng rau chưa đủ lớn.";
  const sun = d / CUOI;
  return (
    <div className="overflow-clip rounded-[2rem] ring-1 ring-vien">
      <div className="troi relative h-72 overflow-clip sm:h-96" aria-hidden="true"><span className="mat-troi" style={{ left: `${8 + sun * 78}%`, top: `${46 - Math.sin(sun * Math.PI) * 36}%` }} /><span className="doi" />
        <div className="luong-ngang absolute inset-x-0 bottom-0 flex h-20 items-start justify-around">{Array.from({ length: 11 }, (_, i) => <span key={i} className={`cay-keo ${i > 6 ? "max-sm:hidden" : ""}`} style={{ "--lon": 0.12 + grow * (0.88 + ((i * 5) % 4) * 0.05), "--tre": `${i * 25}ms` } as CSSProperties}><svg viewBox="-60 -150 120 156" className={!clean ? "phun" : ""}><path d="M0 0C-16-26-50-52-54-96-22-92-3-46 0 0Z" fill="#4f9136" /><path d="M0 0C16-24 48-54 54-92 24-92 4-48 0 0Z" fill="#5da43c" /><path d="M0 0C-26-50-28-108-4-146 26-108 24-46 0 0Z" fill="#7fbf45" /><path d="M-5-4C-10-40-7-90-3-128M4-4C10-40 32-66 46-84M-6-4C-14-40-34-70-46-86" stroke="#eef7cf" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" /></svg></span>)}</div></div>
      <div className="grid gap-6 bg-white p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12"><div>
        <label htmlFor="ngay-keo" className="flex items-baseline justify-between gap-4"><span className="font-dau text-3xl font-extrabold">Ngày thứ {d}</span><span className="text-mo">Kéo để rau lớn</span></label>
        <input id="ngay-keo" type="range" min={0} max={CUOI} value={d} onChange={(e) => setD(Number(e.target.value))} aria-valuetext={`Ngày thứ ${d}. ${say}`} className="keo mt-4 w-full" style={{ "--p": `${(d / CUOI) * 100}%` } as CSSProperties} />
        <div className="relative mt-1 h-12 text-sm text-mo" aria-hidden="true">{([[0, "Gieo"], [14, "Phun"], ...(extra ? [[23, "Phun thêm"]] : []), extra ? [30, "Hết cách ly"] : [25, "Hái được"]] as [number, string][]).map(([n, l]) => <span key={l} className="absolute -translate-x-1/2 border-l-2 border-la pl-1.5 leading-tight whitespace-nowrap first:translate-x-0" style={{ left: `${(n / CUOI) * 100}%`, top: l === "Phun thêm" ? 22 : 0 }}>{l}</span>)}</div>
        <label className="chon mt-3"><input type="checkbox" checked={extra} onChange={(e) => { setExtra(e.target.checked); if (e.target.checked) setD(26); }} />Phun thêm một lần vào ngày thứ 23, cách ly 7 ngày</label></div>
        <div className={`cong flex flex-col justify-center rounded-3xl p-6 ${open && !late ? "cong-mo" : !clean ? "cong-khoa" : ""}`}><p className="flex items-center gap-3 font-dau text-2xl font-extrabold">{open ? <LockOpen className="size-7" aria-hidden="true" /> : <Lock className="size-7" aria-hidden="true" />}{!clean ? "Chưa được hái" : late ? "Rau quá lứa" : open ? "Được hái" : "Chờ rau lớn"}</p><p className="mt-2">{say}</p></div></div>
    </div>
  );
}

export interface MonChon { id: string; name: string; intro: string; photo: string | null; hasPhoto: boolean; crop: string; cropName: string; grams: number; price: number; tags: string[]; minutes: number; scenes: Scene[] }
const KIEU = ["canh", "xào", "luộc", "lẩu", "gỏi", "chay"];
/** Hôm nay nấu gì: lọc theo kiểu, bốc món, xem các bước, đổi số người. */
export function HomNayNauGi({ dishes }: { dishes: MonChon[] }) {
  const [kind, setKind] = useState(""), [id, setId] = useState(dishes[0]?.id), [size, setSize] = useState(4), [spin, setSpin] = useState(false), list = dishes.filter((d) => !kind || d.tags.includes(kind)), d = list.find((x) => x.id === id) ?? list[0], timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  if (!d) return null;
  const pick = () => { if (spin || list.length < 2) return; const target = list.filter((x) => x.id !== d.id)[Math.floor(Math.random() * (list.length - 1))]; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setId(target.id); let n = 0; setSpin(true); timer.current = setInterval(() => { n++; if (n < 9) setId(list[(list.indexOf(d) + n) % list.length].id); else { clearInterval(timer.current); setId(target.id); setSpin(false); } }, 95); };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kiểu món">{["", ...KIEU].map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="kieu first-letter:uppercase">{k || "Món nào cũng được"}</button>)}</div>
      <div className="mt-6 grid overflow-clip rounded-[2rem] bg-white shadow-[0_24px_60px_-30px_#0d3b2666] lg:grid-cols-[1.1fr_1fr]">
        <div className="relative min-h-72 overflow-clip sm:min-h-[420px]"><div key={d.id} className={`absolute inset-0 ${spin ? "" : "anh-ra"}`}>{d.photo || d.hasPhoto ? <Photo id={d.id} photo={d.photo} className="size-full" sizes="(min-width: 1024px) 640px, 100vw" /> : <DiaMon crop={d.crop} tags={d.tags} className="size-full" />}</div>
          <button type="button" onClick={pick} className="nut nut-ma absolute bottom-5 left-5 shadow-lg" aria-disabled={spin}><Shuffle className={`size-5 ${spin ? "animate-spin" : ""}`} aria-hidden="true" />Bốc món khác</button></div>
        <div className="flex flex-col p-6 sm:p-9"><div aria-live={spin ? "off" : "polite"}><h3 className="font-dau text-4xl leading-none font-extrabold">{d.name}</h3><p className="mt-3 text-lg text-mo">{d.intro}</p></div>
          <ol className="mt-6 flex flex-wrap gap-x-1 gap-y-2" aria-label="Các bước">{d.scenes.map((a, i) => <li key={`${d.id}${i}`} className="buoc-nho flex flex-col items-center text-sm font-medium" style={{ animationDelay: `${i * 70}ms` }}><span className="bep-nen grid size-19 place-items-center rounded-2xl"><CanhBep scene={a} crop={d.crop} cold={d.tags.includes("gỏi")} className="w-17" /></span>{ACT_LABEL[a.act]}</li>)}</ol>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7"><SoNguoi value={size} onChange={setSize} /><p className="leading-tight"><b key={d.grams * size} className="nay inline-block text-2xl">{(d.grams * size).toLocaleString("vi-VN")} g</b><span className="block text-mo">{d.cropName.toLowerCase()}, khoảng {(Math.round((d.grams * size * d.price) / 1e6) * 1000).toLocaleString("vi-VN")}đ</span></p></div>
          <Link href={`/mon/${d.id}?nguoi=${size}`} className="nut mui-ten mt-5">Xem cách nấu, {d.minutes} phút<ArrowRight className="size-5" aria-hidden="true" /></Link></div>
      </div>
    </div>
  );
}
