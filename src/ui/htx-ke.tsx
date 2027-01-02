"use client";
/** Trang Hợp tác xã: câu chuyện một đợt rau (lướt tới đoạn nào thì hình đổi theo đoạn đó) và phép tính thử phần rau ế. */
import { useEffect, useRef, useState } from "react";
import type { ManHinh } from "@/config/man-hinh";
import { soKg, tien } from "@/domain/dates";
import { tinhThu } from "@/domain/tinh-thu";
import { DienThoai } from "./dien-thoai";
import { Photo } from "./photo";

const DOAN: { luc: string; ten: string; chu: string; anh: string; man: ManHinh }[] = [
  { luc: "Sáng ra vườn", ten: "Ba lần chạm là xong sổ", chu: "Gieo, tưới, bón, phun, thu hoạch đều có nút riêng. Bận tay thì nói một câu, máy điền nháp để bạn xem lại.", anh: "chup-vuon", man: "ghi-so" },
  { luc: "Rau còn trên luống", ten: "Khách giữ phần trước", chu: "Máy tính ngày hái và số kg bán được. Gia đình đặt và chuyển tiền trước giờ khóa đơn.", anh: "vuon", man: "cho" },
  { luc: "Tới giờ khóa đơn", ten: "Phiếu hái tự có", chu: "Loại rau nào, luống nào, mấy kg, cho mấy giỏ. Mỗi lần chia đơn đều ghi lý do.", anh: "luong", man: "phieu" },
  { luc: "Sáng hái", ten: "Hái đúng số, không hái dư", chu: "Lứa còn cách ly thuốc thì nút hái bị khóa. Hộ báo đủ kg, phiếu tự chốt và rau đi giao.", anh: "hai", man: "khoa-hai" },
  { luc: "Khách nhận rau xong", ten: "Tiền tự về tài khoản", chu: "Chợ giữ tiền vài ngày để khách kịp góp ý, rồi chuyển thẳng cho hợp tác xã. Khoản nào đang chờ, khoản nào đã về đều thấy.", anh: "cho", man: "tien-htx" },
  { luc: "Cuối tuần", ten: "Biết vụ sau gieo gì", chu: "Máy cộng đơn đều đặn rồi đề xuất diện tích từng luống. Bạn sửa, duyệt hoặc từ chối.", anh: "nay-mam", man: "gieo" },
];
export function MotDot() {
  const [on, setOn] = useState(0), ds = useRef<HTMLOListElement>(null);
  useEffect(() => { const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-46% 0px -46% 0px" }); ds.current!.querySelectorAll("li").forEach((l) => o.observe(l)); return () => o.disconnect(); }, []);
  return (
    <div className="mot-dot"><div className="mot-hinh" aria-hidden="true">{DOAN.map((d, i) => <span key={d.ten} data-dang={i === on || undefined}><Photo id={d.anh} decorative className="!absolute inset-0 size-full" sizes="(min-width: 1024px) 60vw, 100vw" /><DienThoai id={d.man} decorative className="mot-may" /></span>)}</div>
      <ol ref={ds} tabIndex={0} className="mot-chu">{DOAN.map((d, i) => <li key={d.ten} data-i={i} data-dang={i === on || undefined}><div><p className="mot-luc">{d.luc}</p><h3>{d.ten}</h3><p className="mt-4 max-w-md text-lg text-white/90">{d.chu}</p><span className="mot-nho lg:hidden"><Photo id={d.anh} decorative className="!absolute inset-0 size-full" sizes="100vw" /><DienThoai id={d.man} className="mot-may" /></span></div></li>)}</ol></div>
  );
}

const O: { k: "kg" | "e" | "gia"; nhan: string; min: number; max: number; step: number; doc: (n: number) => string }[] = [
  { k: "kg", nhan: "Mỗi đợt bạn hái", min: 10, max: 400, step: 10, doc: soKg }, { k: "e", nhan: "Phần hay bị ế", min: 0, max: 60, step: 5, doc: (n) => `${n}%` }, { k: "gia", nhan: "Giá bán một kg", min: 5000, max: 50000, step: 1000, doc: tien },
];
export function TinhUe() {
  const [v, setV] = useState({ kg: 80, e: 25, gia: 18000, dot: 4 }), r = tinhThu(v);
  const khay = (ten: string, chu: string, loai: "e" | "dat") => <figure><div className="khay" data-loai={loai} aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} data-e={i >= 20 - r.o || undefined} style={{ backgroundPosition: `${(i % 5) * 25}% ${Math.floor(i / 5) * 33.3}%`, transitionDelay: `${i * 12}ms` }} />)}</div><figcaption className="mt-3"><b className="leading-tight sm:text-lg">{ten}</b><span className="phu block">{chu}</span></figcaption></figure>;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center lg:gap-16">
      <div><div className="grid gap-6">{O.map((o) => <label key={o.k} className="block"><span className="flex items-baseline justify-between gap-4"><span className="font-medium">{o.nhan}</span><b className="font-dau text-3xl font-extrabold tabular-nums">{o.doc(v[o.k])}</b></span><input type="range" className="keo" min={o.min} max={o.max} step={o.step} value={v[o.k]} onChange={(e) => setV({ ...v, [o.k]: Number(e.target.value) })} style={{ "--p": `${((v[o.k] - o.min) / (o.max - o.min)) * 100}%` } as React.CSSProperties} /></label>)}</div>
        <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-[#cfdcc0] pt-6" aria-live="polite"><div><dt className="text-mo">Ế mỗi tháng</dt><dd className="font-dau text-[clamp(1.7rem,1.2rem+1.9vw,2.6rem)] font-extrabold tabular-nums">{soKg(r.eThang)}</dd></div><div><dt className="text-mo">Tính theo giá bán</dt><dd className="font-dau text-[clamp(1.7rem,1.2rem+1.9vw,2.6rem)] font-extrabold text-ot tabular-nums">{tien(r.tienThang)}</dd></div></dl><p className="phu mt-4 text-sm">Tính cho 4 đợt một tháng, theo đúng số bạn kéo. Đây là phép tính, không phải cam kết.</p></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">{khay("Hái rồi mới bán", "Phần xám là rau đã hái mà không ai mua", "e")}{khay("Có đơn rồi mới hái", "Phần đó còn trên luống, chờ người đặt tiếp", "dat")}</div>
    </div>
  );
}
