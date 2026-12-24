"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";

export interface Result { ok?: string; error?: string }
export type FormAction = (prev: Result, data: FormData) => Promise<Result>;
const Pending = createContext(false);

export function Submit({ children, className = "nut w-full", disabled, name, value }: { children: ReactNode; className?: string; disabled?: boolean; name?: string; value?: string }) {
  const pending = useContext(Pending);
  return <button className={className} disabled={pending || disabled} name={name} value={value}>{pending ? "Đang lưu…" : children}</button>;
}
/** Biểu mẫu báo kết quả ngay bên dưới. Có lỗi thì giữ nguyên chữ đã gõ. `confirm` hỏi lại trước việc khó quay lui. */
export function ActionForm({ action, children, className, hidden, confirm, reset, onDone }: { action: FormAction; children: ReactNode; className?: string; hidden?: Record<string, string | number>; confirm?: string; reset?: boolean; onDone?: () => void }) {
  const [state, run, pending] = useActionState(action, {}), ref = useRef<HTMLFormElement>(null), done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { if (state.ok) { if (reset) ref.current?.reset(); done.current?.(); } }, [state, reset]);
  return (
    <Pending value={pending}>
      <form ref={ref} className={className} onSubmit={(e) => {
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
