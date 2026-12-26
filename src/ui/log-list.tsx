import type { FarmLog } from "@/data/types";
import { LOG_LABEL } from "@/services/farm";
import { Empty } from "./shell";
import { SoTay } from "./so-tay";
/** Nhật ký việc đồng, ngày mới đứng trên. */
export function LogList({ logs, today, title }: { logs: FarmLog[]; today: string; title?: (l: FarmLog) => string }) {
  if (!logs.length) return <Empty anh="cay-con">Chưa ghi việc nào. Mỗi lần tưới, bón, phun hay hái, bấm một nút là có dòng đầu tiên ở đây.</Empty>;
  return <SoTay today={today} rows={[...logs].sort((a, b) => b.happened_on.localeCompare(a.happened_on) || b.created_at.localeCompare(a.created_at)).map((l) => ({ id: l.id, kind: l.kind, ten: LOG_LABEL[l.kind], on: l.happened_on, oDau: title?.(l) || undefined, kg: l.kg, thuoc: l.pesticide, cachLy: l.quarantine_days, note: l.note, anh: l.photo ? l.photo.startsWith("data:") ? l.photo : `/api/anh/${l.photo}` : null, noi: l.source === "voice" }))} />;
}
