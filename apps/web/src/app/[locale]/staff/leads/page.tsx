import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe } from '@/lib/api.server';
import { LEAD_STATUS, type Lead, type StaffUser } from '@/lib/staff';
import { StaffHead } from '@/components/staff/Head';
import { LeadsTable } from '@/components/staff/StaffClient';

export const metadata = { title: 'Leads' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/leads'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const status = one('status'), q = one('q'), unassigned = one('unassigned'), owner = one('owner'), page = Math.max(1, Number(one('page')) || 1);
  const qs = new URLSearchParams(Object.entries({ status, q, unassigned, owner, page: String(page) }).filter(([, v]) => v));
  const me = await getMe(); const admin = me?.role === 'admin';
  const [res, staff] = await Promise.all([api<{ items: Lead[]; total: number; page: number }>(`/crm/leads?${qs}`), admin ? api<StaffUser[]>('/admin/staff') : Promise.resolve([] as StaffUser[])]);
  const pages = Math.max(1, Math.ceil(res.total / 50));
  const href = (p: number) => { const u = new URLSearchParams(qs); u.set('page', String(p)); return `/staff/leads?${u}`; };
  const exp = new URLSearchParams(Object.entries({ status, owner }).filter(([, v]) => v));
  return <>
    <StaffHead title="Leads">{admin && <a className="btn btn-o btn-sm" href={`/api/crm/export.xlsx?${exp}`}>Export to Excel</a>}</StaffHead>
    <form className="toolbar" action="/staff/leads">
      <div className="fld"><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} placeholder="Name, email or phone" /></div>
      <div className="fld"><label htmlFor="st">Status</label><select id="st" name="status" defaultValue={status}><option value="">All</option>{Object.entries(LEAD_STATUS).map(([v, [l]]) => <option key={v} value={v}>{l}</option>)}</select></div>
      {admin && <div className="fld"><label htmlFor="ow">Owner</label><select id="ow" name="owner" defaultValue={owner}><option value="">Anyone</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}</select></div>}
      <label className="small" style={{ paddingBottom: 12 }}><input type="checkbox" name="unassigned" value="true" defaultChecked={unassigned === 'true'} /> Unassigned only</label>
      <button className="btn btn-g btn-sm">Filter</button>
    </form>
    <p className="small muted">{res.total} {res.total === 1 ? 'lead' : 'leads'}</p>
    <LeadsTable rows={res.items} admin={admin} staff={staff} locale={locale} />
    {pages > 1 && <div className="pager" style={{ display: 'flex', gap: 6, marginTop: 16 }}>{Array.from({ length: Math.min(pages, 20) }, (_, i) => i + 1).map((p) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{p}</Link>)}</div>}
  </>;
}
