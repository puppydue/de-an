"use client";
/** Hai khối giải thích chạy được: đường đi của một bó rau (tự chuyển bước, dừng được) và lịch cách ly thuốc của một lứa. */
import { Check, Lock, LockOpen, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ManHinh } from "@/config/man-hinh";
import { ngay } from "@/domain/dates";
import { canHarvest, forecastByDays, quarantineUntil, resolveForecast } from "@/domain/forecast";
import { DienThoai } from "./dien-thoai";
import { Photo } from "./photo";

const BUOC: { who: string; title: string; text: string; photo: string; screen: ManHinh }[] = [
  { who: "Nông hộ", title: "Gieo và ghi sổ", text: "Bấm chọn loại rau, luống nào, bao nhiêu mét vuông. Tưới, bón, phun cũng ghi bằng một lần bấm.", photo: "nay-mam", screen: "ghi-so" },
  { who: "Máy", title: "Tính ngày hái", text: "Mỗi sáng máy lấy nhiệt độ rồi tính lại khoảng ngày hái và số kg. Một phần được giữ lại phòng sâu bệnh.", photo: "cay-non", screen: "nong-ho" },
  { who: "Gia đình", title: "Đặt khi rau còn trên luống", text: "Thấy còn bao nhiêu kg thì đặt bấy nhiêu. Đổi ý trước giờ khóa đơn thì hủy miễn phí.", photo: "vuon", screen: "cho" },
  { who: "Máy", title: "Khóa đơn, chia cho HTX", text: "Đúng giờ là khóa. Đơn được chia theo quy tắc cố định, lần chia nào cũng ghi lý do.", photo: "chup-vuon", screen: "dieu-phoi" },
  { who: "Hợp tác xã", title: "Hái đúng số đã đặt", text: "Phiếu ghi rõ hộ nào hái luống nào, mấy kg. Lứa còn cách ly thuốc thì không mở phiếu được.", photo: "hai", screen: "phieu" },
  { who: "Gia đình", title: "Nhận rau, xem lại sổ", text: "Biết rau đang ở bước nào. Rau có vấn đề thì báo ngay trong đơn, kèm ảnh.", photo: "bo-rau", screen: "don" },
];
const GIAY = 5500;
export function DuongDi() {
  const [on, setOn] = useState(0), [run, setRun] = useState(false), box = useRef<HTMLDivElement>(null), touched = useRef(false);
  // Tự chạy khi cuộn tới; ai tắt hiệu ứng thì đứng yên, bấm từng bước.
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const o = new IntersectionObserver(([e]) => { if (!touched.current) setRun(e.isIntersecting); }, { threshold: 0.35 }); if (box.current) o.observe(box.current); return () => o.disconnect(); }, []);
  useEffect(() => { if (!run) return; const t = setTimeout(() => setOn((on + 1) % BUOC.length), GIAY); return () => clearTimeout(t); }, [run, on]);
  const stop = (n: number) => { touched.current = true; setRun(false); setOn(n); }, b = BUOC[on];
  return (
    <div ref={box} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14">
      <div className="relative h-[520px] overflow-clip rounded-[2rem] sm:h-[600px] lg:order-2">{BUOC.map((x, i) => <span key={x.title} aria-hidden={i !== on} className={`canh-buoc absolute inset-0 ${i === on ? "dang" : ""}`}><Photo id={x.photo} decorative className="!absolute inset-0 size-full" sizes="(min-width: 1024px) 620px, 100vw" /><span className="absolute inset-0 bg-[#06200f]/35" /><DienThoai id={x.screen} decorative={i !== on} className="absolute top-1/2 left-1/2 w-[225px] sm:w-[262px]" /></span>)}
        <span aria-hidden="true" className="absolute top-5 left-5 rounded-full bg-white px-4 py-1.5 font-semibold text-la-dam">{b.who}</span></div>
      <div><ol className="relative grid">{BUOC.map((x, i) => <li key={x.title} className="buoc-di" data-xong={i < on || undefined} data-dang={i === on || undefined}><button type="button" aria-expanded={i === on} onClick={() => stop(i)} className="grid w-full grid-cols-[44px_minmax(0,1fr)] gap-4 py-2.5 text-left"><span className="cham-buoc">{i < on ? <Check className="size-5" aria-hidden="true" /> : i + 1}</span><span className="self-center"><span className="block text-sm text-mo">{x.who}</span><span className="block font-dau text-xl leading-tight font-extrabold sm:text-2xl">{x.title}</span></span></button><div className="noi-buoc" inert={i !== on}><div><p className="pb-3 pl-[60px] text-lg text-mo">{x.text}</p>{run && i === on && <span aria-hidden="true" className="chay-gio mb-3 ml-[60px]" style={{ animationDuration: `${GIAY}ms` }} />}</div></div></li>)}</ol>
        <button type="button" className="nut nut-vien mt-4" onClick={() => { touched.current = true; setRun(!run); }}>{run ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}{run ? "Dừng" : "Tự chạy từng bước"}</button></div>
    </div>
  );
}

