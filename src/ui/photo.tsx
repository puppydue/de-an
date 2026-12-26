import Image from "next/image";
import { ANH } from "@/config/anh";
/** Ảnh lấp đầy khung. `photo` = ảnh điều phối tự tải lên, được ưu tiên. Chưa có ảnh thì để nền trơn, không vẽ thay. */
export function Photo({ src, id, photo, fallback, className = "", sizes = "96px", priority, decorative, loai, alt }: { /** Đường dẫn ảnh đặc biệt, ví dụ ảnh cổng nhà cho người giao. */ src?: string; alt?: string; id: string; photo?: string | null; /** Món chưa có ảnh riêng thì hiện ảnh loại rau chính. */ fallback?: string; className?: string; sizes?: string; priority?: boolean; decorative?: boolean; /** Loại rau mới thêm: hỏi máy chủ xem có ảnh không. */ loai?: boolean }) {
  const a = src ? { src, alt: "Ảnh chụp thực tế", pos: undefined } : photo ? { src: `/api/anh/${photo}`, alt: "Ảnh chụp thực tế", pos: undefined } : ANH[id] ?? (fallback ? ANH[fallback] : undefined) ?? (loai ? { src: `/api/anh/${id}`, alt: "", pos: undefined } : undefined);
  return <span className={`relative block overflow-hidden bg-non ${className}`}>{a && <Image src={a.src} alt={decorative ? "" : alt ?? a.alt} fill sizes={sizes} priority={priority} unoptimized={/^\/(api|giao)\//.test(a.src)} className="object-cover" style={a.pos ? { objectPosition: a.pos } : undefined} />}</span>;
}
/** Ảnh nhỏ của một loại rau, đứng cạnh tên nên không cần đọc lại. */
export const CropPhoto = ({ id, photo, className = "" }: { id: string; photo?: string | null; className?: string }) => <Photo id={id} photo={photo} decorative loai className={`shrink-0 rounded-xl ${className}`} sizes="160px" />;
