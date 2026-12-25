import Link from "next/link";
import { draftRescue, sendRescue } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, vnDate } from "@/domain/dates";
import { RESCUE_LABEL } from "@/domain/rescue";
import { nameMaps } from "@/services/core";
import { rescueList } from "@/services/rescue";
import { requireUser } from "@/services/session";
import { CropPhoto } from "@/ui/photo";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Cứu rau" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), today = vnDate(await db.now()), x = await db.read(u, async (r) => ({ rows: (await rescueList(r, today)).filter((l) => l.stage !== "none"), notices: await r.list("notices", { kind: "rescue" }), names: await nameMaps(r) }));
  const refs = [...new Set(x.notices.map((n) => n.ref))];
  return (
    <><Title note={<>Rau trong 7 ngày tới chưa có người đặt. Tin chỉ gửi cho nhà đã đồng ý nhận. Muốn tự chọn nhà và sửa lời, vào <Link className="font-semibold underline" href="/dieu-phoi/tiep-thi">Mời mua</Link>.</>}>Cứu rau</Title>
      {x.rows.length ? <ul className="grid gap-3 md:grid-cols-2">{x.rows.map((l) => <li key={l.batch.id} className="the flex items-center gap-3"><CropPhoto id={l.batch.crop_id} className="size-16 shrink-0" /><div><h3>{soKg(l.kg)} {x.names.crop(l.batch.crop_id).toLowerCase()}</h3><p className="phu">{x.names.cooperative(l.batch.cooperative_id)}, hái {ngay(l.harvestOn)}</p><p className="font-semibold">{RESCUE_LABEL[l.stage]}</p></div></li>)}</ul> : <Empty>Không có rau dư nào.</Empty>}
      <h2 className="mt-8 mb-2">Tin cứu rau</h2><ActionForm action={draftRescue} className="mb-4"><Submit className="nut nut-sang w-full sm:w-auto">Soạn tin ngay</Submit></ActionForm>
      {refs.length ? <ul className="grid gap-3">{refs.map((ref) => { const xs = x.notices.filter((n) => n.ref === ref), draft = xs.filter((n) => n.status === "draft").length; return <li key={ref} className="the"><h3>{xs[0].title}</h3><p>{xs[0].body}</p><p className="phu my-2">{draft} tin nháp, {xs.length - draft} tin đã gửi trong ứng dụng</p>{draft > 0 && <ActionForm action={sendRescue} hidden={{ ref }}><Submit className="nut">Gửi cho {draft} nhà</Submit></ActionForm>}</li>; })}</ul> : <Empty>Chưa soạn tin nào.</Empty>}</>
  );
}
