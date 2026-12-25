import { ArrowRight, Hand, WandSparkles } from "lucide-react";
import Link from "next/link";
import { DienThoai } from "@/ui/dien-thoai";
import { DuongDi, LichLua } from "@/ui/duong-di";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { VaiTro } from "@/ui/vai-tro";
import { xepLuong } from "@/domain/vuon";
import { getSite } from "@/services/site";
import { VuonDung } from "@/ui/vuon/vuon-dung";
export const metadata = { title: "Cách hoạt động" };
const MAY = ["Tính lại ngày hái mỗi sáng theo nhiệt độ", "Khóa đơn đúng giờ, chia đơn cho HTX", "Nhắc trả tiền, nhắc ngày nhận rau", "Tìm rau sắp hái chưa ai đặt", "Xếp thực đơn từ rau đang có"], NGUOI = ["Hộ báo hái hụt thì quản lý HTX chốt phiếu", "HTX duyệt từng luống trong kế hoạch gieo", "Điều phối đặt giá bán, hoàn tiền", "Khách bấm đặt, khách chọn cách xử lý khi thiếu rau", "Người đọc lại bản nháp AI viết rồi mới gửi"];
const QA = [["Tôi trả tiền thế nào?", "Sau khi đặt, bạn quét mã để chuyển khoản. Điều phối xác nhận khi thấy tiền. Đơn chưa trả tới giờ khóa sẽ tự hủy."], ["Làm sao biết rau đã hết cách ly thuốc?", "Mỗi lần phun, nông hộ ghi tên thuốc và số ngày cách ly. Chưa đủ ngày thì hệ thống không cho hái. Thông tin này do nông hộ tự ghi."], ["Thực đơn cả tuần lấy món ở đâu?", "Từ kho món đã duyệt của chợ. Máy chỉ chọn món nấu được bằng rau đang bán, và bỏ món có thứ nhà bạn không ăn."], ["Rau giữ mỗi tuần là gì?", "Bạn chọn số rau một lần. Mỗi khi mở đợt mới, chợ giữ sẵn rau cho nhà bạn. Dừng lúc nào cũng được."], ["Vì sao có tuần không có loại tôi thích?", "Rau theo mùa và theo lứa. Loại nào chưa tới ngày hái thì chưa nhận đặt."]];
export default async function Page() {
  const s = await getSite();
  return (
    <Site noi>
      <VuonDung luong={xepLuong(s.crops.map((c) => ({ id: c.id, leftKg: c.now?.leftKg ?? 0 }))).luong} canh={2}>
        <div className="khung grid gap-10 pt-28 lg:min-h-[640px] lg:grid-cols-[minmax(0,1fr)_560px] lg:items-center lg:pt-16"><div className="lg:py-16"><h1 className="dien-vao max-w-[12ch] text-[clamp(2.8rem,1.2rem+5vw,5.6rem)] leading-[1.08] tracking-[-.035em]">Từ luống rau tới bữa cơm</h1><p className="dien-vao mt-4 max-w-prose text-xl text-white/90" style={{ animationDelay: "120ms" }}>Nông hộ ghi sổ, gia đình đặt trước, hợp tác xã hái đúng số đã đặt. Mọi màn hình dưới đây chụp từ chính hệ thống đang chạy.</p><div className="dien-vao mt-7 flex flex-wrap gap-3" style={{ animationDelay: "220ms" }}><a href="#duong-di" className="nut nut-ma">Xem từng bước</a><Link href="/dang-nhap" className="nut nut-mo">Dùng thử</Link></div></div>
          <div className="relative mx-auto h-[380px] w-full max-w-[560px] overflow-clip sm:h-[460px] lg:h-[600px]"><DienThoai id="nong-ho" decorative className="dien-vao !absolute top-28 left-0 w-[210px] max-sm:hidden sm:w-[230px]" /><DienThoai id="phieu" decorative className="dien-vao !absolute top-28 right-0 w-[230px] max-sm:hidden" /><DienThoai id="cho" priority className="dien-vao !absolute top-8 left-1/2 -ml-[125px] w-[250px]" /></div></div></VuonDung>

      <section id="duong-di" className="khung scroll-mt-20 py-16 lg:py-24"><h2 className="tieu-de mb-8 max-w-3xl lg:mb-12">Đường đi của một bó rau</h2><DuongDi /></section>
      <section className="bg-rung py-16 text-white lg:py-24"><div className="khung"><h2 className="tieu-de mb-7 max-w-3xl">Mỗi người một màn hình riêng</h2><VaiTro /></div></section>
      <section className="khung py-16 lg:py-24"><h2 className="tieu-de max-w-3xl">Chưa hết thuốc thì không ai hái được</h2><p className="mt-3 mb-8 max-w-prose text-lg text-mo">So hai trường hợp để thấy một lần phun thuốc đẩy ngày hái lùi ra sao.</p><LichLua /></section>

      <section className="gan-la"><div className="khung py-16 lg:py-24"><h2 className="tieu-de mb-8 max-w-3xl">Máy làm, người quyết</h2><div className="grid gap-5 lg:grid-cols-2">{([["Máy tự làm", WandSparkles, MAY, "chup-vuon"], ["Luôn chờ người bấm", Hand, NGUOI, "nongdan"]] as const).map(([t, Icon, list, photo]) => <div key={t} className="hien overflow-clip rounded-[2rem] bg-white ring-1 ring-vien"><Photo id={photo} decorative className="h-44 w-full sm:h-56" sizes="(min-width: 1024px) 620px, 100vw" /><div className="p-6 sm:p-8"><h3 className="flex items-center gap-3 text-2xl"><Icon className="size-7 text-la" aria-hidden="true" />{t}</h3><ul className="mt-3 divide-y divide-vien">{list.map((x) => <li key={x} className="py-3">{x}</li>)}</ul></div></div>)}</div></div></section>

      <section className="mx-auto max-w-3xl px-5 pt-16 lg:pt-24"><h2 className="mb-4">Câu hỏi thường gặp</h2><div className="divide-y divide-vien border-y border-vien">{QA.map(([q, a]) => <details key={q} className="hoi-dap"><summary className="flex min-h-15 items-center py-3 text-lg font-medium">{q}</summary><p className="pb-5 text-mo">{a}</p></details>)}</div><Link href="/rau" className="nut mt-8">Xem rau tuần này<ArrowRight className="size-5" aria-hidden="true" /></Link></section>
    </Site>
  );
}
