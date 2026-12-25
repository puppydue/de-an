"use client";
/** Biểu mẫu chia bước: mỗi lần một nhóm câu hỏi ngắn, chưa điền đúng thì chưa qua bước sau. */
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { ActionForm, Submit, type FormAction } from "./form";
export interface Buoc { title: string; hint?: string; body: ReactNode; /** Chữ trên nút khi bước này được phép bỏ qua. */ skip?: string }
export function BuocForm({ action, hidden, steps, submit, done }: { action: FormAction; hidden?: Record<string, string>; steps: Buoc[]; submit: string; done?: ReactNode }) {
  const [at, setAt] = useState(0), [ok, setOk] = useState(false), box = useRef<HTMLDivElement>(null), last = at === steps.length - 1;
  const go = (to: number) => { if (to > at) { const bad = box.current?.querySelectorAll(`[data-buoc="${at}"] :is(input, select, textarea)`) ?? []; for (const e of bad) if (!(e as HTMLInputElement).reportValidity()) return; } setAt(to); box.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  if (ok && done) return <div className="hien-ra">{done}</div>;
  return (
    <ActionForm action={action} hidden={hidden} onDone={() => setOk(true)}><div ref={box} className="scroll-mt-24">
      <ol className="mb-7 flex gap-2" aria-label="Các bước">{steps.map((s, i) => <li key={s.title} aria-current={i === at ? "step" : undefined} className={`buoc-form flex-1 ${i <= at ? "text-la-dam" : "text-mo"}`}><button type="button" disabled={i >= at} onClick={() => go(i)} className="flex min-h-11 w-full flex-col items-start justify-end gap-2 text-left text-sm leading-tight font-medium disabled:cursor-default"><span className="flex items-center gap-2"><i className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold not-italic ${i < at ? "bg-la text-white" : i === at ? "bg-ma text-rung ring-4 ring-ma/30" : "bg-vien text-mo"}`}>{i < at ? <Check className="nay size-4" aria-hidden="true" /> : i + 1}</i><span className={i === at ? "" : "max-sm:sr-only"}>{s.title}</span></span><span className="block h-1.5 w-full overflow-clip rounded-full bg-vien"><span className={`block h-full rounded-full bg-la transition-[width] duration-500 ${i < at ? "w-full" : i === at ? "w-1/2" : "w-0"}`} /></span></button></li>)}</ol>
      {steps.map((s, i) => <section key={s.title} data-buoc={i} hidden={i !== at} className="hien-ra"><h2 className="text-2xl">{s.title}</h2>{s.hint && <p className="phu mt-1">{s.hint}</p>}<div className="mt-5">{s.body}</div></section>)}
      <div className="mt-7 flex gap-3">{at > 0 && <button type="button" className="nut nut-vien" onClick={() => go(at - 1)}><ArrowLeft className="size-5" aria-hidden="true" />Lùi lại</button>}{last ? <Submit className="nut flex-1">{submit}</Submit> : <button key="tiep" type="button" className="nut mui-ten flex-1" onClick={() => go(at + 1)}>{steps[at].skip ?? "Tiếp tục"}<ArrowRight className="size-5" aria-hidden="true" /></button>}</div>
    </div></ActionForm>
  );
}
