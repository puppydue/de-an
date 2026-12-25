import { answerQuestion } from "@/app/hanh-dong";
import type { Question } from "@/data/types";
import { ngay, vnDate } from "@/domain/dates";
import { ActionForm, Submit } from "./form";
import { CropPhoto } from "./photo";
import { Empty, Title } from "./shell";
/** Khách hỏi, HTX hoặc điều phối trả lời. Không hiện tên khách. */
export function TraLoi({ list, crops, canHide }: { list: Question[]; crops: { id: string; name: string; photo_id: string | null }[]; canHide?: boolean }) {
  const crop = (id: string) => crops.find((c) => c.id === id), wait = list.filter((q) => q.status === "open"), done = list.filter((q) => q.status === "answered").sort((a, b) => (b.answered_at ?? "").localeCompare(a.answered_at ?? ""));
  const head = (q: Question) => <div className="flex items-start gap-3"><CropPhoto id={q.crop_id} photo={crop(q.crop_id)?.photo_id} className="size-14" /><div className="flex-1"><p className="phu text-sm">Hỏi về {crop(q.crop_id)?.name.toLowerCase()}, {ngay(vnDate(q.created_at))}</p><p className="text-lg font-semibold">{q.body}</p></div></div>;
  return <><Title note="Trả lời xong, khách được báo ngay và câu trả lời hiện trên trang của loại rau đó.">Khách hỏi</Title>{!wait.length && <Empty>Không còn câu nào chờ trả lời.</Empty>}
    <div className="grid gap-4">{wait.map((q) => <article key={q.id} className="the-so">{head(q)}<ActionForm action={answerQuestion} hidden={{ id: q.id }} className="mt-4 grid gap-3"><label><span className="nhan">Câu trả lời</span><textarea className="o" name="answer" rows={3} required minLength={2} maxLength={500} /></label><Submit className="nut w-full sm:w-auto sm:justify-self-start">Gửi trả lời</Submit></ActionForm>{canHide && <ActionForm action={answerQuestion} hidden={{ id: q.id, hide: 1 }} confirm="Ẩn câu hỏi này? Khách sẽ không thấy câu trả lời."><Submit className="lien-nho">Ẩn vì không phù hợp</Submit></ActionForm>}</article>)}</div>
    {done.length > 0 && <section className="mt-9"><h2 className="mb-3">Đã trả lời</h2><ul className="grid gap-3">{done.map((q) => <li key={q.id} className="the-so">{head(q)}<p className="mt-3 rounded-2xl bg-nen p-4"><b className="block text-la">{q.answered_by}</b>{q.answer}</p></li>)}</ul></section>}</>;
}
