/** Hình bốn loại rau, vẽ bằng SVG: thân, lá, mặt tối và gân sáng. */
const LEAF = "M0 0C-15-9-17-30 0-46C17-30 15-9 0 0Z", ROUND = "M0 0C-24-6-24-34 0-42C24-34 24-6 0 0Z", SPEAR = "M0 0C-8-12-9-34 0-54C9-34 8-12 0 0Z";
const KIND: Record<string, { leaf: string; main: string; dark: string; stem: string; vein: string; set: [number, number, number, number][] }> = {
  "cai-ngot": { leaf: LEAF, main: "#3f9b3a", dark: "#2b7a2d", stem: "#cfe6a0", vein: "#a9d483", set: [[38, 62, -34, 1], [82, 62, 34, 1], [49, 52, -14, 1.12], [71, 52, 14, 1.12], [60, 50, 0, 1.2]] },
  "rau-muong": { leaf: SPEAR, main: "#4fa547", dark: "#347f35", stem: "#8fc26a", vein: "#b6dd93", set: [[30, 60, -50, 0.85], [90, 60, 50, 0.85], [44, 50, -26, 1], [76, 50, 26, 1], [60, 46, 0, 0.85]] },
  "mong-toi": { leaf: ROUND, main: "#2f8a48", dark: "#1f6b36", stem: "#a65a6a", vein: "#83c48c", set: [[34, 66, -44, 0.9], [86, 66, 44, 0.9], [46, 48, -16, 1], [74, 48, 16, 1], [60, 42, 0, 0.9]] },
  "rau-den": { leaf: LEAF, main: "#a22c54", dark: "#7c1d40", stem: "#d4517a", vein: "#e892ad", set: [[36, 64, -40, 0.95], [84, 64, 40, 0.95], [48, 50, -16, 1.05], [72, 50, 16, 1.05], [60, 46, 0, 1.1]] },
};
export function CropArt({ id, className }: { id: string; className?: string }) {
  const k = KIND[id] ?? KIND["cai-ngot"];
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <ellipse cx="60" cy="111" rx="34" ry="5" fill="#0a3f24" opacity=".16" />
      {k.set.map(([x, y], i) => <path key={i} d={`M60 108C${60 + (x - 60) * 0.3} 92 ${x} ${y + 24} ${x} ${y}`} stroke={k.stem} strokeWidth={id === "cai-ngot" ? 8 : 5} fill="none" strokeLinecap="round" />)}
      {k.set.map(([x, y, r, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
          <path d={k.leaf} fill={k.main} /><path d={k.leaf} fill={k.dark} style={{ clipPath: "inset(0 0 0 50%)" }} />
          <path d="M0 0V-34M0-12L-7-19M0-12L7-19M0-22L-6-28M0-22L6-28" stroke={k.vein} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d="M46 96Q60 102 74 96L72 104Q60 109 48 104Z" fill="#ffcb2e" /><path d="M60 99.500L74 96L72 104Q66 107 60 107Z" fill="#dba400" />
    </svg>
  );
}
/** Một luống rau: mầm lớn dần từ trái sang phải tới ngày hái. */
export function Furrow({ progress, color = "#3f9b3a" }: { progress: number; color?: string }) {
  const n = 12, on = Math.round(progress * n);
  return (
    <svg viewBox="0 0 240 40" className="block h-auto w-full" role="img" aria-label={`Rau đã lớn khoảng ${Math.round(progress * 100)} phần trăm`}>
      <path d="M0 40V33Q10 27 20 33T40 33T60 33T80 33T100 33T120 33T140 33T160 33T180 33T200 33T220 33T240 33V40Z" fill="#6b4226" />
      {Array.from({ length: n }, (_, i) => {
        const s = 0.35 + (i / (n - 1)) * 0.65;
        return i < on
          ? <g key={i} transform={`translate(${10 + i * 20} 32) scale(${s})`} fill={color}><path d="M0 0C-3-10-14-14-13-24C-4-22 0-12 0 0Z" /><path d="M0 0C3-10 14-14 13-24C4-22 0-12 0 0Z" opacity=".8" /><path d="M0 0C-5-12-4-22 0-30C4-22 5-12 0 0Z" /></g>
          : <circle key={i} cx={10 + i * 20} cy="29" r="2" fill="#a98362" />;
      })}
    </svg>
  );
}
