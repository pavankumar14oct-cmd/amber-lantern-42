import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { api, ApiError, getMe } from '@/lib/api.server';
import { COUNTRY_LABEL, dateFmt, LEVEL_LABEL, money } from '@/lib/format';
import { ENT_LABEL, NOTICE } from '@/lib/dash';
import { APP_STATUS, pill } from '@/lib/staff';
import { Pill, StaffHead } from '@/components/staff/Head';
import { EntGrant, EntRevoke, LeadStatus, NoteForm } from '@/components/staff/StaffClient';

export const metadata = { title: 'Lead' };
interface LeadDetail {
  id: string; userId: string | null; emailNorm: string; phoneNorm: string | null; name: string | null; source: string; status: string; ownerId: string | null; createdAt: string;
  profile: { headline: string | null; yearsExperience: number | null; level: string | null; funcs: string[]; currentCity: string | null; targetCountries: string[]; noticePeriod: string | null; linkedinUrl: string | null } | null;
  activities: { id: number; kind: string; actorId: string | null; body: Record<string, any>; createdAt: string }[];
  assignmentHistory: { id: number; fromOwner?: string | null; toOwner?: string | null; createdAt: string }[];
  applications: { id: string; status: string; via: string; createdAt: string; title: string; employer: string }[];
  orders: { id: string; status: string; totalMinor: number; currency: string; createdAt: string }[];
  entitlements: { id: string; kind: string; status: string; quotaTotal: number | null; quotaUsed: number; expiresAt: string | null }[];
}
function describe(a: LeadDetail['activities'][number]) {
  const b = a.body ?? {};
  switch (a.kind) {
    case 'note': return b.text;
    case 'application': return `Applied to ${b.title ?? 'a job'}${b.via === 'agent' ? ' (by job agent)' : b.via === 'swipe' ? ' (swipe)' : ''}`;
    case 'status_change': return `Status ${b.from ?? ''} → ${b.to ?? ''}`;
    case 'purchase': case 'order_paid': return `Paid order${b.total ? ' ' + b.total : ''}`;
    default: return Object.keys(b).length ? Object.entries(b).filter(([, v]) => typeof v !== 'object').map(([k, v]) => `${k}: ${v}`).join(' · ') : '';
  }
}
export default async function Page({ params }: PageProps<'/[locale]/staff/leads/[id]'>) {
  const { locale, id } = await params; setRequestLocale(locale);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const l = await api<LeadDetail>(`/crm/leads/${id}`).catch((e) => { if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound(); throw e; });
  const me = await getMe(); const p = l.profile;
  return <>
    <StaffHead title={l.name || l.emailNorm} back={['/staff/leads', 'Leads']}><LeadStatus id={l.id} status={l.status} /></StaffHead>
    <div className="d-g" style={{ gridTemplateColumns: 'minmax(0,1fr) 320px', display: 'grid', gap: 18 }}>
      <div className="stack">
        <div className="d-card"><div className="d-h"><h2>Notes and activity</h2></div>
          <NoteForm id={l.id} />
          <ul style={{ listStyle: 'none', padding: 0, margin: '18px 0 0', display: 'grid', gap: 12 }}>
            {l.activities.map((a) => <li key={a.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}><small className="muted">{dateFmt(a.createdAt, locale)} · {a.kind.replace(/_/g, ' ')}</small><div style={{ whiteSpace: 'pre-wrap' }}>{describe(a)}</div></li>)}
          </ul>
        </div>
        <div className="d-card"><div className="d-h"><h2>Applications</h2></div>
          {l.applications.length ? <div className="tbl-wrap"><table className="tbl"><tbody>{l.applications.map((a) => <tr key={a.id}><td><Link href={`/staff/applications/${a.id}`}>{a.title}</Link><br /><small className="muted">{a.employer}</small></td><td>{a.via === 'agent' ? 'Job agent' : a.via === 'swipe' ? 'Swipe' : 'Candidate'}</td><td><Pill v={pill(APP_STATUS, a.status)} /></td><td>{dateFmt(a.createdAt, locale)}</td></tr>)}</tbody></table></div> : <p className="small muted">No applications.</p>}
        </div>
        <div className="d-card"><div className="d-h"><h2>Orders</h2></div>
          {l.orders.length ? <div className="tbl-wrap"><table className="tbl"><tbody>{l.orders.map((o) => <tr key={o.id}><td>{o.id.slice(0, 8).toUpperCase()}</td><td>{money(o.totalMinor, o.currency, locale)}</td><td>{o.status}</td><td>{dateFmt(o.createdAt, locale)}</td></tr>)}</tbody></table></div> : <p className="small muted">No orders.</p>}
        </div>
      </div>
      <aside className="stack">
        <div className="d-card"><div className="d-h"><h2>Contact</h2></div>
          <dl className="kv"><dt>Email</dt><dd dir="ltr" style={{ wordBreak: 'break-all' }}><a href={`mailto:${l.emailNorm}`}>{l.emailNorm}</a></dd>
            {l.phoneNorm && <><dt>Phone</dt><dd dir="ltr"><a href={`tel:${l.phoneNorm}`}>{l.phoneNorm}</a></dd></>}
            <dt>Source</dt><dd>{l.source.replace(/_/g, ' ')}</dd><dt>Since</dt><dd>{dateFmt(l.createdAt, locale)}</dd></dl>
        </div>
        {p && <div className="d-card"><div className="d-h"><h2>Profile</h2></div>
          <dl className="kv">
            {p.headline && <><dt>Headline</dt><dd>{p.headline}</dd></>}
            {p.funcs.length > 0 && <><dt>Job areas</dt><dd>{p.funcs.join(', ')}</dd></>}
            {p.level && <><dt>Level</dt><dd>{LEVEL_LABEL[p.level]}</dd></>}
            {p.yearsExperience != null && <><dt>Experience</dt><dd>{p.yearsExperience} years</dd></>}
            {p.currentCity && <><dt>City</dt><dd>{p.currentCity}</dd></>}
            {p.targetCountries.length > 0 && <><dt>Targets</dt><dd>{p.targetCountries.map((c) => COUNTRY_LABEL[c] ?? c).join(', ')}</dd></>}
            {p.noticePeriod && <><dt>Notice</dt><dd>{NOTICE.find(([v]) => v === p.noticePeriod)?.[1] ?? p.noticePeriod}</dd></>}
            {p.linkedinUrl && <><dt>LinkedIn</dt><dd><a href={p.linkedinUrl} target="_blank" rel="noopener noreferrer">Profile</a></dd></>}
          </dl>
        </div>}
        <div className="d-card"><div className="d-h"><h2>Services</h2></div>
          {l.entitlements.length ? <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>{l.entitlements.map((e) => <li key={e.id}><b>{ENT_LABEL[e.kind] ?? e.kind}</b> <small className="muted">{e.status}{e.quotaTotal != null ? ` · ${e.quotaTotal - e.quotaUsed} of ${e.quotaTotal} left` : ''}{e.expiresAt ? ` · until ${dateFmt(e.expiresAt, locale)}` : ''}</small> {me?.role === 'admin' && e.status === 'active' && <EntRevoke id={e.id} />}</li>)}</ul> : <p className="small muted">None.</p>}
          {me?.role === 'admin' && l.userId && <details style={{ marginTop: 12 }}><summary className="small">Grant a service</summary><div style={{ marginTop: 10 }}><EntGrant userId={l.userId} /></div></details>}
        </div>
      </aside>
    </div>
  </>;
}
