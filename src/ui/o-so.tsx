/** Thông tin nhiều số: mỗi số một ô có nhãn riêng, không nối thành câu. Dùng chung cho mọi trang. */
import type { ReactNode } from "react";
import { CropPhoto } from "./photo";

export type So = [nhan: string, so: ReactNode, mau?: "ot" | "nghe" | "la"];
const MAU = { ot: "text-ot", nghe: "text-[#8a5200]", la: "text-la" };
/** Lưới ô số đứng trong thẻ. */
export const LuoiSo = ({ so, className = "" }: { so: So[]; className?: string }) => <dl className={`luoi-so ${className}`}>{so.map(([k, v, m]) => <div key={k}><dt>{k}</dt><dd className={m ? MAU[m] : ""}>{v}</dd></div>)}</dl>;
/** Danh sách dòng số: máy tính thì các ô thẳng cột, điện thoại thì xuống hàng. */
export const BangSo = ({ children, className = "" }: { children: ReactNode; className?: string }) => <ul className={`bang-so the-so ${className}`}>{children}</ul>;
export function DongSo({ crop, photo, title, sub, so, end, children }: { crop?: string; photo?: string | null; title: ReactNode; sub?: ReactNode; so: So[]; /** Nhãn hoặc nút ở cuối dòng. */ end?: ReactNode; children?: ReactNode }) {
  return <li className={`dong-so ${end ? "co-cuoi" : ""}`}><div className="flex items-center gap-3">{crop && <CropPhoto id={crop} photo={photo} className="size-13" />}<div><p className="leading-snug font-semibold">{title}</p>{sub && <p className="phu text-sm leading-snug">{sub}</p>}</div></div><LuoiSo so={so} />{end && <div className="dong-cuoi">{end}</div>}{children && <div className="dong-them">{children}</div>}</li>;
}
