import { GIA_DINH } from "@/config/gia-dinh";
import { getDb } from "@/data";
import { getSettings } from "@/services/settings";
import { Prose } from "@/ui/prose";
export const metadata = { title: "Điều khoản mua bán" };
export default async function Page() {
  const s = await getDb().system(getSettings);
  return <Prose title="Điều khoản mua bán" note="Đọc trong hai phút, trước khi đặt rau." parts={[
    ["Đặt trước và trả tiền", <><p key="a">Bạn đặt rau chưa hái. Số kg được giữ ngay khi đặt, và giữ chắc khi chợ nhận được tiền. Đơn chưa trả tiền tới giờ khóa sẽ tự hủy.</p><p key="b">Mỗi nhà giữ tối đa {s.maxUnpaidKg} kg khi chưa trả tiền.</p></>],
    ["Hủy đơn", <p key="c">Hủy miễn phí trước giờ khóa đợt. Đã trả tiền thì được hoàn đủ. Sau giờ khóa không hủy được vì hợp tác xã đã nhận phiếu hái.</p>],
    ["Khi thiếu rau", <p key="d">Trời, sâu bệnh có thể làm rau chậm hoặc hụt. Chợ hỏi bạn: đổi rau khác, dời đợt sau, hoặc hoàn tiền. Bạn chưa trả lời mà tới lúc giao thì phần thiếu được hoàn tiền.</p>],
    ["Giao nhận", <p key="e">Chỉ giao trong Đà Nẵng{s.deliveryHours ? `, khung giờ ${s.deliveryHours}` : ""}. Nhận rau xong, bạn quét mã trên giỏ để xác nhận.</p>],
    ["Rau có vấn đề", <p key="f">Báo trong {GIA_DINH.complaintDays} ngày sau khi nhận, ngay tại trang đơn, kèm ảnh nếu có. Chợ xem và hoàn tiền phần hỏng.</p>],
    ["An toàn rau", <p key="g">Rau chưa hết thời gian cách ly thuốc thì hệ thống không cho hái. Nhật ký phun thuốc do nông hộ tự ghi và hiện trên mã QR của giỏ.</p>],
    ...(s.hotline ? [["Liên hệ", <p key="h">Điện thoại: {s.hotline}</p>] as [string, React.ReactNode]] : [])]} />;
}
