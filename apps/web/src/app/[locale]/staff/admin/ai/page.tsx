import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { StaffHead } from '@/components/staff/Head';

export const metadata = { title: 'AI usage' };
interface Usage { month: string; capUsd: number; spentUsd: number; rows: Record<string, string | number>[] }
export default async function Page({ params }: PageProps<'/[locale]/staff/admin/ai'>) {
  const { locale } = await params; setRequestLocale(locale);
  const u = await api<Usage>('/admin/ai/usage');
  const pct = u.capUsd ? Math.min(100, Math.round((u.spentUsd / u.capUsd) * 100)) : 0;
  const cols = u.rows[0] ? Object.keys(u.rows[0]) : [];
  return <>
    <StaffHead title="AI usage" />
    <div className="d-card"><div className="d-h"><h2>{u.month}</h2></div>
      <p><b style={{ fontSize: 28 }}>${u.spentUsd.toFixed(2)}</b> <span className="muted">of ${u.capUsd} monthly cap</span></p>
      <div style={{ height: 10, background: 'var(--soft)', borderRadius: 99, overflow: 'hidden', margin: '10px 0' }}><div style={{ width: `${pct}%`, height: '100%', background: pct > 85 ? '#B3261E' : 'var(--navy)' }} /></div>
      <p className="small muted">When the cap is reached, new AI requests are paused until next month. Change it with AI_MONTHLY_CAP_USD.</p>
    </div>
    {cols.length > 0 && <div className="tbl-wrap" style={{ marginTop: 18 }}><table className="tbl"><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{u.rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c])}</td>)}</tr>)}</tbody></table></div>}
  </>;
}
