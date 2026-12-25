/** Chợ sáng nay: mỗi loại rau là một luống dựng đứng, rê vào thì luống mở rộng. Điện thoại thì các luống nằm ngang. */
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { ngay, soKg, tien } from "@/domain/dates";
import type { SiteCrop } from "@/services/site";
import { Photo } from "../photo";
export function LuongRau({ crops }: { crops: SiteCrop[] }) {
  const top = Math.max(1, ...crops.map((c) => c.now?.leftKg ?? 0));
  return (
    <ul className="hang-dung">{crops.map((c) => { const con = c.now?.leftKg ?? 0; return (
      <li key={c.id} className="luong-dung"><Link href={`/rau/${c.id}`}><ViewTransition name={`rau-${c.id}`} share="anh-di"><span className="luong-anh"><Photo id={c.id} photo={c.photo} decorative className="size-full" sizes="(min-width: 1024px) 700px, 100vw" /></span></ViewTransition><span className="luong-che" />
        <span className="luong-chu"><span className="luong-ten">{c.name}</span><span className="luong-gia">{tien(c.price)}<small>/kg</small></span>
          <span className="luong-them"><span><span className="block">{con > 0 ? <>Còn <b>{soKg(con)}</b> trên luống</> : c.now ? "Đợt này đã hết chỗ" : c.later ? `Dự kiến hái ${ngay(c.later.from)}` : "Chưa có lứa nào"}</span>{con > 0 && <span className="muc-con mt-3"><i style={{ width: `${Math.max(8, (con / top) * 100)}%` }} /></span>}<span className="mt-4 flex items-center gap-2 font-semibold text-ma">{con > 0 ? "Xem và đặt trước" : "Xem loại này"}<ArrowUpRight className="size-5" aria-hidden="true" /></span></span></span></span></Link></li>); })}</ul>
  );
}
