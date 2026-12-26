"use client";
import { X } from "lucide-react";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export interface Result { ok?: string; error?: string }
export type FormAction = (prev: Result, data: FormData) => Promise<Result>;
const Pending = createContext(false);

export function Submit({ children, className = "nut w-full", disabled, name, value }: { children: ReactNode; className?: string; disabled?: boolean; name?: string; value?: string }) {
  const pending = useContext(Pending);
  return <button className={className} disabled={pending || disabled} name={name} value={value}>{pending ? "Đang lưu…" : children}</button>;
}
/** Chỗ hiện câu báo khi biểu mẫu vừa bấm đã biến khỏi trang (ví dụ duyệt xong thì dòng đó mất). Không có chỗ này thì mật khẩu tạm sẽ mất theo. */
export function Flash() {
  const [text, setText] = useState("");
  useEffect(() => { const f = (e: Event) => setText((e as CustomEvent<string>).detail); window.addEventListener("cl:bao", f); return () => window.removeEventListener("cl:bao", f); }, []);
  const keep = /mật khẩu/i.test(text);
  // Mật khẩu tạm chỉ hiện một lần nên để yên tới khi người dùng tự đóng.
  useEffect(() => { if (!text || keep) return; const t = setTimeout(() => setText(""), 5000); return () => clearTimeout(t); }, [text, keep]);
  // Câu báo thường thì bấm xuyên qua được, để không cản nút nằm dưới.
  return <div role="status" aria-live="polite" className="khong-in pointer-events-none fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-xl lg:bottom-6">{text && <div className={`${keep ? "pointer-events-auto " : ""}flex items-start gap-3 rounded-2xl bg-la-dam py-2 pr-2 pl-5 font-medium text-white shadow-lg`}><p className="flex-1 py-2.5 break-words select-text">{text}</p><button type="button" aria-label="Đóng" className="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-xl hover:bg-white/15" onClick={() => setText("")}><X className="size-5" aria-hidden="true" /></button></div>}</div>;
}
const flash = (detail: string) => window.dispatchEvent(new CustomEvent("cl:bao", { detail }));
/** Biểu mẫu báo kết quả ngay bên dưới. Có lỗi thì giữ nguyên chữ đã gõ. `confirm` hỏi lại trước việc khó quay lui. */
export function ActionForm({ id, action, children, className, hidden, confirm, reset, onDone }: { id?: string; action: FormAction; children: ReactNode; className?: string; hidden?: Record<string, string | number>; confirm?: string; reset?: boolean; onDone?: () => void }) {
  const gone = useRef(false), fresh = useRef<{ text: string; at: number } | null>(null), ref = useRef<HTMLFormElement>(null), done = useRef(onDone);
  const [state, run, pending] = useActionState(async (prev: Result, data: FormData) => { const r = await action(prev, data); if (r?.ok) { if (gone.current) flash(r.ok); else fresh.current = { text: r.ok, at: Date.now() }; } return r ?? {}; }, {} as Result);
  // Biểu mẫu biến mất ngay sau khi xong việc: người dùng chưa kịp đọc, nên chuyển câu báo lên đầu trang.
  useEffect(() => { gone.current = false; return () => { gone.current = true; const f = fresh.current; if (f && Date.now() - f.at < 1500) flash(f.text); fresh.current = null; }; }, []);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { if (state.ok) { if (reset) ref.current?.reset(); done.current?.(); } }, [state, reset]);
  return (
    <Pending value={pending}>
      <form id={id} ref={ref} className={className} onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}>
        {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {children}
        <p role="status" aria-live="polite" className={state.error ? "mt-2 font-semibold text-ot" : state.ok ? "mt-2 font-semibold text-la" : "hidden"}>{state.error ?? state.ok}</p>
      </form>
    </Pending>
  );
}
