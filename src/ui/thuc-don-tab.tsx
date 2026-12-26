import { CalendarRange, CookingPot, Repeat } from "lucide-react";
import Link from "next/link";
const TAB = [["tuan", "/cho/thuc-don", "Cả tuần", CalendarRange], ["toi", "/cho/mon", "Tối nay", CookingPot], ["giu", "/cho/goi-tuan", "Rau giữ mỗi tuần", Repeat]] as const;
/** Ba cách chọn rau theo bữa ăn, đứng chung một chỗ để khỏi phải đi tìm. */
export const TabThucDon = ({ at }: { at: (typeof TAB)[number][0] }) => <nav aria-label="Cách chọn rau theo bữa" className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 ring-1 ring-vien sm:inline-flex">{TAB.map(([k, href, label, I]) => <Link key={k} href={href} aria-current={k === at ? "page" : undefined} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[15px] leading-tight font-semibold text-mo sm:whitespace-nowrap transition-colors hover:bg-nen aria-[current=page]:bg-la aria-[current=page]:text-white sm:px-5"><I className="size-4.5 shrink-0 max-sm:hidden" aria-hidden="true" />{label}</Link>)}</nav>;
