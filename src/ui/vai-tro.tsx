"use client";
import Link from "next/link";
import { useState } from "react";
import type { ManHinh } from "@/config/man-hinh";
import { DienThoai } from "./dien-thoai";
const VAI: { id: string; name: string; sum: string; href: string; go: string; steps: [ManHinh, string, string][] }[] = [
  { id: "nha", name: "Gia đình", sum: "Đặt rau trong vài phút, biết rau từ đâu tới.", href: "/rau", go: "Xem rau tuần này", steps: [["thuc-don", "Xếp thực đơn cả tuần", "Trả lời ba câu về bữa ăn. Máy chọn món từ rau đang có, rồi cộng số rau cho cả tuần."], ["soi-lua", "Xem kỹ một loại rau", "Hộ nào trồng, hái ngày nào, phun gì, hết cách ly hôm nào."], ["don", "Theo dõi đơn", "Từ lúc trả tiền tới lúc giao, bước nào cũng có giờ."]] },
  { id: "ho", name: "Nông hộ", sum: "Ghi sổ nhanh, biết trước ngày hái và số kg có người đặt.", href: "/dang-nhap", go: "Vào thử vai nông hộ", steps: [["nong-ho", "Mở máy là biết việc", "Lứa nào sắp hái, luống nào trống, việc gì phải làm hôm nay."], ["noi", "Nói một câu là xong sổ", "“Sáng nay tưới cải ngọt luống một”. Máy điền nháp, bà con xem rồi bấm lưu."], ["khoa-hai", "Không lỡ tay hái sớm", "Phun thuốc xong là khóa hái, tới ngày mới mở."]] },
  { id: "htx", name: "Hợp tác xã", sum: "Bớt gọi điện, bớt giấy, có căn cứ để tính vụ sau.", href: "/hop-tac-xa/dang-ky", go: "Đăng ký hợp tác xã", steps: [["phieu", "Phiếu hái có sẵn", "Khóa đơn xong là có phiếu: hộ nào, luống nào, mấy kg, giao trong mấy giờ."], ["gieo", "Duyệt kế hoạch gieo", "Máy đề xuất theo đơn thật và nói rõ vì sao. HTX sửa, duyệt hoặc bỏ."]] },
  { id: "dp", name: "Điều phối", sum: "Trông cả chợ trên một màn hình.", href: "/dang-nhap", go: "Vào thử vai điều phối", steps: [["dieu-phoi", "Nhìn một lần là đủ", "Bao nhiêu đơn, bao nhiêu tiền, việc nào phải làm hôm nay."], ["viec-tu-dong", "Biết máy đang làm gì", "Việc nào đang bật, chạy lúc mấy giờ, lần cuối có lỗi không."]] },
];
/** Bốn vai, mỗi vai vài màn hình thật kèm lời ngắn. */
export function VaiTro() {
  const [on, setOn] = useState(0), v = VAI[on];
  return (
    <div>
      <div role="tablist" aria-label="Chọn vai" className="flex gap-2 overflow-x-auto pb-1">{VAI.map((x, i) => <button key={x.id} id={`tab-${x.id}`} role="tab" type="button" aria-selected={i === on} aria-controls="vai" tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)} onKeyDown={(e) => { const n = e.key === "ArrowRight" ? (on + 1) % VAI.length : e.key === "ArrowLeft" ? (on + VAI.length - 1) % VAI.length : null; if (n !== null) { setOn(n); document.getElementById(`tab-${VAI[n].id}`)?.focus(); } }} className="min-h-12 shrink-0 rounded-full px-6 text-lg font-semibold ring-1 ring-white/30 transition-colors ring-inset hover:bg-white/10 aria-selected:bg-ma aria-selected:text-rung aria-selected:ring-ma">{x.name}</button>)}</div>
      <div id="vai" role="tabpanel" aria-labelledby={`tab-${v.id}`} key={v.id}><p className="mt-5 max-w-prose text-xl text-white/90">{v.sum}</p>
        <ul className="mt-9 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{v.steps.map(([s, t, d], i) => <li key={s} className="dien-vao" style={{ animationDelay: `${i * 110}ms` }}><div className="cat-may"><DienThoai id={s} className="mx-auto w-[250px]" /></div><h3 className="mt-6 text-2xl">{t}</h3><p className="mt-1.5 text-white/85">{d}</p></li>)}</ul><Link href={v.href} className="nut nut-ma mt-10">{v.go}</Link></div>
    </div>
  );
}
