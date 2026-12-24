import { ANH } from "@/config/anh";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
export const metadata = { title: "Nguồn ảnh" };
export default function Page() {
  return <Site><div className="khung py-10 lg:py-14"><h1>Nguồn ảnh</h1><p className="mt-2 mb-8 max-w-prose text-lg text-mo">Ảnh minh họa, không phải ảnh chụp tại các hợp tác xã trên chợ. Ảnh được cắt cho vừa khung.</p><ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(ANH).map(([id, a]) => a && <li key={id} className="flex gap-4"><Photo id={id} className="size-20 shrink-0 rounded-xl" sizes="80px" /><p className="text-[15px]"><b className="font-semibold">{a.alt}</b><br />{a.license}{a.near ? ". Ảnh gần giống, sẽ thay bằng ảnh chụp tại vườn." : ""}<br /><a className="underline" href={a.url} rel="noreferrer" target="_blank">Xem ảnh gốc</a></p></li>)}</ul></div></Site>;
}
