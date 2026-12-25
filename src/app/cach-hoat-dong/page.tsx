import Link from "next/link";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { KeoThu } from "@/ui/tuong-tac";
export const metadata = { title: "Cách hoạt động" };
const PARTS: [string, string, string[]][] = [
  ["vuon", "Vườn báo trước ngày hái", ["Nông hộ ghi ngày gieo, tưới, bón, phun vào sổ trên điện thoại.", "Hệ thống tính khoảng ngày hái và số kg có thể bán. Một phần được giữ lại phòng sâu bệnh, thời tiết."]],
  ["cho", "Gia đình đặt trước", ["Bạn chọn rau, hoặc chọn món rồi hệ thống tính số rau cho đủ người.", "Đặt là được giữ chỗ. Trước giờ khóa đơn, bạn hủy lúc nào cũng được."]],
  ["hai", "Hợp tác xã hái đúng số", ["Tới giờ khóa, đơn được chia cho các hợp tác xã theo quy tắc cố định, có ghi lý do.", "Lỡ thiếu rau, bạn chọn đổi loại khác hoặc nhận lại tiền."]],
];
const QA = [["Tôi trả tiền thế nào?", "Sau khi đặt, bạn quét mã để chuyển khoản. Điều phối xác nhận khi thấy tiền. Đơn chưa trả tới giờ khóa sẽ tự hủy."], ["Làm sao biết rau đã hết cách ly thuốc?", "Mỗi lần phun, nông hộ ghi tên thuốc và số ngày cách ly. Chưa đủ ngày thì hệ thống không cho hái. Thông tin này do nông hộ tự ghi."], ["Gói tuần là gì?", "Bạn chọn số rau mỗi tuần một lần. Mỗi khi mở đợt mới, chợ giữ sẵn rau cho nhà bạn. Dừng lúc nào cũng được."], ["Vì sao có tuần không có loại tôi thích?", "Rau theo mùa và theo lứa. Loại nào chưa tới ngày hái thì chưa nhận đặt."]];
export default function Page() {
  return (
    <Site><div className="khung py-10 lg:py-14"><h1 className="max-w-2xl tieu-de">Từ luống rau tới bữa cơm</h1>
      <div className="mt-10 grid gap-14 lg:mt-14 lg:gap-20">{PARTS.map(([id, t, ps], i) => <section key={id} className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-16"><Photo id={id} className={`aspect-[3/2] w-full rounded-[2rem] hien ${i % 2 ? "lg:order-2" : ""}`} sizes="(min-width: 1024px) 580px, 100vw" /><div><h2 className="text-[clamp(1.8rem,1.4rem+1.6vw,2.8rem)]">{t}</h2>{ps.map((p) => <p key={p} className="mt-3 max-w-prose text-lg text-mo">{p}</p>)}</div></section>)}</div>
      <section className="mt-16 lg:mt-24"><h2 className="tieu-de mb-7">Tua thử một lứa rau</h2><KeoThu /></section><section className="mx-auto mt-16 max-w-3xl lg:mt-24"><h2 className="mb-4">Câu hỏi thường gặp</h2><div className="divide-y divide-vien border-y border-vien">{QA.map(([q, a]) => <details key={q} className="hoi-dap"><summary className="flex min-h-15 items-center py-3 text-lg font-medium">{q}</summary><p className="pb-5 text-mo">{a}</p></details>)}</div><Link href="/rau" className="nut mt-8">Xem rau tuần này</Link></section></div></Site>
  );
}
