"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items }: { items: [string, string][] }) {
  const path = usePathname(), active = [...items].sort((a, b) => b[0].length - a[0].length).find(([h]) => path === h || path.startsWith(h + "/"))?.[0];
  return (
    <nav aria-label="Mục chính" className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-la bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent">
      <ul className="mx-auto grid max-w-5xl grid-cols-5 md:flex md:gap-2 md:px-4">
        {items.map(([href, label]) => (
          <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex min-h-15 items-center justify-center px-1 text-center text-[15px] leading-tight font-semibold aria-[current=page]:bg-la aria-[current=page]:text-white md:min-h-12 md:rounded-xl md:px-4">{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
