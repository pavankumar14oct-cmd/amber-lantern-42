import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { dateFmt } from '@/lib/format';
import { StaffHead } from '@/components/staff/Head';
import { SourceActions, SweepAgents } from '@/components/staff/StaffClient';

export const metadata = { title: 'Job sources' };
interface Source { id: string; kind: string; employer: string; enabled: boolean; approvedBy: string | null; approvedAt: string | null; lastRun: { at: string; fetched: number; inserted: number; held: number; rejected: number; error: string | null; liveNow: number; failuresInARow: number } | null }
export default async function Page({ params }: PageProps<'/[locale]/staff/admin/sources'>) {
  const { locale } = await params; setRequestLocale(locale);
  const [rows, stats] = await Promise.all([api<Source[]>('/admin/sources'), api<Record<string, number>>('/admin/sources/stats')]);
  return <>
    <StaffHead title="Job sources"><SweepAgents /></StaffHead>
    <p className="small muted">Scraped jobs: {Object.entries(stats).map(([k, v]) => `${v} ${k}`).join(' · ') || 'none yet'}. A source only runs after an admin approves it.</p>
    <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><thead><tr><th>Source</th><th>Type</th><th>Last run</th><th>Live now</th><th>Health</th><th></th></tr></thead><tbody>
      {rows.map((s) => { const r = s.lastRun; const approved = !!s.approvedAt && s.enabled; return <tr key={s.id}>
        <td><b>{s.employer}</b><br /><small className="muted">{s.id}</small></td><td>{s.kind}</td>
        <td>{r ? <>{dateFmt(r.at, locale)}<br /><small className="muted">{r.fetched} fetched · {r.inserted} new · {r.held} held · {r.rejected} rejected</small></> : 'Never'}</td>
        <td>{r?.liveNow ?? 0}</td>
        <td>{!approved ? <span className="pill warn">Awaiting approval</span> : r?.error ? <span className="pill bad" title={r.error}>Failing ({r.failuresInARow})</span> : <span className="pill ok">OK</span>}</td>
        <td><SourceActions id={s.id} approved={approved} /></td></tr>; })}
      {!rows.length && <tr><td colSpan={6} className="muted">No sources configured. Sources are added in the pipeline config (packages/pipeline/sources).</td></tr>}
    </tbody></table></div>
  </>;
}
