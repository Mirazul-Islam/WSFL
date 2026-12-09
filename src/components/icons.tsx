type P = { className?: string; size?: number };
const base = (size = 18) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

export const InstagramIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
);
export const FacebookIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" /></svg>
);
export const TiktokIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M14.5 2.5v13a4.5 4.5 0 1 1-4.5-4.5" /><path d="M14.5 2.5c.5 3.1 2.7 5.2 6 5.4" /></svg>
);
export const WhatsappIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z" /></svg>
);
export const MailIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);
export const ArrowIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const TrophyIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a4 4 0 0 1-4 4M7 5H4v2a4 4 0 0 0 4 4" /></svg>
);
export const BallIcon = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="m12 7 4 3-1.5 4.5h-5L8 10z" /><path d="M12 3v4M16 10l4.5-1.5M14.5 14.5l2.5 4M9.5 14.5 7 18.5M8 10 3.5 8.5" /></svg>
);
export const CardIcon = ({ color, size = 14 }: { color: "yellow" | "red"; size?: number }) => (
  <span className="inline-block rounded-[2px] shadow-sm" style={{ width: size * 0.72, height: size, background: color === "yellow" ? "#FACC15" : "#EF4444" }} />
);
