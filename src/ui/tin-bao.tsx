"use client";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import type { NewsTopic } from "@/data/types";
export const CHU_DE: Record<NewsTopic, string> = { gia: "Giá cả", "thoi-tiet": "Thời tiết", dat: "Đất, phân bón", "trong-trot": "Trồng trọt", "chinh-sach": "Chính sách" };
export function TinBao({ news }: { news: { id: string; title: string; summary: string; url: string; source: string; topic: NewsTopic; on: string }[] }) {
  const [t, setT] = useState<NewsTopic | null>(null), [n, setN] = useState(6), list = news.filter((x) => !t || x.topic === t), topics = (Object.keys(CHU_DE) as NewsTopic[]).filter((k) => news.some((x) => x.topic === k));
  return <div className="mt-3"><div role="group" aria-label="Lọc tin" className="flex gap-2 overflow-x-auto py-1">{topics.map((k) => <button key={k} type="button" className="kieu shrink-0" aria-pressed={t === k} onClick={() => { setT(t === k ? null : k); setN(6); }}>{CHU_DE[k]}</button>)}</div>
    <ul className="-mx-3 mt-2 grid gap-x-6 md:grid-cols-2">{list.slice(0, n).map((x) => <li key={x.id}><a href={x.url} target="_blank" rel="noreferrer" className="viec flex h-full gap-3 rounded-xl border-t border-vien px-3 py-3.5"><span className="flex-1"><b className="block leading-snug font-semibold">{x.title}</b>{x.summary && <span className="phu mt-1 line-clamp-2">{x.summary}</span>}<span className="mt-1.5 flex flex-wrap items-center gap-2 text-sm"><span className="chip">{CHU_DE[x.topic]}</span><span className="text-mo">{x.source}, {x.on}</span></span></span><ArrowUpRight className="size-5 shrink-0 text-la" aria-label="Mở ở trang báo" /></a></li>)}</ul>{list.length > n && <button type="button" className="lien-nho" onClick={() => setN(n + 8)}>Xem thêm tin</button>}</div>;
}
