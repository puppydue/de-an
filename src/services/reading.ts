/** Đọc ảnh giấy tờ, nhãn thuốc, gói hạt thành bản nháp. Không lưu ảnh ở bước này. */
import { readImage, type Image, type ReadKind } from "@/ai";
import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import { GIA_DINH } from "@/config/gia-dinh";
import { readText } from "@/ai/doc-chu";
import { throttle } from "./accounts";
import { spendAi } from "./ai-limit";
import { trackedAi } from "./ai-log";
import { fail } from "./core";
import { openDataUrl } from "./photos";

export async function readPhoto(db: Database, who: { user: User | null; ip: string }, kind: ReadKind, dataUrl: string) {
  if (kind !== "application" && kind !== "label" && kind !== "seed") fail("Loại ảnh chưa đúng.");
  const image = openDataUrl(dataUrl) as Image, crops = await db.system((r) => r.list("crops", { active: true }));
  // Người lạ cũng đọc giấy tờ được khi đăng ký HTX, nên phải đếm lượt để không ai phá.
  throttle(`doc:${who.user?.id ?? who.ip}`, GIA_DINH.guestReadsPerHour * (who.user ? 3 : 1), 60);
  if (!who.user) { if (kind !== "application") fail("Bạn cần đăng nhập."); throttle("doc:khach", 120, 60); }
  const ai = trackedAi(db, "Đọc ảnh"), use = ai && (!who.user || (await spendAi(db, who.user))) ? ai : null;
  return readImage(use, kind, image, crops, readText);
}
