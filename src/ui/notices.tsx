import Link from "next/link";
import type { Notice } from "@/data/types";
import { gioNgay } from "@/domain/dates";
export const Notices = ({ list, max = 4 }: { list: Notice[]; max?: number }) => list.length ? <section aria-label="Thông báo mới" className="mb-5 grid gap-2">{[...list].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, max).map((n) => <NoticeCard key={n.id} n={n} />)}{list.length > max && <Link href="/thong-bao" className="flex min-h-11 items-center font-semibold underline underline-offset-4">Xem cả {list.length} thông báo mới</Link>}</section> : null;
export function NoticeCard({ n, time }: { n: Notice; time?: boolean }) {
  const body = <><p className="font-semibold">{n.title}</p><p className="phu">{n.body}</p>{n.why && time && <p className="phu text-sm">Vì sao bạn nhận: {n.why}.</p>}{time && <p className="phu text-sm">{gioNgay(n.created_at)}</p>}</>, look = `block rounded-xl border-l-4 bg-white px-4 py-3 ${n.read_at ? "border-vien" : "border-la"}`;
  // Tin mời mua đi qua một đường riêng để đếm lượt mở; dùng thẻ a để trình duyệt không tự mở trước.
  if (n.link && n.marketing) return <a href={`/thong-bao/${n.id}`} className={`${look} hover:bg-non`}>{body}</a>;
  return n.link ? <Link href={n.link} className={`${look} hover:bg-non`}>{body}</Link> : <div className={look}>{body}</div>;
}
