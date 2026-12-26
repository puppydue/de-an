"use client";
import { Mic } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { draftVoice, teachFromVoice } from "@/app/hanh-dong";
import type { VoiceDraft } from "@/domain/voice";
import { ActionForm, Submit } from "./form";
import { logAction } from "./outbox";
import { SowForm } from "./sow-form";

interface Recognition { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: (e: { error: string }) => void; onend: () => void }
type W = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const LABEL: Record<VoiceDraft["kind"], string> = { sow: "Gieo lứa mới", water: "Tưới nước", fertilize: "Bón phân", spray: "Phun thuốc", harvest: "Thu hoạch", note: "Ghi chú" };
const SAMPLES = ["Tưới nước cho luống 1", "Hái 20 ký cải ngọt rồi tưới luôn", "Phun chế phẩm tỏi ớt cho cải ngọt, cách ly 7 ngày"];

export function VoiceNote({ today, crops, plots, batches, ai, lua = "" }: { lua?: string; today: string; ai: boolean; crops: { id: string; name: string; yield: number }[]; plots: { id: string; name: string; free: number }[]; batches: { id: string; name: string }[] }) {
  const [text, setText] = useState(""), [on, setOn] = useState(false), [msg, setMsg] = useState(""), [saved, setSaved] = useState(false), [busy, start] = useTransition(), rec = useRef<Recognition | null>(null), [share, setShare] = useState(false), first = useRef<{ text: string; kind: VoiceDraft["kind"] } | null>(null);
  const [out, setOut] = useState<{ draft: VoiceDraft; batchId: string | null; plotId: string | null; by: string; unsure: boolean; why: string[]; n: number } | null>(null), [cho, setCho] = useState<string[]>([]), [dem, setDem] = useState([0, 0]);
  const send = (t: string, as?: VoiceDraft["kind"]) => { setMsg(""); setSaved(false); if (!as) setOut(null); start(async () => { const r = await draftVoice(t, as); if ("error" in r) setMsg(r.error!); else { if (!as) { first.current = { text: r.text, kind: r.draft.kind }; if (r.them.length) { setCho(r.them); setDem([1, r.them.length + 1]); } } setOut({ ...r, n: Date.now() }); } }); };
  const done = () => { if (share && first.current && out) teachFromVoice(first.current.text, first.current.kind, out.draft.kind).catch(() => {}); setSaved(true); setText(""); tiep(); };
  /** Câu có nhiều việc: xong việc này thì mở nháp của việc kế. */
  const tiep = () => { if (!cho.length) { setDem([0, 0]); return; } const [ke, ...con] = cho; setCho(con); setDem(([a, b]) => [a + 1, b]); send(ke); };
  const listen = () => {
    if (on) { rec.current?.stop(); return; }
    const C = (window as unknown as W).SpeechRecognition ?? (window as unknown as W).webkitSpeechRecognition;
    if (!C) { setMsg("Trình duyệt này chưa nghe được giọng nói. Bạn gõ câu vào ô bên dưới, hoặc bấm nút micro trên bàn phím."); return; }
    const r = new C(); rec.current = r; r.lang = "vi-VN"; r.interimResults = false;
    r.onresult = (e) => { const t = e.results[0][0].transcript; setText(t); setCho([]); setDem([0, 0]); send(t); };
    r.onerror = (e) => setMsg(e.error === "not-allowed" ? "Máy chưa cho dùng micro. Bạn mở quyền micro hoặc gõ câu vào ô bên dưới." : "Chưa nghe rõ, bạn thử lại hoặc gõ vào ô bên dưới.");
    r.onend = () => setOn(false);
    setMsg(""); setOn(true); r.start();
  };
  const d = out?.draft;
  return (
    <div className="grid gap-5">
      <button type="button" onClick={listen} className={`nut w-full ${on ? "nut-ot" : ""}`} style={{ minHeight: 96, fontSize: 20 }}><Mic className="size-7" aria-hidden="true" />{on ? "Đang nghe… bấm để dừng" : "Bấm rồi nói"}</button>
      <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); setCho([]); setDem([0, 0]); send(text); }}>
        <label><span className="nhan">Hoặc gõ câu của bạn</span><textarea className="o" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLES[0]} /></label>
        <button className="nut" disabled={busy || !text.trim()}>{busy ? "Đang hiểu câu nói…" : "Điền nháp"}</button>
      </form>
      <div className="flex flex-wrap gap-2">{SAMPLES.map((s) => <button key={s} type="button" className="chip min-h-11" onClick={() => { setText(s); setCho([]); setDem([0, 0]); send(s); }}>{s}</button>)}</div>
      {msg && <p role="alert" className="font-semibold text-ot">{msg}</p>}
      {saved && <p role="status" className="chip w-fit">Đã lưu vào sổ</p>}
      {d && !saved && (
        <section className="rounded-2xl border-2 border-la bg-white p-4" aria-label="Bản nháp">
          {dem[1] > 1 && <p className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ma px-3 py-2 font-semibold text-muc"><span>Câu này có {dem[1]} việc. Đây là việc thứ {dem[0]}: “{first.current?.text}”</span><button type="button" className="lien-nho !mx-0 !text-muc" onClick={() => { if (cho.length) tiep(); else { setOut(null); setDem([0, 0]); } }}>Bỏ qua việc này</button></p>}
          <h2>Nháp: {LABEL[d.kind]}</h2><p className="phu">Chưa lưu. Bạn kiểm tra và điền chỗ còn trống. {out.by === "nguoi" ? "Bạn đã chọn loại việc." : out.by === "ai" ? "AI đã điền nháp." : out.why.length ? `Máy đoán nhờ chữ: ${out.why.map((x) => `“${x}”`).join(", ")}.` : ai ? "AI chưa trả lời được nên máy tự điền." : "Máy tự điền."}</p>
          <fieldset className="my-4" disabled={busy}><legend className={out.unsure ? "mb-2 font-semibold text-ot" : "nhan"}>{out.unsure ? "Máy chưa chắc. Đây là việc gì?" : "Sai loại việc? Chọn lại"}</legend><div className="flex flex-wrap gap-2">{(Object.keys(LABEL) as VoiceDraft["kind"][]).map((k) => <button key={k} type="button" aria-pressed={d.kind === k} className="kieu" onClick={() => send(first.current?.text ?? text, k)}>{LABEL[k]}</button>)}</div></fieldset>
          <label className="mb-4 flex min-h-11 items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0" checked={share} onChange={(e) => setShare(e.target.checked)} /><span>Cho chợ dùng câu này để dạy máy<span className="phu block text-sm">Không ghi ai nói. Câu có tên người thì đừng chọn.</span></span></label>
          {d.kind === "sow" ? <SowForm key={out.n} today={today} crops={crops} plots={plots} init={{ crop: d.crop_id ?? undefined, plot: out.plotId ?? undefined, area: d.area_m2, kg: d.kg, sown: d.on }} onSave={() => { if (share && first.current) teachFromVoice(first.current.text, first.current.kind, "sow").catch(() => {}); }} /> : (
            <ActionForm key={out.n} action={logAction} hidden={{ kind: d.kind, source: "voice" }} className="grid gap-4" onDone={done}>
              <label><span className="nhan">Lứa rau</span><select className="o" name="batch" required defaultValue={out.batchId ?? lua}><option value="" disabled>Chọn lứa</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
              {d.kind === "spray" && <><label><span className="nhan">Tên thuốc</span><input className="o" name="pesticide" required defaultValue={d.pesticide ?? ""} /></label><label><span className="nhan">Số ngày cách ly (in trên bao bì)</span><input className="o" type="number" name="quarantine" min={0} max={90} required defaultValue={d.quarantine_days ?? ""} /></label></>}
              {d.kind === "harvest" && <label><span className="nhan">Số kg</span><input className="o" type="number" name="kg" min={0.1} step="any" required defaultValue={d.kg ?? ""} /></label>}
              {(d.kind === "note" || d.kind === "fertilize") && <label><span className="nhan">Ghi chú</span><input className="o" name="note" required={d.kind === "note"} defaultValue={d.note ?? ""} /></label>}
              <label><span className="nhan">Ngày</span><input className="o" type="date" name="on" max={today} required defaultValue={d.on} /></label>
              <Submit>Đúng rồi, lưu vào sổ</Submit>
            </ActionForm>
          )}
        </section>
      )}
    </div>
  );
}
