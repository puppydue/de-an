import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
/** Ô nhập có biểu tượng bên trái. */
export const OHinh = ({ Icon, label, note, children }: { Icon: LucideIcon; label: string; note?: string; children: ReactNode }) => <label className="block"><span className="nhan">{label}</span><span className="o-hinh">{children}<Icon aria-hidden="true" /></span>{note && <span className="phu mt-1 block text-sm">{note}</span>}</label>;
