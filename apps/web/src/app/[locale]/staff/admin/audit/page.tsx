import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { StaffHead } from '@/components/staff/Head';

export const metadata = { title: 'Audit log' };
interface Row { id: number; actorId: string | null; action: string; entity: string; entityId: string | null; meta: Record<string, unknown>; ip: string | null; createdAt: string }
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/admin/audit'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const qs = new URLSearchParams(['entity', 'entityId', 'actorId'].flatMap((k) => (typeof sp[k] === 'string' && sp[k] ? [[k, sp[k] as string]] : [])));
  const [rows, staff] = await Promise.all([api<Row[]>(`/admin/audit?${qs}`), api<{ id: string; email: string }[]>('/admin/staff')]);
  const who = new Map(staff.map((s) => [s.id, s.email]));
  const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' });
  return <>
    <StaffHead title="Audit log" />
    <form className="toolbar" action="/staff/admin/audit">
      <div className="fld"><label htmlFor="en">Entity</label><input id="en" name="entity" defaultValue={(sp.entity as string) ?? ''} placeholder="lead, user, order…" /></div>
      <div className="fld"><label htmlFor="ac">Person</label><select id="ac" name="actorId" defaultValue={(sp.actorId as string) ?? ''}><option value="">Anyone</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}</select></div>
      <button className="btn btn-g btn-sm">Filter</button>
    </form>
    <div className="tbl-wrap"><table className="tbl"><thead><tr><th>When (Gulf time)</th><th>Who</th><th>Action</th><th>On</th><th>Details</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{fmt.format(new Date(r.createdAt))}</td><td>{r.actorId ? who.get(r.actorId) ?? 'Candidate' : 'System'}</td><td>{r.action}</td><td>{r.entity}{r.entityId ? <><br /><small className="muted">{r.entityId.slice(0, 12)}</small></> : ''}</td><td style={{ maxWidth: 340, wordBreak: "break-word" }}><small>{Object.keys(r.meta ?? {}).length ? JSON.stringify(r.meta) : ''}{r.ip ? ` · ${r.ip}` : ''}</small></td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="muted">Nothing logged.</td></tr>}
    </tbody></table></div>
  </>;
}
