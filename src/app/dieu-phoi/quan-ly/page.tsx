import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { draftGroups } from "@/services/marketing";
import { requireUser } from "@/services/session";
import { Title } from "@/ui/shell";
export const metadata = { title: "Quản lý" };
export default async function Page() {
  const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => ({ apply: (await r.list("coop_applications", { status: "new" })).length, drafts: (await draftGroups(r)).length, open: (await r.list("complaints", { status: "open" })).length, coops: (await r.list("cooperatives", { active: true })).length, farmers: (await r.list("farmers", { active: true })).length, users: (await r.list("users", { active: true })).length, crops: (await r.list("crops", { active: true })).length, dishes: (await r.list("dishes", { approved: true })).length }));
  const groups: [string, [string, string, string][]][] = [
    ["Chợ", [["/dieu-phoi/tiep-thi", "Mời đúng người mua", x.drafts ? `${x.drafts} tin nháp chờ bạn gửi` : "Lời mời, tin tự động, email"], ["/dieu-phoi/quan-ly/htx", "Hợp tác xã, nông hộ, luống", `${x.coops} HTX, ${x.farmers} nông hộ`], ["/dieu-phoi/quan-ly/dang-ky-htx", "HTX đăng ký tham gia", x.apply ? `${x.apply} HTX đang chờ gọi` : "Không có ai chờ"], ["/dieu-phoi/quan-ly/rau", "Loại rau và giá", `${x.crops} loại đang bán`], ["/dieu-phoi/quan-ly/mon", "Kho món", `${x.dishes} món đã duyệt`]]],
    ["Người và khách", [["/dieu-phoi/quan-ly/nguoi-dung", "Người dùng, mật khẩu", `${x.users} người đang dùng`], ["/dieu-phoi/gop-y", "Góp ý của khách", x.open ? `${x.open} góp ý chờ trả lời` : "Không có gì chờ"]]],
    ["Hệ thống", [["/dieu-phoi/quan-ly/cai-dat", "Cài đặt", "Tài khoản nhận tiền, lịch mở đợt, phí, email"], ["/dieu-phoi/quan-ly/tro-ly", "Trợ lý AI", "Đang bật hay tắt, chạy được không"], ["/dieu-phoi/quan-ly/may-chu", "Việc tự động, sao lưu", "Xem việc nào đã chạy, tải bản sao lưu"], ["/dieu-phoi/thay-doi", "Nhật ký thay đổi", "Ai sửa, lúc nào, vì sao"], ["/dieu-phoi/so-sanh", "So sánh khớp chung và bán riêng", "Dùng cho báo cáo"]]]];
  return <><Title>Quản lý</Title><div className="grid gap-7">{groups.map(([g, list]) => <section key={g}><h2 className="mb-2">{g}</h2><ul className="the divide-y divide-vien py-1 sm:py-1">{list.map(([h, t, n]) => <li key={h}><Link href={h} className="flex min-h-16 items-center gap-3 hover:text-la"><span className="flex-1 py-2"><span className="block font-semibold">{t}</span><span className="phu">{n}</span></span><ChevronRight className="size-5 shrink-0 text-mo" aria-hidden="true" /></Link></li>)}</ul></section>)}</div></>;
}
