/** Hình đầu trang: những luống rau chạy về phía chân núi, trời sáng sớm. */
const ROWS = [["#3f9b3a", "#2b7a2d"], ["#a22c54", "#7c1d40"], ["#57ad48", "#347f35"], ["#2f8a48", "#1f6b36"]];
export function Hero({ className }: { className?: string }) {
  const n = 9, vx = 400, vy = 150;
  return (
    <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs><linearGradient id="troi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0dd" /><stop offset="1" stopColor="#fdf0b8" /></linearGradient></defs>
      <rect width="800" height="420" fill="url(#troi)" /><circle cx="585" cy="92" r="34" fill="#ffcb2e" />
      <path d="M0 150Q70 84 150 112T300 70Q360 58 420 106T560 118Q660 66 800 128V190H0Z" fill="#7fb3a0" /><path d="M0 162Q120 112 240 144T470 134T800 156V200H0Z" fill="#4d8f6d" />
      <rect y="152" width="800" height="268" fill="#6b4226" />
      {Array.from({ length: n }, (_, i) => {
        const x = -500 + (i * 1800) / (n - 1), w = 82, [c, d] = ROWS[i % 4];
        return (
          <g key={i}>
            <path d={`M${vx + (x - vx) * 0.02} ${vy + 3}L${x - w} 420H${x + w}Z`} fill={d} />
            {Array.from({ length: 11 }, (_, k) => {
              const t = 0.06 + (k / 10) ** 1.7 * 0.94, px = vx + (x - vx) * t, py = vy + 270 * t, s = t * 2.3;
              return <g key={k} transform={`translate(${px} ${py}) scale(${s})`}><path d="M0 0C-12-4-34-8-36-26C-20-27-6-16 0 0Z" fill={c} /><path d="M0 0C12-4 34-8 36-26C20-27 6-16 0 0Z" fill={d} /><path d="M0 0C-14-12-13-30 0-42C13-30 14-12 0 0Z" fill={c} /><path d="M0-4V-32" stroke="#e3efc9" strokeWidth="1.6" opacity=".7" /></g>;
            })}
          </g>
        );
      })}
    </svg>
  );
}
