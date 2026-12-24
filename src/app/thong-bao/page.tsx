import { getDb } from "@/data";
import { ownNotices } from "@/services/notices";
import { requireAny } from "@/services/session";
import { NoticeCard } from "@/ui/notices";
import { MarkRead } from "@/ui/pwa";
import { Empty, Shell, Title } from "@/ui/shell";
export const metadata = { title: "Thông báo" };
export default async function Page() {
  const u = await requireAny(), list = (await getDb().read(u, (r) => ownNotices(r, u))).reverse();
  return <Shell user={u}><div className="max-w-2xl"><Title>Thông báo</Title>{list.some((n) => !n.read_at) && <MarkRead />}{list.length ? <div className="grid gap-2">{list.map((n) => <NoticeCard key={n.id} n={n} time />)}</div> : <Empty>Chưa có thông báo nào.</Empty>}</div></Shell>;
}
