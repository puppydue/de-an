import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { dataDir, getDb } from "@/data";
import { AppError } from "@/services/core";
import { isJob, JOBS } from "@/services/jobs";
import { tick } from "@/services/scheduler";

const hash = (s: string) => createHash("sha256").update(s).digest();
/** Dành cho n8n hoặc nơi đặt web không cho chạy nền. "tat-ca" = làm mọi việc đã tới giờ, gọi mỗi 5 phút. Cách gọi: POST /api/tu-dong/<việc>, đầu mục Authorization: Bearer <KHOA_TU_DONG>. Chưa đặt khóa thì đóng hẳn. */
export async function POST(request: Request, { params }: { params: Promise<{ viec: string }> }) {
  const secret = process.env.KHOA_TU_DONG ?? "";
  if (secret.length < 24) return Response.json({ error: "Chưa đặt KHOA_TU_DONG (ít nhất 24 ký tự)" }, { status: 503 });
  if (!timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${secret}`))) return Response.json({ error: "Sai khóa" }, { status: 401 });
  const { viec } = await params;
  if (viec === "tat-ca") return Response.json({ ok: true, viec, result: await tick(getDb(), dataDir()) });
  if (!isJob(viec)) return Response.json({ error: "Không có việc này", jobs: Object.keys(JOBS) }, { status: 404 });
  try {
    const text = await request.text(), result = await JOBS[viec](getDb(), text ? JSON.parse(text) : null);
    revalidatePath("/", "layout");
    return Response.json({ ok: true, viec, result });
  } catch (e) {
    if (e instanceof AppError || e instanceof SyntaxError) return Response.json({ error: e instanceof AppError ? e.message : "Nội dung gửi kèm không phải JSON" }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Lỗi khi chạy việc" }, { status: 500 });
  }
}
