import Image from "next/image";
import { MAN_HINH, type ManHinh } from "@/config/man-hinh";
/** Khung điện thoại chứa ảnh chụp màn hình thật của chợ. */
export function DienThoai({ id, className = "", decorative, priority, sizes = "300px" }: { id: ManHinh; className?: string; decorative?: boolean; priority?: boolean; sizes?: string }) {
  return <span className={`dien-thoai ${className}`}><span className="man-hinh"><Image src={`/anh-app/${id}.webp`} alt={decorative ? "" : MAN_HINH[id]} fill sizes={sizes} priority={priority} className="object-cover object-top" /></span></span>;
}
