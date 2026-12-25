import { getDb } from "@/data";
import { gioNgay } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Việc tự động, sao lưu" };
const NAME: Record<string, string> = { "sao-luu": "Sao lưu dữ liệu", "don-dep": "Dọn phiên, tin nháp và thư cũ", "du-bao": "Lấy nhiệt độ, dự báo lại ngày hái", "mo-dot": "Mở đợt mới", "nhac-khach": "Nhắc khách", "ke-hoach-gieo": "Tính kế hoạch gieo", "khoa-don": "Khóa đơn đúng giờ", "gui-thong-bao": "Đẩy thông báo", "cham-soc": "Chào nhà mới, hỏi thăm khách", "tong-ket-tuan": "Tóm tắt tuần cho HTX", "gui-email": "Gửi email" };
export default async function Page() {
  await requireUser("coordinator");
  const db = getDb(), real = db.mode === "that", runs = (await db.system((r) => r.list("job_runs", undefined, 40))).reverse();
  return (
    <div className="grid gap-6"><Title note={real ? "Web tự chạy các việc này mỗi ngày, miễn là máy chủ đang bật." : "Bản xem thử không có việc tự động. Bấm “Tua 1 ngày” để chạy các việc của ngày đó."}>Việc tự động, sao lưu</Title>
      {real && <section className="the"><h2>Tải bản sao lưu</h2><p className="phu mt-1 mb-4">Tệp chứa toàn bộ dữ liệu, có cả số điện thoại khách. Cất ở nơi chỉ bạn mở được, đừng đưa lên GitHub.</p><form method="post" action="/api/sao-luu" className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"><Field label="Mật khẩu của bạn"><input className="o" name="password" type="password" autoComplete="current-password" required /></Field><button className="nut">Tải về</button></form></section>}
      <section><h2 className="mb-3">Đã chạy gần đây</h2>{runs.length ? <ul className="the divide-y divide-vien py-1">{runs.map((j) => <li key={j.id} className="flex flex-wrap items-start gap-x-3 py-3"><span className="flex-1 basis-60 font-semibold">{NAME[j.job] ?? j.job}{!j.ok && <span className="phu block font-normal break-words">{j.detail}</span>}</span><span className={`chip ${j.ok ? "" : "chip-ot"}`}>{j.ok ? "Xong" : j.detail === "đang chạy" ? "Đang chạy" : "Lỗi, sẽ thử lại"}</span><span className="phu">{gioNgay(j.created_at)}</span></li>)}</ul> : <Empty>Chưa có việc nào chạy.</Empty>}</section></div>
  );
}
