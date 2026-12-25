"use client";
import { Star } from "lucide-react";
import { useState } from "react";
import { addReview } from "@/app/hanh-dong";
import { ThaAnh } from "./doc-anh";
import { ActionForm, Submit } from "./form";
const CHU = ["", "Rất tệ", "Chưa ổn", "Tạm được", "Ngon", "Rất ngon"], NHANH = ["Rau tươi", "Đúng số kg", "Giao đúng hẹn", "Gói sạch sẽ", "Hơi dập"];
export function DanhGia({ id }: { id: string }) {
  const [n, setN] = useState(0), [text, setText] = useState("");
  return <ActionForm action={addReview} hidden={{ id }} className="mt-3 grid gap-4"><fieldset className="flex items-center gap-3"><legend className="sr-only">Chấm điểm, 5 là rất ngon</legend><span className="flex">{[1, 2, 3, 4, 5].map((k) => <label key={k} className="nhun grid size-12 cursor-pointer place-items-center rounded-full has-focus-visible:outline-3 has-focus-visible:outline-la"><input type="radio" name="rating" value={k} required className="sr-only" checked={n === k} onChange={() => setN(k)} aria-label={`${k} sao, ${CHU[k]}`} /><Star key={String(k <= n)} className={`nay size-9 ${k <= n ? "fill-[#e0a100] text-[#e0a100]" : "text-[#a9b5ad]"}`} aria-hidden="true" /></label>)}</span><b>{CHU[n]}</b></fieldset>
    <div className="flex flex-wrap gap-2">{NHANH.map((t) => <button key={t} type="button" className="kieu" aria-pressed={text.includes(t)} onClick={() => setText(text.includes(t) ? text.replace(new RegExp(`(^|, )${t}`), "").replace(/^, /, "") : text ? `${text}, ${t}` : t)}>{t}</button>)}</div>
    <div className="grid gap-4 sm:grid-cols-[1fr_190px]"><label><span className="nhan">Nhận xét</span><textarea className="o" name="comment" rows={5} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} /></label><ThaAnh name="photo" title="Ảnh giỏ rau" hint="Không bắt buộc" /></div><p className="phu text-sm">Đánh giá hiện công khai kèm tên quận, không hiện tên bạn.</p><Submit className="nut">Gửi đánh giá</Submit></ActionForm>;
}
