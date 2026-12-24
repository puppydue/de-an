import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getDb } from "@/data";
import { AppError } from "@/services/core";
import { readSepay, receiveBank } from "@/services/payments";
import { getSecrets } from "@/services/settings";
const hash = (s: string) => createHash("sha256").update(s).digest();
/** SePay gọi khi có tiền vào: đầu mục Authorization: Apikey <khóa trong Cài đặt>. Gửi lại nhiều lần vẫn chỉ tính một lần. */
export async function POST(request: Request) {
  const db = getDb(), { bankKey } = await getSecrets(db);
  if (!timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Apikey ${bankKey}`))) return Response.json({ success: false, message: "Sai khóa" }, { status: 401 });
  try {
    const e = readSepay(await request.json()), result = e ? await receiveBank(db, e) : "ignored";
    revalidatePath("/", "layout");
    return Response.json({ success: true, result });
  } catch (e) {
    if (e instanceof AppError || e instanceof SyntaxError) return Response.json({ success: false, message: e instanceof AppError ? e.message : "Nội dung không phải JSON" }, { status: 400 });
    console.error("[NGÂN HÀNG]", e);
    return Response.json({ success: false, message: "Lỗi máy chủ" }, { status: 500 });
  }
}
