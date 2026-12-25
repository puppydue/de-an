import { ShieldCheck } from "lucide-react";
import { saveAuto } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { AUTO_LABEL } from "@/domain/auto";
import { coopHome } from "@/services/dashboard";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Title } from "@/ui/shell";
import { MayDaLam } from "@/ui/tong-quan";
export const metadata = { title: "Máy làm thay" };
export default async function Page() {
  const u = await requireUser("manager"), h = await coopHome(getDb(), u);
  return (
    <><Title note="Bật việc nào thì máy tự làm việc đó và ghi lại. Tắt thì bạn bấm tay như cũ.">Máy làm thay</Title>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start"><div className="grid gap-5">
        <ActionForm action={saveAuto} className="the-so grid gap-3">{(Object.keys(AUTO_LABEL) as (keyof typeof AUTO_LABEL)[]).map((k) => <label key={k} className="cong-tac"><span className="flex-1"><b className="block text-lg font-semibold">{AUTO_LABEL[k][0]}</b><span className="phu">{AUTO_LABEL[k][1]}</span></span><input type="checkbox" role="switch" name={k} defaultChecked={h.coop.auto[k]} /></label>)}<Submit className="nut mt-1 w-full sm:w-auto">Lưu</Submit></ActionForm>
        <section className="the-so"><h2>Máy luôn làm, không cần bật</h2><ul className="mt-3 grid gap-2.5">{["Mỗi sáng tính lại ngày hái theo nhiệt độ thật và dự báo", "Khóa đợt đúng giờ, chia đơn cho từng hộ theo số kg có thật", "Nhắc hộ hái đúng ngày, nhắc khi rau còn cách ly thuốc", "Cuối tuần tính sẵn kế hoạch gieo để bạn duyệt một lượt", "Tìm rau sắp hái chưa ai đặt, soạn sẵn tin mời khách sỉ"].map((t) => <li key={t} className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-la" aria-hidden="true" />{t}</li>)}</ul></section>
        <section className="rounded-3xl bg-[#fcf0d3] p-5 text-[#674600] sm:p-6"><h2>Máy không bao giờ tự làm</h2><p className="mt-2">Mở hái khi rau còn cách ly thuốc, chốt phiếu khi có hộ báo hụt, duyệt kế hoạch gieo. Ba việc này luôn chờ bạn.</p></section></div>
        <MayDaLam rows={h.auto} more={{ href: "/htx/thay-doi", label: "Xem mọi thay đổi" }} /></div></>
  );
}
