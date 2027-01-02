import type { BankTo } from "@/data/types";
import { BANKS } from "@/domain/bank";
import { Field } from "./shell";
/** Ba ô khai tài khoản ngân hàng, dùng chung cho HTX và gia đình. */
export const ONganHang = ({ b }: { b?: BankTo | null }) => <><Field label="Ngân hàng"><select className="o" name="bin" defaultValue={b?.bin ?? ""} required><option value="" disabled>Chọn ngân hàng</option>{BANKS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field><Field label="Số tài khoản"><input className="o" name="account" inputMode="numeric" autoComplete="off" defaultValue={b?.account} maxLength={24} required /></Field><Field label="Tên chủ tài khoản" note="Viết không dấu, như trên thẻ"><input className="o" name="name" autoComplete="off" defaultValue={b?.name} maxLength={60} required /></Field></>;
