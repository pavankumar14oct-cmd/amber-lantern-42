import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';

export function StaffHead({ title, back, children }: { title: string; back?: [string, string]; children?: ReactNode }) {
  return <div style={{ marginBottom: 18 }}>
    {back && <div className="crumb" style={{ marginBottom: 8 }}><Link href={back[0]}>{back[1]}</Link><span>/</span><span>{title}</span></div>}
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 12, flexWrap: 'wrap' }}><h1 style={{ fontSize: 'clamp(26px,3vw,34px)' }}>{title}</h1>{children}</div>
  </div>;
}
export function Pill({ v }: { v: [string, string] }) { return <span className={`pill ${v[1]}`}>{v[0]}</span>; }
