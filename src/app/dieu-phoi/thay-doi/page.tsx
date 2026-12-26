import { getDb } from "@/data";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { AuditList } from "@/ui/audit";
import { Title } from "@/ui/shell";
export const metadata = { title: "Lịch sử thay đổi" };
export default async function Page() { const u = await requireUser("coordinator"); const db = getDb(); return <><Title note="Ai sửa, lúc nào, vì sao. Không ai xóa hay sửa được dòng đã ghi.">Lịch sử thay đổi</Title><AuditList today={await todayOf(db)} list={await db.read(u, (r) => r.list("audit_logs", undefined, 200))} /></>; }
