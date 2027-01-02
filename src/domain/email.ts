/** Dựng lá thư từ các phần đã có. Email quảng cáo luôn có nhãn [QC], thông tin người gửi và cách từ chối ở cuối. */
import type { EmailContent } from "@/data/types";

export interface Sender { name: string; address: string; phone: string; email: string; site: string }
export const subjectOf = (title: string, marketing: boolean) => `${marketing ? "[QC] " : ""}${title.replace(/[\r\n]+/g, " ").trim()}`.slice(0, 150);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Ảnh trong thư: xem trước thì lấy từ web, gửi đi thì lấy ảnh đính kèm (cid), nên web chưa lên mạng khách vẫn thấy ảnh. */
export const anhWeb = (id: string) => `/anh-thu/${id}`;
const tep = (id: string) => (/\.\w+$/.test(id) ? id : `${id}.jpg`);
/** Những ảnh một lá thư cần, để đính kèm khi gửi. */
export function photosOf(c: EmailContent): string[] { return [...new Set(["logo.png", "soi-lat.png", ...[c.photo, ...(c.items ?? []).map((i) => i.photo), ...(c.cards ?? []).map((i) => i.photo)].filter((x): x is string => !!x && !/^https?:/.test(x)).map(tep)])]; }
const MAU = { nen: "#f4f5f1", chu: "#1f1b1d", mo: "#5c5a59", vien: "#e3e5de", la: "#157a3c", den: "#a3174f", non: "#e6f2dc" }, DAU = "Georgia,'Times New Roman',serif", CHU = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function renderEmail(c: EmailContent, s: Sender, marketing: boolean, anh: (id: string) => string = anhWeb): { html: string; text: string } {
  const who = [s.name, s.address, s.phone && `Điện thoại ${s.phone}`, s.email && `Email ${s.email}`, s.site].filter(Boolean) as string[], src = (id: string) => esc(/^https?:/.test(id) ? id : anh(tep(id)));
  // Nghị định 91/2020: thông tin người quảng cáo đứng ngay trước phần từ chối; phần từ chối ở cuối thư, có ít nhất ba cách.
  const ways = [`Bấm nút Ngừng nhận tin bên dưới${c.optOut ? "" : " (nếu có)"}.`, s.email ? `Trả lời thư này với chữ TU CHOI, hoặc gửi tới ${s.email}.` : "Trả lời thư này với chữ TU CHOI.", s.phone ? `Gọi ${s.phone}.` : ""].filter(Boolean);
  const right = `Bạn có quyền từ chối mọi tin quảng cáo từ ${s.name}, bất cứ lúc nào. Tin về đơn hàng của bạn vẫn được gửi.`, now = c.steps?.names[c.steps.at];
  const text = [c.heading, "", ...c.lines, ...(now ? ["", `Đơn đang ở bước: ${now}`] : []), ...(c.facts?.length ? ["", ...c.facts.map(([k, v]) => `${k}: ${v}`)] : []), ...(c.items?.length ? ["", ...c.items.map((i) => `- ${i.name}, ${i.note}: ${i.price}`), ...(c.totals ?? []).map(([k, v]) => `${k}: ${v}`)] : []), ...(c.cards?.length ? ["", ...(c.cardsTitle ? [c.cardsTitle] : []), ...c.cards.map((i) => `- ${i.name}, ${i.price}. ${i.note}`)] : []), ...(c.button ? ["", `${c.button.label}: ${c.button.url}`] : []), ...(c.foot ? ["", c.foot] : []), ...(c.why ? ["", `Vì sao bạn nhận thư này: ${c.why}`] : []), "", "--", ...who,
    ...(marketing ? ["", right, ...ways, ...(c.optOut ? [`Ngừng nhận tin: ${c.optOut}`] : [])] : [])].join("\n");
  const bang = (x: string, style = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${style}">${x}</table>`, khoi = (x: string, style = "") => `<tr><td class="le" style="padding:0 32px 24px;${style}">${x}</td></tr>`;
  const steps = c.steps ? khoi(bang(`<tr>${c.steps.names.map((n, i) => `<td width="${Math.floor(100 / c.steps!.names.length)}%" valign="top" style="padding:0 4px 0 0"><div style="height:5px;border-radius:3px;font-size:0;line-height:0;background:${i <= c.steps!.at ? MAU.den : MAU.vien}">&nbsp;</div><div class="buoc" style="padding-top:8px;font-size:13px;line-height:1.3;color:${i === c.steps!.at ? MAU.chu : MAU.mo};font-weight:${i === c.steps!.at ? 600 : 400}">${esc(n)}</div></td>`).join("")}</tr>`)) : "";
  const facts = c.facts?.length ? khoi(bang(c.facts.map(([k, v], i) => `<tr><td style="padding:10px 16px;font-size:15px;color:${MAU.mo};${i ? `border-top:1px solid ${MAU.vien}` : ""}">${esc(k)}</td><td align="right" style="padding:10px 16px;font-size:15px;font-weight:600;color:${MAU.chu};${i ? `border-top:1px solid ${MAU.vien}` : ""}">${esc(v)}</td></tr>`).join(""), `background:${MAU.nen};border-radius:10px`)) : "";
  const items = c.items?.length ? khoi(bang(`${c.items.map((i) => `<tr><td width="64" style="padding:10px 0;border-bottom:1px solid ${MAU.vien}">${i.photo ? `<img src="${src(i.photo)}" alt="" width="52" height="52" style="display:block;width:52px;height:52px;border-radius:8px;object-fit:cover">` : ""}</td><td style="padding:10px 0;border-bottom:1px solid ${MAU.vien};font-size:16px;color:${MAU.chu}"><b style="font-weight:600">${esc(i.name)}</b><br><span style="font-size:14px;color:${MAU.mo}">${esc(i.note)}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid ${MAU.vien};font-size:16px;white-space:nowrap;color:${MAU.chu}">${esc(i.price)}</td></tr>`).join("")}${(c.totals ?? []).map(([k, v], i, a) => { const cuoi = i === a.length - 1; return `<tr><td colspan="2" style="padding:${cuoi ? "12px 0 0" : "10px 0 0"};font-size:${cuoi ? 18 : 15}px;color:${cuoi ? MAU.chu : MAU.mo};font-weight:${cuoi ? 600 : 400}">${esc(k)}</td><td align="right" style="padding:${cuoi ? "12px 0 0" : "10px 0 0"};font-size:${cuoi ? 18 : 15}px;color:${MAU.chu};font-weight:${cuoi ? 600 : 400};white-space:nowrap">${esc(v)}</td></tr>`; }).join("")}`)) : "";
  const the = (i: NonNullable<EmailContent["cards"]>[number]) => `<td class="cot" width="50%" valign="top" style="padding:0 8px 16px"><a href="${esc(i.url)}" style="display:block;text-decoration:none;color:${MAU.chu}">${i.photo ? `<img src="${src(i.photo)}" alt="${esc(i.name)}" width="260" style="display:block;width:100%;height:auto;border-radius:10px">` : ""}<span style="display:block;padding-top:10px;font-size:17px;font-weight:600">${esc(i.name)}</span><span style="display:block;font-size:16px;color:${MAU.la};font-weight:600">${esc(i.price)}</span><span style="display:block;font-size:14px;color:${MAU.mo}">${esc(i.note)}</span></a></td>`;
  const doi = <T,>(l: T[]) => Array.from({ length: Math.ceil(l.length / 2) }, (_, i) => l.slice(i * 2, i * 2 + 2));
  const cards = c.cards?.length ? `<tr><td class="le2" style="padding:0 24px 8px">${c.cardsTitle ? `<h2 style="margin:0 8px 14px;font:600 19px/1.3 ${DAU};color:${MAU.chu}">${esc(c.cardsTitle)}</h2>` : ""}${bang(doi(c.cards).map((l) => `<tr>${l.map(the).join("")}${l.length < 2 ? '<td class="cot" width="50%"></td>' : ""}</tr>`).join(""))}</td></tr>` : "";
  const nut = c.button ? khoi(`<table role="presentation" class="nut" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${MAU.la}" style="border-radius:10px"><a href="${esc(c.button.url)}" style="display:block;padding:15px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${esc(c.button.label)}</a></td></tr></table>${c.foot ? `<p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:${MAU.mo}">${esc(c.foot)}</p>` : ""}`) : "";
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(c.heading)}</title>
<style>@media (max-width:560px){.le{padding-left:20px!important;padding-right:20px!important}.le2{padding-left:12px!important;padding-right:12px!important}.nut{width:100%!important}.ngoai{padding:0!important}.to{border-radius:0!important}.tua{font-size:25px!important}.buoc{font-size:11.5px!important}}</style></head>
<body style="margin:0;padding:0;background:${MAU.nen};color:${MAU.chu};font-family:${CHU};font-size:16px;line-height:1.6">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preview ?? c.lines[0] ?? c.heading)}${"&#8199;&#65279;".repeat(40)}</div>
${bang(`<tr><td class="ngoai" align="center" style="padding:32px 12px">
<table role="presentation" class="to" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td class="le" style="padding:22px 32px 18px"><img src="${src("logo.png")}" alt="${esc(s.name)}" width="128" style="display:block;width:128px;height:auto;border:0;font:600 20px ${DAU};color:#14592f"></td></tr>
<tr><td style="font-size:0;line-height:0"><img src="${src("soi-lat.png")}" alt="" width="600" height="6" style="display:block;width:100%;height:6px"></td></tr>
${c.photo ? `<tr><td style="font-size:0;line-height:0"><img src="${src(c.photo)}" alt="" width="600" style="display:block;width:100%;height:auto"></td></tr>` : ""}
<tr><td class="le" style="padding:32px 32px 20px"><h1 class="tua" style="margin:0 0 12px;font:600 29px/1.22 ${DAU};letter-spacing:-.01em;color:${MAU.chu}">${esc(c.heading)}</h1>${c.lines.map((l) => `<p style="margin:0 0 10px;color:#3a3638">${esc(l)}</p>`).join("")}</td></tr>
${steps}${facts}${items}${cards}${nut}
<tr><td class="le" style="padding:22px 32px 28px;background:#fafbf8;border-top:1px solid ${MAU.vien};font-size:14px;line-height:1.55;color:${MAU.mo}">${c.why ? `<p style="margin:0 0 12px">Vì sao bạn nhận thư này: ${esc(c.why)}</p>` : ""}<p style="margin:0">${who.map(esc).join("<br>")}</p>
${marketing ? `<p style="margin:14px 0 6px">${esc(right)}</p><ol style="margin:0 0 14px;padding-left:20px">${ways.map((w) => `<li>${esc(w)}</li>`).join("")}</ol>${c.optOut ? `<p style="margin:0"><a href="${esc(c.optOut)}" style="color:${MAU.chu};font-weight:600">Ngừng nhận tin</a></p>` : ""}` : ""}</td></tr>
</table></td></tr>`, `background:${MAU.nen}`)}</body></html>`;
  return { html, text };
}
/** Địa chỉ email đủ dùng để gửi. Chặn xuống dòng và nhiều địa chỉ trong một ô. */
export function cleanEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return e.length <= 200 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(e) && !e.includes("..") ? e : null;
}
/** Tên miền dành cho ví dụ: không bao giờ gửi thật. */
export const isExampleAddress = (e: string) => /@(.*\.)?(example\.(com|net|org)|test|invalid|localhost)$/.test(e);
