import { GIA_DINH } from "@/config/gia-dinh";
import { Prose } from "@/ui/prose";
export const metadata = { title: "Quyền riêng tư" };
export default function Page() {
  return <Prose title="Quyền riêng tư" note="Chợ Luống lưu gì về bạn, để làm gì, và bạn được làm gì với dữ liệu đó." parts={[
    ["Chợ lưu gì", <p key="a">Tên, số điện thoại, địa chỉ nhận rau, số người ăn, món thích và thứ cần tránh, các đơn đã đặt, đánh giá, góp ý kèm ảnh nếu bạn gửi, và email nếu bạn khai. Khi bạn mở một tin mời mua, chợ ghi lại là đã mở. Mật khẩu được mã hóa một chiều, không ai đọc được.</p>],
    ["Để làm gì", <p key="b">Để giao đúng rau tới đúng nhà, gợi ý món hợp khẩu vị, và hoàn tiền khi thiếu rau. Nếu bạn đồng ý, chợ xem đơn 8 tuần gần nhất để mời đúng loại rau nhà bạn hay ăn; mỗi tin đều ghi vì sao bạn nhận. Chợ không bán và không cho ai thuê dữ liệu này.</p>],
    ["Ai thấy", <><p key="c">Điều phối viên thấy đơn và địa chỉ của bạn để giao hàng. Hợp tác xã và nông hộ chỉ thấy mã đơn và số kg, không thấy tên hay địa chỉ.</p><p key="d">Khi gợi ý món bằng AI, chợ chỉ gửi khẩu vị và danh sách món. Tên, số điện thoại, địa chỉ không được gửi đi.</p></>],
    ["Bạn được làm gì", <p key="e">Vào mục Tài khoản để tải về toàn bộ dữ liệu của mình, hoặc xóa tài khoản. Khi xóa, tên, số điện thoại, địa chỉ, nhận xét và ảnh bị xóa ngay; số kg và số tiền của đơn cũ được giữ lại cho sổ sách, không còn gắn với bạn. Bản sao lưu cũ tự mất sau {GIA_DINH.backupsKept} ngày.</p>],
    ["Tin nhắn", <p key="f">Bạn luôn nhận tin về đơn của mình. Tin mời mua chỉ gửi khi bạn đồng ý, và tắt được trong mục Nhà mình. Email mời mua cần bạn đồng ý riêng trong mục Tài khoản; mỗi thư có nhãn [QC] và nút ngừng nhận, bấm là ngừng ngay. HTX gửi đăng ký tham gia thì chợ chỉ dùng thông tin đó để gọi lại.</p>]]} />;
}
