import type { AuditLog } from "@/data/types";
import { vnDate } from "@/domain/dates";
import { SYSTEM } from "@/services/core";
import { Empty } from "./shell";
import { LichSu } from "./so-tay";
const gio = (t: string) => new Date(new Date(t).getTime() + 7 * 3600000).toISOString().slice(11, 16);
export const AuditList = ({ list, today }: { list: AuditLog[]; today: string }) => list.length ? <LichSu today={today} rows={[...list].reverse().map((l) => ({ id: l.id, at: l.at, on: vnDate(l.at), gio: gio(l.at), ai: l.actor_name, may: l.actor_id === SYSTEM.id, viec: l.action, vi: l.reason, kg: l.kg_before !== null && l.kg_after !== null ? [l.kg_before, l.kg_after] : null, ma: l.entity_id }))} /> : <Empty anh="luong">Chưa có thay đổi nào. Mỗi lần đổi số kg hay trạng thái đơn, chợ ghi lại ở đây: ai, lúc nào, vì sao.</Empty>;
