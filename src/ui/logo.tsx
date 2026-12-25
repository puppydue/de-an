export const Logo = ({ light }: { light?: boolean }) => (
  <span className={`logo-chu flex items-center gap-2 max-sm:gap-1.5 font-dau text-2xl max-sm:text-[21px] font-extrabold tracking-[-.02em] whitespace-nowrap ${light ? "text-white" : "text-la-dam"}`}>
    <svg viewBox="0 0 24 24" className="logo-la size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21v-9M12 12C12 7.500 8.500 5 4 5c0 4.500 3 7 8 7ZM12 15c0-4 3-6.500 8-6.500 0 4.500-3 6.500-8 6.500Z" /></svg>Chợ Luống
  </span>
);
