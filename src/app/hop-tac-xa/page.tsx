import Link from "next/link";
import { getDb } from "@/data";
import { getSite } from "@/services/site";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
export const metadata = { title: "Hợp tác xã" };
const GIVE = [["Ghi sổ trong ba lần chạm", "Gieo, tưới, bón, phun, thu hoạch. Bận tay thì nói một câu, máy điền nháp để bạn xem lại."], ["Biết trước cần hái bao nhiêu", "Tới ngày hái là có phiếu: loại rau nào, luống nào, mấy kg, cho mấy giỏ."], ["Rau dư có người lo", "Bảy ngày trước khi hái, rau chưa có người đặt được đẩy lên đầu phần gợi ý món."], ["Vụ sau gieo gì", "Hệ thống cộng đơn đều đặn rồi đề xuất diện tích từng luống. Hợp tác xã sửa, duyệt hoặc từ chối."]];
export default async function Page() {
  const s = await getSite(), demo = getDb().mode === "demo";
  return (
    <Site><section className="khung grid gap-8 py-10 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16"><div><h1 className="text-[clamp(2rem,1.6rem+1.6vw,3rem)]">Bán rau trước khi hái</h1><p className="mt-4 max-w-prose text-lg text-mo">Hợp tác xã nhận đơn chắc chắn, hái đúng số, và có căn cứ để tính vụ sau.</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/hop-tac-xa/dang-ky" className="nut">Đăng ký tham gia</Link><Link href="/dang-nhap" className="nut nut-vien">Vào trang làm việc</Link></div></div><Photo id="nongdan" priority className="aspect-[4/3] w-full rounded-2xl" sizes="(min-width: 1024px) 580px, 100vw" /></section>
      <section className="bg-nen"><div className="khung grid gap-x-16 gap-y-9 py-14 sm:grid-cols-2 lg:py-20">{GIVE.map(([t, d]) => <div key={t}><h2>{t}</h2><p className="mt-2 max-w-prose text-mo">{d}</p></div>)}</div></section>
      <section className="khung py-14 lg:py-20"><h2 className="mb-5">Các hợp tác xã trên chợ</h2><ul className="divide-y divide-vien border-y border-vien">{s.coops.map((c) => <li key={c.id} className="grid gap-1 py-5 sm:grid-cols-[1fr_2fr]"><h3 className="text-lg">{c.name}</h3><p className="text-mo">{c.address}{c.certificate && <span className="block">Chứng nhận: {c.certificate}</span>}</p></li>)}</ul>{demo && <p className="phu mt-4">Thông tin trong bản xem thử là giả định, chưa phải hợp tác với các đơn vị này.</p>}</section></Site>
  );
}
