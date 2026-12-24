import type { AuditLog } from "@/data/types";
import { gioNgay, soKg } from "@/domain/dates";
import { Empty } from "./shell";
export const AuditList = ({ list }: { list: AuditLog[] }) => list.length ? <ul className="the divide-y divide-vien py-1 sm:py-1.5">{[...list].reverse().slice(0, 150).map((l) => <li key={l.id} className="py-3"><p className="font-semibold">{l.action}{l.kg_before !== null && l.kg_after !== null ? `: ${soKg(l.kg_before)} → ${soKg(l.kg_after)}` : ""}</p><p>{l.reason}</p><p className="phu">{l.actor_name}, {gioNgay(l.at)}, {l.entity_id}</p></li>)}</ul> : <Empty>Chưa có thay đổi nào.</Empty>;
