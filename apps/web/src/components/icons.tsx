import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const S = (d: React.ReactNode, sw = 1.8) => function Icon(p: P) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} aria-hidden="true" {...p}>{d}</svg>;
};
export const Ck = S(<path d="M5 12l4 4 10-10" />, 2.2);
export const Save = S(<path d="M6 3.5h12v17l-6-4-6 4z" />);
export const Lock = S(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>, 2);
export const Pin = (p: P) => S(<><path d="M12 21s-6-5.3-6-11a6 6 0 0112 0c0 5.7-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></>)({ width: 14, height: 14, ...p });
export const Shield = S(<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />);
export const Doc = S(<><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></>);
export const Li = S(<><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 014 0v4M12 10v7" /></>);
export const Mic = S(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></>);
export const Nav = S(<><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>);
export const Crown = S(<path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z" />);
export const Up = S(<path d="M12 16V4M7 9l5-5 5 5M5 20h14" />);
export const Mail = S(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>);
export const Phone = S(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />);
export const Globe = S(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" /></>);
export const X = (p: P) => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true" {...p}><path d="M3 3l10 10M13 3L3 13" /></svg>;
export const Search = S(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>, 2);
export const Eye = S(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
export const Bolt = S(<path d="M13 3L5 14h6l-1 7 8-11h-6z" />);
export const Bell = (p: P) => S(<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0" />)({ width: 15, height: 15, ...p });
export const Chevron = (p: P) => <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true" {...p}><path d="M2 3.5l3 3 3-3" /></svg>;
export const Burger = (p: P) => <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true" {...p}><path d="M3 6h14M3 10h14M3 14h14" /></svg>;
