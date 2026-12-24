import QRCode from "qrcode";
export async function Qr({ text, label, className = "size-56" }: { text: string; label: string; className?: string }) {
  const svg = await QRCode.toString(text, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#0a3f24", light: "#ffffff" } });
  return <div role="img" aria-label={label} className={`${className} [&_svg]:size-full`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
export const siteUrl = () => (process.env.DIA_CHI_WEB || "http://localhost:3000").replace(/\/$/, "");
