import { Photo } from "./photo";
/** Món chưa có ảnh riêng: hiện ảnh thật của loại rau chính và nói rõ, không vẽ thay. */
export const DiaMon = ({ crop, className = "" }: { crop: string; tags?: string[]; className?: string }) => <span className={`anh-rau relative block overflow-clip ${className}`}><Photo id={crop} decorative loai className="!absolute inset-0 size-full" sizes="(min-width: 1024px) 620px, 100vw" /><span className="nhan-rau">Ảnh rau, món chưa có ảnh</span></span>;
