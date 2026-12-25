import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { TraLoi } from "@/ui/tra-loi";
export const metadata = { title: "Khách hỏi" };
export default async function Page() { const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => ({ list: await r.list("questions"), crops: await r.list("crops") })); return <TraLoi list={x.list} crops={x.crops} canHide />; }
