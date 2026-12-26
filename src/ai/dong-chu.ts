/** Lấy từng dòng chữ từ kết quả của Tesseract: chữ, cao bao nhiêu so với các dòng khác, và máy chắc bao nhiêu. */
import type { Page } from "tesseract.js";
import type { DongChu } from "@/domain/doc-may";
export function layDong(d: Pick<Page, "blocks">): DongChu[] {
  const l = (d.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((x) => ({ t: x.text.normalize("NFC").replace(/\s+/g, " ").trim(), h: x.bbox.y1 - x.bbox.y0, y: x.bbox.y0, p: Math.round(x.confidence) })).filter((x) => /[\p{L}\d]{2}/u.test(x.t) && x.p >= 25);
  const giua = l.map((x) => x.h).sort((a, b) => a - b)[Math.floor(l.length / 2)] || 1;
  return l.sort((a, b) => a.y - b.y).map((x) => ({ t: x.t, h: Math.round((x.h / giua) * 10) / 10, p: x.p }));
}
