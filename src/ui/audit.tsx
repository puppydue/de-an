import type { AuditLog } from "@/data/types";
import { soKg } from "@/domain/dates";
import { Empty } from "./shell";
const when = (t: string) => new Date(t).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const AuditList = ({ list }: { list: AuditLog[] }) => list.length ? <ul className="the divide-y divide-vien py-1">{[...list].reverse().slice(0, 150).map((l) => <li key={l.id} className="py-3"><p className="font-semibold">{l.action}{l.kg_before !== null && l.kg_after !== null ? `: ${soKg(l.kg_before)} → ${soKg(l.kg_after)}` : ""}</p><p>{l.reason}</p><p className="phu">{l.actor_name}, {when(l.at)}, {l.entity_id}</p></li>)}</ul> : <Empty>Chưa có thay đổi nào.</Empty>;
