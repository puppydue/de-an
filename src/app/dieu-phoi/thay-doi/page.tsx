import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { AuditList } from "@/ui/audit";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nhật ký thay đổi" };
export default async function Page() { const u = await requireUser("coordinator"); return <><Title note="Ai sửa, lúc nào, vì sao.">Nhật ký thay đổi</Title><AuditList list={await getDb().read(u, (r) => r.list("audit_logs", undefined, 200))} /></>; }
