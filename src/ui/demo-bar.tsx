import { advanceDay, resetDemo } from "@/app/hanh-dong";
import { demoDb } from "@/data";
import { thuNgay, vnDate } from "@/domain/dates";
import { ActionForm, Submit } from "./form";
/** Dải mỏng của bản xem thử: tua ngày, đặt lại. */
export async function DemoBar() {
  const d = demoDb();
  if (!d) return null;
  return (
    <div data-thanh-thu className="khong-in bg-[#1c2520] text-white/85">
      <div className="khung flex items-center gap-4 text-[13px] leading-tight">
        <span className="mr-auto">Bản xem thử, số liệu <b className="font-semibold text-white">giả định</b>. <span className="whitespace-nowrap">Hôm nay {thuNgay(vnDate(await d.now()))}</span></span>
        <div className="flex shrink-0 gap-4"><ActionForm action={advanceDay}><Submit className="min-h-11 font-medium whitespace-nowrap text-white lien-sang">Tua 1 ngày</Submit></ActionForm>
        <ActionForm action={resetDemo} confirm="Xóa mọi thứ bạn vừa thử và nạp lại dữ liệu mẫu?"><Submit className="min-h-11 font-medium whitespace-nowrap text-white lien-sang">Đặt lại</Submit></ActionForm></div>
      </div>
    </div>
  );
}
