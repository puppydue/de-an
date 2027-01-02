import { Photo } from "./photo";
/** Logo HTX tự tải lên. Chưa có thì để chữ cái đầu trên nền trơn; chợ không tự vẽ logo thay cho HTX. */
export function LogoHtx({ name, photo, className = "size-14" }: { name: string; photo: string | null; className?: string }) {
  if (photo) return <span className={`block shrink-0 overflow-clip rounded-2xl bg-white ring-1 ring-vien ${className}`}><Photo id="logo" photo={photo} alt={`Logo ${name}`} className="size-full [&_img]:object-contain" sizes="120px" /></span>;
  const letters = name.replace(/^(HTX|Hợp tác xã)\s+(Rau an toàn|rau)?\s*/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl bg-non font-dau text-xl font-semibold text-la-dam ${className}`}>{letters || "H"}</span>;
}
