import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
const GIAY: { t: string; d: string; look: string[]; href?: string; src?: string }[] = [
  { t: "VietGAP", d: "Quy trình trồng an toàn: đất, nước, phân, thuốc đều phải ghi chép. Tổ chức chứng nhận xuống vườn kiểm tra rồi mới cấp giấy.", look: ["Tên tổ chức cấp giấy", "Mã số chứng nhận", "Ngày hết hạn"], href: "https://mae.gov.vn/noidung/Lists/DuThaoVanBan/Attachments/1937/2.2.%20Thuy%E1%BA%BFt%20minh%20DT%20TCVN%20VietGAP%20Y%C3%AAu%20c%E1%BA%A7u%20chung.%206.5.2025.doc", src: "Thuyết minh dự thảo TCVN VietGAP, 2025" },
  { t: "OCOP", d: "Chương trình Mỗi xã một sản phẩm, chấm từ 1 tới 5 sao. Chỉ sản phẩm từ 3 sao và còn hạn mới được in dấu OCOP.", look: ["Số sao", "Tên sản phẩm, tên đơn vị", "Giấy có hạn 36 tháng"], href: "https://nongnghiepmoitruong.vn/tu-nhan-ocop-den-cam-ket-ve-thuong-hieu-chat-luong-d812654.html", src: "Báo Nông nghiệp và Môi trường" },
  { t: "Hữu cơ", d: "Không dùng thuốc, phân hóa học tổng hợp hay giống biến đổi gen. Đất phải qua một thời gian chuyển đổi mới được công nhận. Theo Nghị định 109/2018/NĐ-CP.", look: ["Tiêu chuẩn ghi trên giấy", "Tên tổ chức cấp", "Diện tích được chứng nhận"] },
];
/** Đọc giấy chứng nhận. Chợ không vẽ logo chứng nhận: dấu đó chỉ đơn vị được cấp mới có quyền in. */
export function ChungNhan() {
  return (
    <div><h3 className="font-dau text-3xl font-extrabold lg:text-4xl">Đọc giấy chứng nhận thế nào?</h3>
      <ul className="mt-6 grid gap-4 lg:grid-cols-3">{GIAY.map((g) => <li key={g.t} className="hien flex flex-col rounded-3xl bg-white p-6 ring-1 ring-vien sm:p-7"><h4 className="font-dau text-3xl font-extrabold text-la-dam">{g.t}</h4><p className="mt-2 text-mo">{g.d}</p><p className="mt-5 font-semibold">Nhìn vào đâu</p><ul className="mt-1 grid divide-y divide-vien">{g.look.map((l) => <li key={l} className="py-2">{l}</li>)}</ul>{g.href && <a href={g.href} target="_blank" rel="noreferrer" className="lien-nho mt-auto self-start pt-3">{g.src}<ArrowUpRight className="size-4 shrink-0" aria-hidden="true" /></a>}</li>)}</ul>
      <div className="hien mt-5 grid gap-5 rounded-3xl bg-rung p-6 text-white sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12"><div><h4 className="text-2xl">Vì sao ở đây không có logo VietGAP?</h4><p className="mt-2 max-w-prose text-white/90">Rau trồng theo VietGAP chưa có một logo chung của nhà nước. Trên bao bì là dấu của tổ chức đã cấp giấy. Dấu đó chỉ nơi được cấp mới có quyền in, nên chợ không tự vẽ. Hợp tác xã tải logo và ảnh giấy của mình lên thì khách mới thấy.</p></div><div className="flex flex-wrap gap-3"><a href="https://danangfantasticity.com/en/ocop-da-nang/rau-an-qua-tuy-loan-san-pham-ocop-da-nang" target="_blank" rel="noreferrer" className="nut nut-ma">Xem bao bì thật của rau Túy Loan<ArrowUpRight className="size-5 shrink-0" aria-hidden="true" /></a><Link href="/hop-tac-xa" className="nut nut-mo">Các hợp tác xã trên chợ</Link></div></div></div>
  );
}
