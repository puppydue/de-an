import { testAi } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay } from "@/domain/dates";
import { aiReport } from "@/services/ai-log";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Trợ lý AI" };
const JOBS = [["Gợi ý món", "Chọn món trong kho đã duyệt, viết câu giới thiệu", "Luật chấm điểm món theo khẩu vị và rau còn dư"], ["Ghi bằng giọng nói", "Điền nháp loại rau, luống, số kg, thuốc, ngày", "Bộ luật đọc câu tiếng Việt, hiểu cả tên gọi khác của rau"], ["Viết lời mời", "Viết nháp tin mời mua từ số liệu của đợt", "Câu mẫu có sẵn"]];
export default async function Page() {
  await requireUser("coordinator");
  const a = await aiReport(getDb());
  return (
    <div className="grid gap-6"><Title note="AI chỉ viết nháp. Người bấm mới lưu, mới gửi. AI hỏng hay hết lượt thì web tự chuyển sang luật.">Trợ lý AI</Title>
      <section className="the"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1">{a.key ? a.model : "Chưa bật AI"}</h2><span className={`chip ${!a.key ? "chip-xam" : a.resting ? "chip-ot" : ""}`}>{!a.key ? "Đang chạy theo luật" : a.resting ? "Tạm nghỉ 5 phút vì lỗi liên tiếp" : "Đang bật"}</span></div>
        <p className="mt-2">{a.total ? `7 ngày qua gọi ${a.total} lần, ${a.ok} lần được. Thường mất ${((a.typicalMs ?? 0) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây.` : a.key ? "Chưa gọi lần nào trong 7 ngày qua." : "Muốn bật, điền ANTHROPIC_API_KEY vào tệp .env.local rồi chạy lại web."}</p>
        {a.key && <ActionForm action={testAi} className="mt-4"><Submit className="nut nut-vien w-full sm:w-auto">Thử gọi AI ngay</Submit></ActionForm>}</section>
      <section><h2 className="mb-3">AI làm gì, không có AI thì sao</h2><div className="the overflow-x-auto"><table className="bang"><thead><tr><th>Việc</th><th>Có AI</th><th>Không có AI</th></tr></thead><tbody>{JOBS.map(([t, y, n]) => <tr key={t}><td className="font-semibold">{t}</td><td>{y}</td><td>{n}</td></tr>)}</tbody></table></div><p className="phu mt-3">AI không chốt đơn, không chia đơn cho HTX, không quyết định gieo gì, không chọn nhà để mời.</p></section>
      <section><h2 className="mb-3">Các lần gọi gần nhất</h2>{a.last.length ? <ul className="the divide-y divide-vien py-1">{a.last.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-x-3 py-3"><span className="flex-1 basis-52 font-semibold">{c.what}{c.error && <span className="phu block font-normal">{c.error}</span>}</span><span className={`chip ${c.ok ? "" : "chip-ot"}`}>{c.ok ? "Được" : "Hỏng, đã dùng luật"}</span><span className="phu">{(c.ms / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây, {gioNgay(c.created_at)}</span></li>)}</ul> : <Empty>Chưa có lần gọi nào.</Empty>}</section></div>
  );
}
