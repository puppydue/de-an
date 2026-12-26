import { notFound } from "next/navigation";
import { getDb } from "@/data";
import { courierView } from "@/services/delivery";
import { DemoBar } from "@/ui/demo-bar";
import { Logo } from "@/ui/logo";
import { NguoiGiao } from "@/ui/nguoi-giao";
import { AutoRefresh } from "@/ui/refresh";
export const metadata = { title: "Giao rau", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
/** Trang của người giao, mở bằng đường dẫn riêng, không cần đăng nhập. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, v = await courierView(getDb(), token);
  if (!v) notFound();
  return <><DemoBar /><header className="bg-rung text-white [--lat:var(--color-ma)]"><div className="mx-auto flex max-w-xl items-center justify-between gap-4 px-4 py-3"><Logo light /><span className="text-right leading-tight"><b>{v.name}</b>{v.hotline && <a className="block text-sm underline" href={`tel:${v.hotline}`}>Gọi chợ {v.hotline}</a>}</span></div></header><main className="mx-auto max-w-xl px-4 py-5"><h1 className="sr-only">Giỏ cần giao</h1><AutoRefresh seconds={60} /><NguoiGiao token={token} v={v} /></main></>;
}
