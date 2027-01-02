import { forgetSamples, testAi } from "@/app/hanh-dong";
import { nguonDanhMuc } from "@/domain/danh-muc";
import { chamTu, moHinh } from "@/ai/may-hoc";
import { diemAnh } from "@/ai/may-doc";
import { getDb } from "@/data";
import { gioNgay, ngay } from "@/domain/dates";
import { aiReport } from "@/services/ai-log";
import { requireUser } from "@/services/session";
import { voiceSamples } from "@/services/teach";
import { ActionForm, Submit } from "@/ui/form";
import { LuoiSo } from "@/ui/o-so";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Trợ lý AI" };
const JOBS = [["Gợi ý món", "Chọn món trong kho đã duyệt, viết câu giới thiệu", "Luật chấm điểm món theo khẩu vị và rau còn dư"], ["Ghi bằng giọng nói", "Điền nháp loại rau, luống, số kg, thuốc, ngày", "Mô hình tự huấn luyện đoán loại việc, tên thuốc và tách câu nhiều việc; luật lấy rau, luống, số kg"], ["Đọc ảnh giấy tờ, nhãn thuốc", "Nhìn ảnh rồi điền nháp", "Máy tự đọc chữ, mô hình tự huấn luyện nhận từng dòng là gì"], ["Viết lời mời", "Viết nháp tin mời mua từ số liệu của đợt", "Câu mẫu có sẵn"]];
export default async function Page() {
  const u = await requireUser("coordinator"), a = await aiReport(getDb()), cau = await voiceSamples(getDb(), u), sua = cau.filter((x) => x.guess !== x.kind).length, m = moHinh, pt = (n: number, so: number) => `${(Math.round((n / so) * 1000) / 10).toLocaleString("vi-VN")}%`;
  const diem = [["Thử chéo, cách nói chưa từng học", m.cheo], ["Câu mới, soạn sau khi dạy xong", m.cacBo.at(-1)!], ["Bộ câu chấm đầu tiên", m.cham], ["Bộ đầu tiên, gõ không dấu", m.khongDau], ...(m.chamThat ? [["Câu nông dân nói thật", m.chamThat] as const] : [])] as [string, { so: number; luat: number; may: number; ghep: number }][];
  return (
    <div className="grid gap-6"><Title note="AI chỉ viết nháp. Người bấm mới lưu, mới gửi. AI hỏng hay hết lượt thì web tự chuyển sang luật.">Trợ lý AI</Title>
      <section className="the"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1 basis-56">{a.key ? a.model : "AI bên ngoài: chưa nối"}</h2><span className={`chip ${!a.key ? "chip-xam" : a.resting ? "chip-ot" : ""}`}>{!a.key ? "Đang dùng luật và mô hình tự huấn luyện" : a.resting ? "Tạm nghỉ 5 phút vì lỗi liên tiếp" : "Đang bật"}</span></div>
        <p className="mt-2">{a.total ? `7 ngày qua gọi ${a.total} lần, ${a.ok} lần được. Thường mất ${((a.typicalMs ?? 0) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây.` : a.key ? "Chưa gọi lần nào trong 7 ngày qua." : "Không bắt buộc. Muốn bật, điền khóa trong mục Kết nối."}{!a.key && <a className="lien ml-1" href="/dieu-phoi/quan-ly/ket-noi#ai">Mở mục Kết nối</a>}</p>
        {a.key && <ActionForm action={testAi} className="mt-4"><Submit className="nut nut-vien w-full sm:w-auto">Thử gọi AI ngay</Submit></ActionForm>}</section>
      <section className="the"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1">Mô hình nghe câu nói</h2><span className="chip">Đang bật, miễn phí</span></div><p className="mt-2">Đoán loại việc, nhận tên thuốc, tách một câu thành nhiều việc. Chạy ngay trong web. Phần đổi tiếng nói thành chữ là của trình duyệt, chợ không dạy được phần đó.</p>
        <LuoiSo className="mt-4" so={[["Dạy ngày", ngay(m.ngay)], ["Câu soạn (giả định)", m.cauSoan.toLocaleString("vi-VN")], ["Câu thật đã học", String(m.cauThat)], ["Câu thật vừa gom", `${cau.length}, ${sua} câu máy đoán sai`]]} />
        <h3 className="mt-6 mb-2">Đoán đúng bao nhiêu câu?</h3><div className="overflow-x-auto"><table className="bang"><thead><tr><th>Bộ câu</th><th>Số câu</th><th>Chỉ dùng luật</th><th>Luật ghép mô hình</th></tr></thead><tbody>{diem.map(([t, x]) => <tr key={t}><td className="font-semibold">{t}</td><td className="tabular-nums">{x.so.toLocaleString("vi-VN")}</td><td className="tabular-nums">{pt(x.luat, x.so)}</td><td className="font-semibold tabular-nums">{pt(x.ghep, x.so)}</td></tr>)}</tbody></table></div>
        <p className="mt-3">Nhận đúng tên thuốc: <b>{pt(chamTu.may, chamTu.so)}</b> trong {chamTu.so} câu có tên và cách nói chưa từng học. Chỉ dùng luật thì được {pt(chamTu.luat, chamTu.so)}. Tên có trong danh mục của Bộ ({nguonDanhMuc.so.toLocaleString("vi-VN")} tên) thì máy tra thẳng, kể cả khi nói thành "ra đi ần".</p>
        <p className="phu mt-3">Câu dạy và câu chấm riêng do cùng một người soạn, nên bộ câu chấm cho điểm cao hơn thực tế. Muốn biết đúng thì cần câu nông dân nói thật.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3"><a className="nut nut-vien" href="/api/xuat/cau-that" download>Tải câu đã gom (CSV)</a>{cau.length > 0 && <ActionForm action={forgetSamples} confirm="Xóa hết câu đã gom? Hãy tải về trước."><Submit className="nut nut-vien">Xóa câu đã gom</Submit></ActionForm>}</div></section>
      <section className="the"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1">Mô hình đọc ảnh</h2><span className="chip">Đang bật, miễn phí</span></div><p className="mt-2">Đọc giấy đăng ký HTX, giấy chứng nhận, nhãn thuốc và gói hạt, rồi điền nháp. Ảnh không gửi đi đâu.</p>
        <LuoiSo className="mt-4" so={[["Dạy ngày", ngay(diemAnh.ngay)], ["Ảnh mẫu đã học (tự vẽ, giả định)", String(diemAnh.to)], ["Dòng chữ đã học", diemAnh.dongHoc.toLocaleString("vi-VN")], ["Ảnh chấm riêng", String(diemAnh.cham.to)]]} />
        <h3 className="mt-6 mb-2">Điền đúng từng ô bao nhiêu?</h3><div className="overflow-x-auto"><table className="bang"><thead><tr><th>Ô</th><th>Số ảnh</th><th>Cách cũ</th><th>Bây giờ</th></tr></thead><tbody>{diemAnh.cham.o.map((x) => <tr key={x.ten}><td className="font-semibold">{x.ten}</td><td className="tabular-nums">{x.so}</td><td className="tabular-nums">{pt(x.cu, x.so)}</td><td className="font-semibold tabular-nums">{pt(x.moi, x.so)}</td></tr>)}</tbody></table></div>
        <p className="phu mt-3">Ảnh dạy và ảnh chấm đều do máy vẽ theo mẫu giấy thật rồi làm nghiêng, mờ, bóng đổ. Ảnh ngoài đời khó hơn, nhất là chai lọ cong và chữ viết tay, nên luôn xem lại trước khi lưu.</p></section>
      <section><h2 className="mb-3">AI làm gì, không có AI thì sao</h2><div className="the overflow-x-auto"><table className="bang"><thead><tr><th>Việc</th><th>Có AI</th><th>Không có AI</th></tr></thead><tbody>{JOBS.map(([t, y, n]) => <tr key={t}><td className="font-semibold">{t}</td><td>{y}</td><td>{n}</td></tr>)}</tbody></table></div><p className="phu mt-3">AI không chốt đơn, không chia đơn cho HTX, không quyết định gieo gì, không chọn nhà để mời.</p></section>
      <section><h2 className="mb-3">Các lần gọi gần nhất</h2>{a.last.length ? <ul className="the divide-y divide-vien py-1">{a.last.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-x-3 py-3"><span className="flex-1 basis-52 font-semibold">{c.what}{c.error && <span className="phu block font-normal">{c.error}</span>}</span><span className={`chip ${c.ok ? "" : "chip-ot"}`}>{c.ok ? "Được" : "Hỏng, đã dùng luật"}</span><span className="phu">{(c.ms / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây, {gioNgay(c.created_at)}</span></li>)}</ul> : <Empty>Chưa có lần gọi nào.</Empty>}</section></div>
  );
}
