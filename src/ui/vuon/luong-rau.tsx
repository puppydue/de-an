/** Sạp rau ở trang chủ: mỗi loại rau một ô ảnh cao, giá treo ở góc trên như thẻ giá ngoài chợ, tên và số kg luôn thấy. Rê vào thì ô mở rộng. */
import Link from "next/link";
import { ViewTransition } from "react";
import { ngay, soKg, tien } from "@/domain/dates";
import type { SiteCrop } from "@/services/site";
import { Photo } from "../photo";
export function LuongRau({ crops }: { crops: SiteCrop[] }) {
  return (
    <ul className="hang-dung">{crops.map((c) => { const con = c.now?.leftKg ?? 0; return (
      <li key={c.id} className="luong-dung" data-het={con <= 0 || undefined}><Link href={`/rau/${c.id}`}><ViewTransition name={`rau-${c.id}`} share="anh-di"><span className="luong-anh"><Photo id={c.id} photo={c.photo} decorative className="size-full" sizes="(min-width: 1024px) 900px, 100vw" /></span></ViewTransition><span className="luong-che" />
        <span className="luong-gia"><b>{tien(c.price)}</b><small>một ký</small></span>
        <span className="luong-chu"><b className="luong-ten">{c.name}</b><span className="luong-con">{con > 0 ? `Còn ${soKg(con)}` : c.now ? "Đợt này đã hết chỗ" : c.later ? `Hái từ ${ngay(c.later.from)}` : "Chưa mở bán"}</span><span className="luong-them"><span><span className="nut nut-ma">{con > 0 ? "Xem và đặt trước" : "Xem loại này"}</span></span></span></span></Link></li>); })}</ul>
  );
}
