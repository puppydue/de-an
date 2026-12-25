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
import { LuoiSo } from "@/ui/o-so";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Cứu rau" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), today = vnDate(await db.now()), x = await db.read(u, async (r) => ({ rows: (await rescueList(r, today)).filter((l) => l.stage !== "none"), notices: await r.list("notices", { kind: "rescue" }), names: await nameMaps(r) }));
  const refs = [...new Set(x.notices.map((n) => n.ref))];
  return (
    <div className="khoi-trang"><Title note={<>Rau trong 7 ngày tới chưa có người đặt. Tin chỉ gửi cho nhà đã đồng ý nhận. Muốn tự chọn nhà và sửa lời, vào <Link className="lien" href="/dieu-phoi/tiep-thi">Mời mua</Link>.</>}>Cứu rau</Title>
      {x.rows.length ? <ul className="grid gap-3 md:grid-cols-2">{x.rows.map((l) => <li key={l.batch.id} className="the-so"><div className="flex items-center gap-3"><CropPhoto id={l.batch.crop_id} className="size-16 shrink-0" /><div><h3>{x.names.crop(l.batch.crop_id)}</h3><p className="phu">{x.names.cooperative(l.batch.cooperative_id)}</p></div></div><p className={`chip mt-3 ${l.stage === "call" || l.stage === "decide" ? "chip-ot" : "chip-nghe"}`}>{RESCUE_LABEL[l.stage]}</p><LuoiSo className="mt-3" so={[["Chưa ai đặt", soKg(l.kg), "ot"], ["Ngày hái", ngay(l.harvestOn)]]} /></li>)}</ul> : <Empty>Không có rau dư nào.</Empty>}
      <section><h2 className="mb-3">Tin cứu rau</h2><ActionForm action={draftRescue} className="mb-4"><Submit className="nut nut-sang w-full sm:w-auto">Soạn tin ngay</Submit></ActionForm>
      {refs.length ? <ul className="grid gap-3">{refs.map((ref) => { const xs = x.notices.filter((n) => n.ref === ref), draft = xs.filter((n) => n.status === "draft").length; return <li key={ref} className="the"><h3>{xs[0].title}</h3><p>{xs[0].body}</p><LuoiSo className="my-4 max-w-md" so={[["Tin nháp", draft], ["Đã gửi trong web", xs.length - draft]]} />{draft > 0 && <ActionForm action={sendRescue} hidden={{ ref }}><Submit className="nut">Gửi cho {draft} nhà</Submit></ActionForm>}</li>; })}</ul> : <Empty>Chưa soạn tin nào.</Empty>}</section></div>
  );
}
