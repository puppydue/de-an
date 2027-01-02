import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getAi } from "@/ai";
import { getDb } from "@/data";
import { gioNgay, hoaDau } from "@/domain/dates";
import { AUTO_LABEL } from "@/domain/auto";
import { getSmtp } from "@/services/email";
import { FLOWS } from "@/services/marketing";
import { getPayos } from "@/services/payos";
import { requireUser } from "@/services/session";
import { getSecrets, getSettings, type FlowId } from "@/services/settings";
import type { CoopAuto } from "@/data/types";
import { LuoiSo } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Việc tự động" };
const NAME: Record<string, string> = { "sao-luu": "Sao lưu dữ liệu", "don-dep": "Dọn dữ liệu cũ", "du-bao": "Dự báo lại ngày hái", "mo-dot": "Mở đợt mới", "nhac-khach": "Nhắc khách trả tiền, nhận rau", "ke-hoach-gieo": "Tính kế hoạch gieo", "khoa-don": "Khóa đơn, chia đơn", "gui-thong-bao": "Đẩy thông báo", "cham-soc": "Chăm sóc khách", "tong-ket-tuan": "Tóm tắt tuần cho HTX", "gui-email": "Gửi email", "tin-tuc": "Lấy tin và giá trên báo", "lam-thay": "Làm thay HTX", "giao-hang": "Lập chuyến giao", "chuyen-tien": "Chuyển tiền", "khieu-nai": "Xử lý góp ý", "doc-tien": "Đọc tiền vào" };
type Viec = { job?: string; ten: string; lam: string; luc: string; on: boolean | "mot-phan"; note?: string; href?: string };
const TT = { on: ["Đang bật", ""], off: ["Đang tắt", "chip-xam"], part: ["Bật một phần", "chip-nghe"] } as const;
export default async function Page() {
  await requireUser("coordinator");
  const db = getDb(), real = db.mode === "that", payos = !!(await getPayos(db)), sepay = !!(await getSecrets(db)).sepay, [x, s, smtp] = await Promise.all([db.system(async (r) => ({ runs: (await r.list("job_runs", undefined, 60)).reverse(), coops: await r.list("cooperatives", { active: true }) })), db.system(getSettings), getSmtp(db)]);
  const coop = (k: keyof CoopAuto): Viec["on"] => { const n = x.coops.filter((c) => c.auto[k]).length; return n === 0 ? false : n === x.coops.length ? true : "mot-phan"; }, flow = (k: FlowId) => s.marketing.flows[k];
  const NHOM: [string, string, Viec[]][] = [
    ["Vườn và mùa vụ", "Chạy ngầm, không cần bật.", [
      { job: "du-bao", ten: "Dự báo lại ngày hái", lam: "Lấy nhiệt độ thật, tính lại ngày hái từng lứa, tìm rau sắp hái chưa ai đặt.", luc: "Mỗi ngày, từ 5 giờ", on: true },
      { job: "ke-hoach-gieo", ten: "Tính kế hoạch gieo", lam: "Đề xuất gieo gì, luống nào. HTX duyệt thì mới có lứa mới.", luc: "Chủ nhật, từ 6 giờ", on: true },
      { job: "tin-tuc", ten: "Lấy tin và giá trên báo", lam: "Gom tin nông nghiệp. Bài nào ghi giá theo kg thì tách giá, kèm đường dẫn.", luc: "Mỗi ngày, từ 5 giờ", on: s.news.length > 0, href: "/dieu-phoi/quan-ly/cai-dat#tin" }]],
    ["Bán và giao", "Ba việc cuối do từng HTX tự bật trong mục Máy làm thay.", [
      { job: "mo-dot", ten: "Mở đợt đặt mới", lam: "Mở đợt và giữ sẵn rau cho các nhà có gói mỗi tuần.", luc: "Mỗi ngày, từ 7 giờ", on: s.autoRound.on, href: "/dieu-phoi/quan-ly/cai-dat#tu-dong" },
      { job: "doc-tien", ten: "Đọc tiền vào từ SePay", lam: "Hỏi SePay có khoản mới không, đúng đơn thì chuyển sang “Đã trả tiền”.", luc: "Xem mỗi phút", on: sepay, note: sepay ? undefined : "Chưa nối SePay", href: "/dieu-phoi/quan-ly/ket-noi#sepay" },
      { job: "khoa-don", ten: "Khóa đơn, chia đơn", lam: "Đúng giờ khóa thì hủy đơn chưa trả tiền, chia đơn cho HTX theo quy tắc, tạo phiếu hái.", luc: "Xem mỗi phút", on: true },
      { ten: "Bắt đầu giao", lam: "Mọi HTX gom xong thì đơn chuyển sang “Đang giao” và báo khách.", luc: "Xem mỗi phút", on: s.autoDeliver, href: "/dieu-phoi/quan-ly/cai-dat#tu-dong" },
      { job: "khieu-nai", ten: "Xử lý góp ý", lam: "Khoản nhỏ có ảnh thì hoàn ngay. Khoản khác HTX trả lời, quá giờ thì hoàn cho khách.", luc: "Xem mỗi phút", on: true, href: "/dieu-phoi/quan-ly/cai-dat#tien" },
      { job: "chuyen-tien", ten: "Chuyển tiền cho HTX, hoàn khách", lam: "Hết hạn góp ý thì lập lệnh và chuyển, trong mức đã đặt.", luc: "Xem mỗi phút", on: s.pay.auto && (!real || payos) ? true : "mot-phan", note: s.pay.auto && (!real || payos) ? undefined : "Lập lệnh sẵn, chưa nối payOS nên bạn chuyển tay", href: "/dieu-phoi/quan-ly/ket-noi#payos" },
      { ten: "Lập chuyến, chia người giao", lam: "Đơn vào bước giao là có chuyến, chia theo khu. Đã nối Ahamove thì máy gọi tài xế.", luc: "Xem mỗi phút", on: s.ship.autoAssign, href: "/dieu-phoi/quan-ly/cai-dat#giao" },
      ...(Object.keys(AUTO_LABEL) as (keyof CoopAuto)[]).map((k): Viec => ({ ten: AUTO_LABEL[k][0], lam: AUTO_LABEL[k][1], luc: "Xem mỗi phút", on: coop(k), note: `${x.coops.filter((c) => c.auto[k]).length} trên ${x.coops.length} HTX đã bật` }))]],
    ["Nhắn khách", "Lời mời mua chỉ gửi cho nhà đã đồng ý nhận.", [
      { job: "nhac-khach", ten: "Nhắc trả tiền, nhắc nhận rau", lam: "Nhắc trước giờ khóa đơn 24 giờ và trước ngày giao một ngày.", luc: "Mỗi ngày, từ 8 giờ", on: true },
      ...(Object.keys(FLOWS) as FlowId[]).map((k): Viec => ({ ten: FLOWS[k].name, lam: hoaDau(FLOWS[k].when), luc: "Mỗi ngày, từ 9 giờ", on: flow(k) === "auto" ? true : flow(k) === "draft" ? "mot-phan" : false, note: flow(k) === "draft" ? "Máy soạn nháp, bạn bấm gửi" : undefined, href: "/dieu-phoi/tiep-thi" })),
      { job: "gui-email", ten: "Gửi email", lam: "Chép thông báo sang email cho nhà đã xác nhận email.", luc: "Xem mỗi phút", on: !!smtp, note: smtp ? undefined : "Chưa khai máy chủ thư", href: "/dieu-phoi/quan-ly/ket-noi#email" }]],
    ["Giữ hệ thống", "", [
      { job: "tong-ket-tuan", ten: "Tóm tắt tuần", lam: "Gửi mỗi HTX và bạn bản tóm tắt tuần vừa qua.", luc: "Thứ hai, từ 7 giờ", on: true },
      { job: "sao-luu", ten: "Sao lưu dữ liệu", lam: "Chép toàn bộ dữ liệu ra tệp, để lỡ hỏng máy còn lấy lại.", luc: "Mỗi ngày, từ 2 giờ", on: real && !process.env.VERCEL, note: real ? undefined : "Bản xem thử không cần" },
      { job: "don-dep", ten: "Dọn dữ liệu cũ", lam: "Xóa phiên đăng nhập hết hạn, tin nháp cũ, thư để quá 90 ngày.", luc: "Mỗi ngày, từ 3 giờ", on: true }]],
  ];
  const all = NHOM.flatMap(([, , v]) => v), last = (job?: string) => (job ? x.runs.find((r) => r.job === job) : undefined);
  return (
    <div className="grid gap-7"><Title note={real ? "Web tự chạy các việc này, miễn là máy chủ đang bật." : "Đây là bản xem thử: bấm “Tua 1 ngày” ở đầu trang để chạy các việc của ngày đó. Bản thật thì tự chạy theo giờ."}>Việc tự động</Title>
      <LuoiSo className="luoi-trang max-w-3xl" so={[["Đang bật", `${all.filter((v) => v.on === true).length} việc`, "la"], ["Bật một phần", `${all.filter((v) => v.on === "mot-phan").length} việc`], ["Đang tắt", `${all.filter((v) => !v.on).length} việc`], ["Trợ lý AI", getAi() ? "Đang dùng" : "Chưa nối, dùng luật"]]} />
      {NHOM.map(([t, d, list]) => <section key={t}><h2>{t}</h2>{d && <p className="phu mt-1">{d}</p>}<ul className="the-so mt-3 divide-y divide-vien !py-1">{list.map((v) => { const [label, tone] = TT[v.on === true ? "on" : v.on ? "part" : "off"], r = last(v.job); return <li key={v.ten} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_170px] md:items-center"><div><h3 className="text-lg">{v.ten}</h3><p className="phu text-[15px]">{v.lam}</p></div><div className="text-[15px]"><p>{v.luc}</p>{r && <p className={r.ok ? "phu" : "text-ot"}>{r.ok ? "Chạy lần cuối" : r.detail === "đang chạy" ? "Đang chạy từ" : "Lỗi lúc"} {gioNgay(r.created_at)}</p>}{v.note && <p className="phu">{v.note}</p>}</div><div className="flex flex-wrap items-center gap-x-4 md:justify-end"><span className={`chip ${tone}`}>{label}</span>{v.href && <Link href={v.href} aria-label={`Đổi: ${v.ten}`} className="lien-nho !mx-0">Đổi<ArrowRight className="size-4" aria-hidden="true" /></Link>}</div></li>; })}</ul></section>)}
      <section className="rounded-3xl bg-[#fcf0d3] p-5 text-[#674600] sm:p-6"><h2>Việc luôn chờ người quyết</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{["Giá bán rau", "Nhận HTX mới vào chợ", "HTX duyệt kế hoạch gieo", "Góp ý mà HTX và khách chưa thống nhất", "Lệnh chuyển vượt mức đã đặt"].map((t) => <li key={t} className="font-medium">{t}</li>)}</ul></section>
      {real && <section className="the-so" id="sao-luu"><h2>Tải bản sao lưu</h2><p className="phu mt-1 mb-4">Tệp chứa toàn bộ dữ liệu, có cả số điện thoại khách. Cất ở nơi chỉ bạn mở được, đừng đưa lên GitHub.</p><form method="post" action="/api/sao-luu" className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"><Field label="Mật khẩu của bạn"><input className="o" name="password" type="password" autoComplete="current-password" required /></Field><button className="nut">Tải về</button></form></section>}
      <details className="the-so"><summary className="flex min-h-11 items-center text-lg font-semibold">Các lần chạy gần đây</summary>{x.runs.length ? <ul className="mt-2 divide-y divide-vien">{x.runs.slice(0, 40).map((j) => <li key={j.id} className="flex flex-wrap items-start gap-x-3 py-3"><span className="flex-1 basis-60 font-semibold">{NAME[j.job] ?? j.job}{!j.ok && <span className="phu block font-normal break-words">{hoaDau(j.detail)}</span>}</span><span className={`chip ${j.ok ? "" : "chip-ot"}`}>{j.ok ? "Xong" : j.detail === "đang chạy" ? "Đang chạy" : "Lỗi, sẽ thử lại"}</span><span className="phu">{gioNgay(j.created_at)}</span></li>)}</ul> : <Empty>Chưa có việc nào chạy.</Empty>}</details></div>
  );
}
