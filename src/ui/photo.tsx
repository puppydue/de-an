import Image from "next/image";
import { ANH } from "@/config/anh";
/** Ảnh lấp đầy khung. Chưa có ảnh thì để nền trơn, không vẽ thay. */
export function Photo({ id, fallback, className = "", sizes = "96px", priority, decorative }: { id: string; /** Món chưa có ảnh riêng thì hiện ảnh loại rau chính. */ fallback?: string; className?: string; sizes?: string; priority?: boolean; decorative?: boolean }) {
  const a = ANH[id] ?? (fallback ? ANH[fallback] : undefined);
  return <span className={`relative block overflow-hidden bg-non ${className}`}>{a && <Image src={a.src} alt={decorative ? "" : a.alt} fill sizes={sizes} priority={priority} className="object-cover" style={a.pos ? { objectPosition: a.pos } : undefined} />}</span>;
}
/** Ảnh nhỏ của một loại rau, đứng cạnh tên nên không cần đọc lại. */
export const CropPhoto = ({ id, className = "" }: { id: string; className?: string }) => <Photo id={id} decorative className={`shrink-0 rounded-xl ${className}`} sizes="160px" />;
