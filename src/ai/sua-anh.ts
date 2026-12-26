/** Sửa ảnh chụp trước khi đọc chữ: xoay đúng chiều, phóng tới cỡ dễ đọc, tăng tương phản. Mỗi bản sửa là một lượt đọc. */
import sharp from "sharp";
export type Luot = "thuong" | "dao" | "xoay90" | "xoay270" | "xoay180";
export async function suaAnh(image: Buffer, luot: Luot = "thuong"): Promise<Buffer> {
  // Ảnh có nền trong suốt thì lót trắng; rotate() không tham số là xoay theo dấu máy ảnh ghi trong tệp.
  let s = sharp(image, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: "#fff" }); const m = await sharp(image).metadata(), dai = Math.max(m.width ?? 1, m.height ?? 1);
  if (dai < 1900) s = s.resize({ width: Math.round((m.width ?? 1) * Math.min(2.6, 1900 / dai)), kernel: "cubic" }); else if (dai > 2400) s = s.resize({ width: 2400, height: 2400, fit: "inside" });
  s = s.grayscale().normalise({ lower: 2, upper: 98 }).sharpen({ sigma: 1 });
  if (luot === "dao") s = s.negate(); const buf = await s.png({ compressionLevel: 1 }).toBuffer(), goc = luot === "xoay90" ? 90 : luot === "xoay270" ? 270 : luot === "xoay180" ? 180 : 0;
  return goc ? sharp(buf).rotate(goc).png({ compressionLevel: 1 }).toBuffer() : buf;
}
