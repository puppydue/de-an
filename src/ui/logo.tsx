export const Logo = ({ light }: { light?: boolean }) => (
  <span className={`flex items-center gap-2 text-xl font-bold tracking-tight whitespace-nowrap ${light ? "text-white" : "text-la-dam"}`}>
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21v-9M12 12C12 7.500 8.500 5 4 5c0 4.500 3 7 8 7ZM12 15c0-4 3-6.500 8-6.500 0 4.500-3 6.500-8 6.500Z" /></svg>Chợ Luống
  </span>
);
