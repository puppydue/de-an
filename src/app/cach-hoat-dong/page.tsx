import { ANH } from "@/config/anh";
import { getSite } from "@/services/site";
import { ChuHien } from "@/ui/hien";
import { Site } from "@/ui/site";
import { TheoBoRau } from "@/ui/theo-bo-rau";
export const metadata = { title: "Cách hoạt động" };
const QA = [["Tôi trả tiền thế nào?", "Sau khi đặt, bạn quét mã để chuyển khoản. Điều phối xác nhận khi thấy tiền. Đơn chưa trả tới giờ khóa sẽ tự hủy."], ["Làm sao biết rau đã hết cách ly thuốc?", "Mỗi lần phun, nông hộ ghi tên thuốc và số ngày cách ly. Chưa đủ ngày thì hệ thống không cho hái. Thông tin này do nông hộ tự ghi."], ["Thực đơn cả tuần lấy món ở đâu?", "Từ kho món đã duyệt của chợ. Máy chỉ chọn món nấu được bằng rau đang bán, và bỏ món có thứ nhà bạn không ăn."], ["Rau giữ mỗi tuần là gì?", "Bạn chọn số rau một lần. Mỗi khi mở đợt mới, chợ giữ sẵn rau cho nhà bạn. Dừng lúc nào cũng được."], ["Vì sao có tuần không có loại tôi thích?", "Rau theo mùa và theo lứa. Loại nào chưa tới ngày hái thì chưa nhận đặt."]];
export default async function Page() {
  const s = await getSite(), rau = s.crops.map((c) => ({ id: c.id, name: c.name, photo: c.photo, price: c.price, mon: s.dishes.filter((d) => d.cropId === c.id).map((d) => ({ id: d.id, name: d.name, coAnh: !!ANH[d.id] || !!d.photo })) }));
  return (
    <Site noi><TheoBoRau rau={rau} htx={s.coops.map((c) => c.name)}>
      <section className="khung grid gap-8 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16 lg:py-32"><ChuHien className="tieu-de">Còn thắc mắc?</ChuHien><div className="divide-y divide-vien border-y border-vien">{QA.map(([q, a]) => <details key={q} className="hoi-dap"><summary className="flex min-h-16 items-center gap-4 py-3 text-lg font-semibold">{q}</summary><p className="max-w-prose pb-6 text-lg text-mo">{a}</p></details>)}</div></section>
    </TheoBoRau></Site>
  );
}
