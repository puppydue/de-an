/** Hình trang trí riêng của Chợ Luống: hàng luống chạy về chân trời, và hàng mầm. Chỉ để nhìn, máy đọc màn hình bỏ qua. */
const W = 1440, VX = 760, at = (bottomX: number, t: number) => VX + (bottomX - VX) * t;
/** Ruộng nhìn theo hàng, đáy cùng màu đất với phần nằm ngay dưới nó. */
export function Ruong({ className = "" }: { className?: string }) {
  const H = 200, rows = Array.from({ length: 13 }, (_, i) => VX + (i - 6) * 330), depth = [0.2, 0.29, 0.4, 0.54, 0.72, 0.94], y = (t: number) => 26 + (H - 26) * t ** 1.25;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={`block w-full ${className}`} aria-hidden="true">
      <defs><linearGradient id="dat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6d4a2f" /><stop offset="1" stopColor="#38230f" /></linearGradient>
        <linearGradient id="song" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#86603d" /><stop offset="1" stopColor="#54361c" /></linearGradient></defs>
      <path d={`M0 34C240 18 420 30 760 24S1240 34 1440 20V${H}H0Z`} fill="url(#dat)" />
      {rows.map((x) => <path key={x} d={`M${at(x - 82, 0.06)} 27L${x - 82} ${H}H${x + 82}L${at(x + 82, 0.06)} 27Z`} fill="url(#song)" />)}
      {depth.flatMap((t, d) => rows.map((x, i) => { const px = at(x, t); return px > -60 && px < W + 60 && <g key={`${d}-${i}`} transform={`translate(${px.toFixed(1)} ${y(t).toFixed(1)}) scale(${(t * 1.9).toFixed(2)})`}><g className="mam" style={{ animationDelay: `${(i * 37 + d * 90) % 600 + 500}ms` }}><Mam lua={(i + d) % 3} /></g></g>; }))}
    </svg>
  );
}
const LA = ["#7fb23c", "#94c447", "#63a03a"];
/** Một cây rau non, gốc ở (0,0). */
function Mam({ lua }: { lua: number }) {
  const c = LA[lua];
  return <><ellipse cx="0" cy="1" rx="15" ry="3" fill="#25160a" opacity=".45" /><path d="M0 0C-3-9-14-15-22-13-19-4-9 0 0 0Z" fill={c} /><path d="M0 0C3-10 13-17 23-15 20-5 10 1 0 0Z" fill={LA[(lua + 1) % 3]} /><path d="M0 0C-8-9-8-22 0-29 8-21 8-9 0 0Z" fill={c} /><path d="M0-1V-22M0-1C-6-7-12-10-17-11M0-1C6-8 12-12 18-13" stroke="#e8f3c4" strokeOpacity=".55" strokeWidth="1" fill="none" /></>;
}
/** Hàng rau ở mép trên chân trang; rê chuột vào thì đung đưa. */
export function HangRau({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 1440 74" preserveAspectRatio="xMidYMax slice" className={`hang-rau block h-14 w-full sm:h-[74px] ${className}`} aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <g key={i} transform={`translate(${i * 60 + (i % 3) * 7} 74) scale(${1.5 + ((i * 7) % 5) * 0.16})`}><g className="lay" style={{ animationDelay: `${-(i % 7) * 0.5}s` }}><Mam lua={i % 3} /></g></g>)}</svg>;
}
/** Đĩa hoặc tô nhìn từ trên xuống, cho món chưa có ảnh riêng. Rau trong đĩa là ảnh thật của loại rau đó. */
export function DiaMon({ crop, tags, className = "" }: { crop: string; tags: string[]; className?: string }) {
  const soup = tags.some((t) => t === "canh" || t === "lẩu");
  return (
    <span className={`dia-mon relative grid place-items-center overflow-clip ${className}`} aria-hidden="true">
      <span className="dia"><span className="dia-long"><span className="dia-rau" style={{ backgroundImage: `url("/_next/image?url=${encodeURIComponent(`/anh/${crop}.jpg`)}&w=640&q=75")` }} />{soup && <span className="dia-nuoc" />}</span></span>
      {!tags.includes("gỏi") && <span className="khoi"><i /><i /><i /></span>}
    </span>
  );
}