const GIEO = "2026-03-01", CUOI = 36, at = (n: number) => new Date(Date.parse(GIEO) + n * 86400000).toISOString().slice(0, 10), so = (d: string) => Math.round((Date.parse(d) - Date.parse(GIEO)) / 86400000);
/** Lịch của một lứa cải: khoảng cách ly đẩy ngày hái lùi ra sao. Dùng đúng công thức của chợ. */
export function LichLua() {
  const [late, setLate] = useState(false), sprays = [{ happened_on: at(12), quarantine_days: 7 }, ...(late ? [{ happened_on: at(23), quarantine_days: 7 }] : [])], q = quarantineUntil(sprays)!, f = resolveForecast({ days: forecastByDays(GIEO, 25, 30), heat: null, manual: null, quarantine: q }), from = so(f.from), to = Math.min(CUOI, so(f.to) + 1);
  const moc: { d: number; label: string; photo: string; say: string }[] = [
    { d: 0, label: "Gieo", photo: "nay-mam", say: "Nông hộ ghi ngày gieo. Máy tính luôn khoảng ngày hái dự kiến." },
    { d: 12, label: "Phun lần 1", photo: "cay-non", say: `Sổ bắt ghi tên thuốc và số ngày cách ly trên nhãn. Ở đây là 7 ngày, nên khóa tới ${ngay(at(19))}.` },
    ...(late ? [{ d: 23, label: "Phun lần 2", photo: "vuon", say: `Phun lại khi gần tới ngày hái. Máy tự lùi ngày hái tới ${ngay(q)}, khách đã đặt được báo.` }] : []),
    { d: 25, label: late ? "Vẫn khóa" : "Đủ lớn", photo: late ? "vuon" : "hai", say: late ? `Rau đã đủ lớn nhưng thuốc chưa hết cách ly. Nút hái bị khóa, quản lý HTX hay điều phối bấm cũng không được.` : "Rau đủ lớn và đã hết cách ly từ lâu. Hợp tác xã mở phiếu hái được." },
    ...(late ? [{ d: 30, label: "Được hái", photo: "hai", say: "Đủ 7 ngày sau lần phun cuối. Từ hôm nay mới mở phiếu hái." }] : []),
  ];
  const [pick, setPick] = useState(1), m = moc[Math.min(pick, moc.length - 1)], open = canHarvest(at(m.d), quarantineUntil(sprays.filter((s) => s.happened_on <= at(m.d)))) && m.d >= from, x = (n: number) => `${(n / CUOI) * 100}%`;
  const row = (label: string, bars: { a: number; b: number; c: string; t?: string }[]) => <div className="grid gap-1 sm:grid-cols-[130px_minmax(0,1fr)] sm:items-center"><span className="text-[15px] font-medium">{label}</span><span className="relative block h-9 rounded-lg bg-nen">{bars.map((b) => <span key={b.a} className={`thanh-lich absolute inset-y-0 rounded-lg ${b.c}`} style={{ left: x(b.a), width: x(b.b - b.a) }}>{b.t && <span className="absolute inset-0 flex items-center px-3 text-sm font-semibold whitespace-nowrap max-sm:px-2">{b.t}</span>}</span>)}<span aria-hidden="true" className="vach-ngay absolute -inset-y-1.5 w-0.5 bg-rung" style={{ left: x(m.d) }} /></span></div>;
  return (
    <div className="overflow-clip rounded-[2rem] bg-white ring-1 ring-vien">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-vien p-5 sm:px-8"><p className="font-semibold">Lứa cải ngọt, gieo {ngay(GIEO)}<span className="phu block text-[15px] font-normal">Số ngày là ví dụ. Cách tính giống hệt trên chợ.</span></p><div role="group" aria-label="Chọn trường hợp" className="flex rounded-2xl bg-nen p-1">{[["Phun một lần", false], ["Phun lại gần ngày hái", true]].map(([l, v]) => <button key={String(v)} type="button" aria-pressed={late === v} onClick={() => { setLate(v as boolean); setPick(v ? 3 : 1); }} className="min-h-11 rounded-xl px-3.5 text-[15px] leading-tight font-semibold text-mo transition-colors aria-pressed:bg-white aria-pressed:text-la-dam aria-pressed:shadow-sm">{l as string}</button>)}</div></div>
      <div className="grid gap-3 p-5 sm:px-8 sm:pt-7">
        {row("Rau lớn", [{ a: 0, b: 25, c: "bg-[#c9dfae]", t: "Đang lớn" }, { a: 25, b: CUOI, c: "bg-[#e3ecd6]" }])}
        {row("Cách ly thuốc", sprays.map((s) => ({ a: so(s.happened_on), b: so(s.happened_on) + s.quarantine_days, c: "cach-ly text-[#7d1a13]", t: "7 ngày" })))}
        {row("Được hái", [{ a: from, b: to, c: "bg-la text-white", t: to - from > 3 ? `${ngay(f.from)} tới ${ngay(f.to)}` : undefined }])}
        <div className="grid sm:grid-cols-[130px_minmax(0,1fr)]" aria-hidden="true"><span className="max-sm:hidden" /><span className="relative block h-6 text-sm text-mo">{[0, 7, 14, 21, 28, 35].map((n) => <span key={n} className={`absolute whitespace-nowrap ${n % 14 ? "max-sm:hidden" : ""} ${n === 0 ? "" : n === 35 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: x(n) }}>{ngay(at(n))}</span>)}</span></div></div>
      <div role="group" aria-label="Các mốc" className="flex gap-2 overflow-x-auto px-5 pb-5 sm:px-8">{moc.map((c, i) => <button key={c.label} type="button" aria-pressed={c === m} onClick={() => setPick(i)} className="kieu shrink-0">{c.label}<span className="ml-2 opacity-75">{ngay(at(c.d))}</span></button>)}</div>
      <div key={`${late}${m.label}`} className="hien-ra grid border-t border-vien md:grid-cols-[300px_minmax(0,1fr)]" aria-live="polite"><Photo id={m.photo} decorative className="h-48 w-full md:h-full" sizes="(min-width: 768px) 300px, 100vw" /><div className="p-6 sm:p-8"><p className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold ${open ? "bg-la text-white" : "bg-[#fbe6e4] text-[#7d1a13]"}`}>{open ? <LockOpen className="size-5" aria-hidden="true" /> : <Lock className="size-5" aria-hidden="true" />}{open ? "Mở phiếu hái được" : "Chưa được hái"}</p><h3 className="mt-4 text-2xl">{m.label}, {ngay(at(m.d))}</h3><p className="mt-2 max-w-prose text-lg text-mo">{m.say}</p></div></div>
    </div>
  );
}
