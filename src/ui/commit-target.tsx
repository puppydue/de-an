"use client";
import { useState } from "react";
export function CommitTarget({ batches, crops }: { batches: { id: string; name: string }[]; crops: { id: string; name: string }[] }) {
  const [b, setB] = useState(batches[0]?.id ?? "");
  return <div className="grid gap-4 sm:grid-cols-2"><label><span className="nhan">Lấy từ lứa nào</span><select className="o" name="batch" value={b} onChange={(e) => setB(e.target.value)}>{batches.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="">Vụ sau, chưa gieo</option></select></label>{b === "" && <label><span className="nhan">Loại rau</span><select className="o" name="crop">{crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div>;
}
