import { changePassword } from "@/app/hanh-dong";
import { ActionForm, Submit } from "./form";
import { Field } from "./shell";
export const PasswordForm = ({ temp }: { temp?: boolean }) => <ActionForm action={changePassword} reset className="grid gap-4"><Field label={temp ? "Mật khẩu tạm" : "Mật khẩu đang dùng"}><input className="o" name="old" type="password" autoComplete="current-password" required /></Field><Field label="Mật khẩu mới" note="Ít nhất 8 ký tự"><input className="o" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field><Field label="Gõ lại mật khẩu mới"><input className="o" name="again" type="password" autoComplete="new-password" minLength={8} required /></Field><Submit>Đổi mật khẩu</Submit></ActionForm>;
