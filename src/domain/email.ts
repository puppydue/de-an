/** Dựng lá thư từ các phần đã có. Email quảng cáo luôn có nhãn [QC], thông tin người gửi và cách từ chối ở cuối. */
import type { EmailContent } from "@/data/types";

export interface Sender { name: string; address: string; phone: string; email: string; site: string }
export const subjectOf = (title: string, marketing: boolean) => `${marketing ? "[QC] " : ""}${title.replace(/[\r\n]+/g, " ").trim()}`.slice(0, 150);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function renderEmail(c: EmailContent, s: Sender, marketing: boolean): { html: string; text: string } {
  const who = [s.name, s.address, s.phone && `Điện thoại ${s.phone}`, s.email && `Email ${s.email}`, s.site].filter(Boolean) as string[];
  // Nghị định 91/2020: thông tin người quảng cáo đứng ngay trước phần từ chối; phần từ chối ở cuối thư, có ít nhất ba cách.
  const ways = [`Bấm nút Ngừng nhận tin bên dưới${c.optOut ? "" : " (nếu có)"}.`, s.email ? `Trả lời thư này với chữ TU CHOI, hoặc gửi tới ${s.email}.` : "Trả lời thư này với chữ TU CHOI.", s.phone ? `Gọi ${s.phone}.` : ""].filter(Boolean);
  const right = `Bạn có quyền từ chối mọi tin quảng cáo từ ${s.name}, bất cứ lúc nào. Tin về đơn hàng của bạn vẫn được gửi.`;
  const text = [c.heading, "", ...c.lines, ...(c.button ? ["", `${c.button.label}: ${c.button.url}`] : []), ...(c.why ? ["", `Vì sao bạn nhận thư này: ${c.why}`] : []), "", "--", ...who,
    ...(marketing ? ["", right, ...ways, ...(c.optOut ? [`Ngừng nhận tin: ${c.optOut}`] : [])] : [])].join("\n");
  const p = (t: string, style = "") => `<p style="margin:0 0 14px;${style}">${esc(t)}</p>`, small = "font-size:14px;line-height:1.5;color:#5a665f;";
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.heading)}</title></head>
<body style="margin:0;background:#f6f7f5;color:#17201b;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e1e6e2;border-radius:14px">
<tr><td style="padding:20px 24px;font-size:18px;font-weight:bold;color:#11402a">${esc(s.name)}</td></tr>
${c.photo ? `<tr><td><img src="${esc(c.photo)}" alt="" width="560" style="display:block;width:100%;height:auto"></td></tr>` : ""}
<tr><td style="padding:24px"><h1 style="margin:0 0 14px;font-size:23px;line-height:1.25">${esc(c.heading)}</h1>${c.lines.map((l) => p(l)).join("")}
${c.button ? `<p style="margin:22px 0 6px"><a href="${esc(c.button.url)}" style="display:inline-block;background:#1d6b3f;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px">${esc(c.button.label)}</a></p>` : ""}</td></tr>
<tr><td style="padding:18px 24px;border-top:1px solid #e1e6e2;${small}">${c.why ? p(`Vì sao bạn nhận thư này: ${c.why}`) : ""}<p style="margin:0">${who.map(esc).join("<br>")}</p>
${marketing ? `<p style="margin:14px 0 6px">${esc(right)}</p><ol style="margin:0 0 14px;padding-left:20px">${ways.map((w) => `<li>${esc(w)}</li>`).join("")}</ol>${c.optOut ? `<p style="margin:0"><a href="${esc(c.optOut)}" style="color:#17201b;font-weight:bold">Ngừng nhận tin</a></p>` : ""}` : ""}</td></tr>
</table></td></tr></table></body></html>`;
  return { html, text };
}
/** Địa chỉ email đủ dùng để gửi. Chặn xuống dòng và nhiều địa chỉ trong một ô. */
export function cleanEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return e.length <= 200 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(e) && !e.includes("..") ? e : null;
}
/** Tên miền dành cho ví dụ: không bao giờ gửi thật. */
export const isExampleAddress = (e: string) => /@(.*\.)?(example\.(com|net|org)|test|invalid|localhost)$/.test(e);
