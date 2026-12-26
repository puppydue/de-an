/** Sửa ảnh chụp trước khi đọc chữ: xoay đúng chiều, phóng tới cỡ dễ đọc, tăng tương phản. Mỗi bản sửa là một lượt đọc. */
import sharp from "sharp";
export type Luot = "thuong" | "dao" | "xanh" | "xoay90" | "xoay270" | "xoay180";
export async function suaAnh(image: Buffer, luot: Luot = "thuong"): Promise<Buffer> {
  // Ảnh có nền trong suốt thì lót trắng; rotate() không tham số là xoay theo dấu máy ảnh ghi trong tệp.
  const goc0 = await sharp(image, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: "#fff" }).toBuffer();
  // Vật chụp trên nền trơn (chai thuốc giữa nền trắng): cắt bớt nền để phần chữ lớn hơn.
  const cat = await sharp(goc0).trim({ threshold: 18 }).toBuffer().catch(() => goc0), a = await sharp(goc0).metadata(), c = await sharp(cat).metadata(), gon = (c.width ?? 0) > 60 && (c.height ?? 0) > 60 && (c.width! * c.height!) < a.width! * a.height! * 0.6, m = gon ? c : a, dai = Math.max(m.width ?? 1, m.height ?? 1);
  let s = sharp(gon ? cat : goc0); if (dai < 1900) s = s.resize({ width: Math.round((m.width ?? 1) * Math.min(gon ? 4 : 2.6, 1900 / dai)), kernel: "lanczos3" }); else if (dai > 2400) s = s.resize({ width: 2400, height: 2400, fit: "inside" });
  // Kênh xanh dương: chữ trắng, chữ đỏ trên nền cam, vàng, lục tách ra rõ hơn.
  s = luot === "xanh" ? sharp(await s.extractChannel("blue").png().toBuffer()) : s.grayscale();
  s = s.normalise({ lower: 2, upper: 98 }).sharpen({ sigma: 1 });
  if (luot === "dao") s = s.negate(); const buf = await s.png({ compressionLevel: 1 }).toBuffer(), goc = luot === "xoay90" ? 90 : luot === "xoay270" ? 270 : luot === "xoay180" ? 180 : 0;
  return goc ? sharp(buf).rotate(goc).png({ compressionLevel: 1 }).toBuffer() : buf;
}
