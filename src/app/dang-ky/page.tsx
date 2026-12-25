import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/data";
import { needsSetup } from "@/services/accounts";
import { DISTRICTS } from "@/services/people";
import { DangKyNha } from "@/ui/dang-ky-nha";
import { CuaVao } from "@/ui/cua-vao";
export const metadata = { title: "Đăng ký" };
export default async function Page({ searchParams }: { searchParams: Promise<{ ve?: string }> }) {
  if (await needsSetup(getDb())) redirect("/thiet-lap");
  const ve = (await searchParams).ve === "thanh-toan" ? "thanh-toan" : "";
  return <CuaVao><h1 className="mb-6">Đăng ký mua rau</h1><DangKyNha districts={DISTRICTS} ve={ve} demo={getDb().mode === "demo"} /><p className="mt-6 text-center"><Link className="lien-nho" href={`/dang-nhap${ve ? "?ve=thanh-toan" : ""}`}>Đã có tài khoản? Đăng nhập</Link></p><p className="phu text-center text-sm">Nông hộ được HTX cấp tài khoản. <Link className="lien" href="/hop-tac-xa/dang-ky">HTX đăng ký ở đây</Link></p></CuaVao>;
}
