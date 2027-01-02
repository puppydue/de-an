import type { Money } from "@/services/transfers";
import { ngay, tien, vnDate } from "@/domain/dates";
/** Một khoản tiền rau đang ở bước nào, nói bằng lời. */
export function buocTien(m: Money): [string, string, string] {
  const on = m.due ? ngay(vnDate(m.due)) : "";
  switch (m.state) {
    case "paid": return [`Đã về ${ngay(vnDate(m.paid!.created_at))}`, "", m.paid!.note ?? ""];
    case "sending": return ["Đang chuyển", "chip-nghe", "Ngân hàng đang xử lý"];
    case "claim": return ["Chờ xử lý góp ý", "chip-ot", "Khách đang báo rau có vấn đề"];
    case "hold": return [`Về ngày ${on}`, "chip-xam", "Giữ tới hết hạn khách góp ý"];
    default: return [m.transfer?.status === "failed" ? "Chuyển chưa được" : "Tới lượt chuyển", m.transfer?.status === "failed" ? "chip-ot" : "chip-nghe", m.transfer?.error ?? "Máy chuyển trong ít phút"];
  }
}
export const truTien = (m: Money) => [m.fee ? `phí sàn ${tien(m.fee)}` : "", m.deducted ? `hoàn khách ${tien(m.deducted)}` : ""].filter(Boolean).join(", ");
