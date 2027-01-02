import { GIA_DINH } from "@/config/gia-dinh";
import { getDb } from "@/data";
import { tien } from "@/domain/dates";
import { getSettings } from "@/services/settings";
import { Prose } from "@/ui/prose";
export const metadata = { title: "Điều khoản mua bán" };
export default async function Page() {
  const s = await getDb().system(getSettings);
  return <Prose title="Điều khoản mua bán" note="Đọc trong hai phút, trước khi đặt rau" parts={[
    ["Đặt trước và trả tiền", <><p key="a">Bạn đặt rau chưa hái. Số kg được giữ ngay khi đặt, và giữ chắc khi chợ nhận được tiền. Đơn chưa trả tiền tới giờ khóa sẽ tự hủy.</p><p key="b">Mỗi nhà giữ tối đa {s.maxUnpaidKg} kg khi chưa trả tiền.</p></>],
    ["Hủy đơn", <p key="c">Hủy miễn phí trước giờ khóa đợt. Đã trả tiền thì được hoàn đủ. Sau giờ khóa không hủy được vì hợp tác xã đã nhận phiếu hái.</p>],
    ["Khi thiếu rau", <p key="d">Trời, sâu bệnh có thể làm rau chậm hoặc hụt. Chợ hỏi bạn: đổi rau khác, dời đợt sau, hoặc hoàn tiền. Bạn chưa trả lời mà tới lúc giao thì phần thiếu được hoàn tiền.</p>],
    ["Giao nhận", <p key="e">Chỉ giao trong Đà Nẵng{s.deliveryHours ? `, khung giờ ${s.deliveryHours}` : ""}. Nhận rau xong, bạn quét mã trên giỏ để xác nhận.</p>],
    ["Rau có vấn đề", <p key="f">Báo trong {GIA_DINH.complaintDays} ngày sau khi nhận, ngay tại trang đơn. Có ảnh và phần hỏng tới {tien(s.claim.autoMax)} thì được hoàn ngay. Khoản lớn hơn, hợp tác xã trả lời trong {s.claim.replyHours} giờ, quá giờ thì bạn được hoàn. Chưa đồng ý với câu trả lời, bạn nhờ chợ xem lại được một lần.</p>],
    ["Tiền của bạn đi đâu", <p key="t">Chợ giữ tiền tới {s.pay.holdDays} ngày sau khi bạn nhận rau, rồi mới chuyển cho hợp tác xã. Tiền hoàn về tài khoản bạn khai, hoặc trừ vào đơn sau nếu bạn chọn.</p>],
    ["Giao không gặp", <p key="k">Người giao hẹn lại. Hai lần không gặp thì giỏ về chợ, bạn được hoàn tiền rau, không hoàn phí giao.</p>],
    ["An toàn rau", <p key="g">Rau chưa hết thời gian cách ly thuốc thì hệ thống không cho hái. Nhật ký phun thuốc do nông hộ tự ghi và hiện trên mã QR của giỏ.</p>],
    ...(s.hotline ? [["Liên hệ", <p key="h">Điện thoại: {s.hotline}</p>] as [string, React.ReactNode]] : [])]} />;
}
