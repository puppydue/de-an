"use client";
/** Trang chủ: mỗi nhịp lăn chuột là một cảnh, hết sáu cảnh là đi hết một vụ rau. Chữ từng cảnh nằm yên trong khung dính, đổi tại chỗ, nên không bao giờ trôi đè lên thước ngày. */
import { ArrowDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAN_HINH, type ManHinh } from "@/config/man-hinh";
import { ngayVu, type Luong } from "@/domain/vuon";
import { DienThoai } from "../dien-thoai";
import { useCuonCanh } from "./cuon-canh";
import { SanKhau, type BienLuong } from "./san-khau";

const CHANG: { ten: string; tieuDe: string; chu: string; so: [string, string][]; man: ManHinh }[] = [
  { ten: "Gieo", tieuDe: "Gieo xuống, ghi vào sổ", chu: "Nông hộ bấm ba lần trên điện thoại là xong một lứa. Từ ngày gieo, máy bắt đầu tính ngày hái.", so: [["Luống", "Của một hộ"], ["Sổ", "Mở từ hôm nay"]], man: "nong-ho" },
  { ten: "Lớn", tieuDe: "Rau lớn theo nắng Đà Nẵng", chu: "Trời ấm rau lớn nhanh, trời lạnh rau chậm lại. Mỗi sáng máy xem nhiệt độ rồi tính lại khoảng ngày hái.", so: [["Tính lại", "Mỗi sáng"], ["Theo", "Nhiệt độ thật"]], man: "ghi-so" },
  { ten: "Cách ly", tieuDe: "Mới phun thuốc thì căng dây", chu: "Chưa đủ ngày cách ly ghi trên nhãn thuốc, chợ khóa nút hái. Không ai mở được, kể cả hợp tác xã.", so: [["Lứa mẫu", "Cách ly 7 ngày"], ["Nút hái", "Đang khóa"]], man: "khoa-hai" },
  { ten: "Đặt trước", tieuDe: "Bạn giữ phần khi rau còn trên luống", chu: "Mỗi thẻ cắm xuống là một phần rau đã có nhà đặt. Chợ chỉ nhận tới số kg còn lại, không bán quá.", so: [["Đổi ý", "Hủy miễn phí"], ["Trước lúc", "Khóa đơn"]], man: "cho" },
  { ten: "Hái", tieuDe: "Đặt bao nhiêu, hái bấy nhiêu", chu: "Hợp tác xã nhận phiếu rồi mới hái. Phần chưa ai đặt vẫn đứng trên luống, không phải đổ bỏ.", so: [["Phiếu hái", "Đúng số đã đặt"], ["Giao", "Kèm tem mã QR"]], man: "phieu" },
];
export function VuRau({ luong, bien, children }: { luong: Luong[]; bien: BienLuong[]; children: ReactNode }) {
  const goc = useRef<HTMLElement>(null), tai = useRef(0), thanh = useRef<HTMLElement>(null), [ngay, setNgay] = useState(0), [o, setO] = useState(0);
  useCuonCanh(goc);
  useEffect(() => {
    const cuon = () => { const ds = goc.current!.querySelectorAll<HTMLElement>("[data-chang]"), y = scrollY; let t = 0; for (let i = 0; i < ds.length - 1; i++) { const a = ds[i].getBoundingClientRect().top + y, b = ds[i + 1].getBoundingClientRect().top + y; if (y >= a) t = i + Math.min(1, (y - a) / (b - a)); } tai.current = t; setNgay(ngayVu(t)); setO(Math.round(t)); if (thanh.current) thanh.current.style.transform = `scaleX(${Math.max(0, (t - 1) / 4)})`; goc.current!.style.setProperty("--t", t.toFixed(3)); };
    goc.current!.dataset.song = "1"; cuon(); addEventListener("scroll", cuon, { passive: true }); addEventListener("resize", cuon); return () => { removeEventListener("scroll", cuon); removeEventListener("resize", cuon); };
  }, []);
  return (
    <section ref={goc} className="vu-rau" data-toi>
      <div className="vu-dan"><SanKhau luong={luong} tai={tai} bien={bien} className="absolute inset-0" /><span className="vu-che" data-dau={o === 0 || undefined} />
        <ol className="vu-canh">{CHANG.map((c, i) => <li key={c.ten} className="khung" inert={o !== i + 1}><div className="vu-loi" data-dang={o === i + 1 || undefined}><h2>{c.tieuDe}</h2><p className="mt-4 max-w-md text-lg text-white/90 lg:text-xl">{c.chu}</p><dl className="mt-6 flex gap-8">{c.so.map(([k, v]) => <div key={k}><dt className="text-[15px] text-white/75">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}</dl>{i === 3 && <Link href="/rau" className="nut nut-ma mui-ten mt-7">Giữ phần của nhà bạn</Link>}</div>
          <figure className="vu-may" data-dang={o === i + 1 || undefined}><DienThoai id={c.man} sizes="260px" /><figcaption className="sr-only">{MAN_HINH[c.man]}</figcaption></figure></li>)}</ol>
        <div className="thuoc-vu khong-in" data-an={o === 0 || undefined} inert={o === 0}><p className="thuoc-ngay"><span>Ngày</span><b>{ngay}</b></p><div className="thuoc-than"><span className="thuoc-vach"><i ref={thanh} /></span><ol>{CHANG.map((c, i) => <li key={c.ten}><a href={`#chang-${i + 1}`} aria-current={o === i + 1 ? "step" : undefined}>{c.ten}</a></li>)}</ol><p className="thuoc-ghi">Vụ mẫu 28 ngày, số ngày là giả định<span className="max-sm:hidden">. Cảnh vườn dựng bằng máy từ ảnh lá rau thật</span></p></div><a href="#cho-sang-nay" className="nut nut-ma max-lg:hidden" style={{ minHeight: 46 }}>Xem rau<ArrowDown className="size-5" aria-hidden="true" /></a></div></div>
      <div className="vu-chu">
        <div data-chang className="vu-mo">{children}</div>
        {CHANG.map((c, i) => <div key={c.ten} id={`chang-${i + 1}`} data-chang className="vu-chang" />)}
      </div>
    </section>
  );
}
