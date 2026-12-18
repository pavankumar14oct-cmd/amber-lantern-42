'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { del, patch, post } from '@/lib/api.client';
import { COUNTRIES, COUNTRY_LABEL, dateFmt, money } from '@/lib/format';
import type { Plan } from '@/lib/services';
import type { Resume } from '@/lib/dash';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { useToast } from '../Shell';
import { X } from '../icons';
import { BuyButton } from '../shop/Shop';
import { Chips } from './DashClient';
import { NavigatorVideo } from './NavigatorVideo';

export interface Agent { id: string; name: string; status: 'active' | 'paused'; countries: string[]; industry: string | null; roles: string[]; lastRunAt: string | null; runs: { id: string; startedAt: string; matched: number; applied: number; error: string | null }[] }
export interface Campaign { id: string; locations: string[]; status: string; createdAt: string; counts: Record<string, number> }

function AgentForm({ initial, onDone, onCancel }: { initial?: Agent; onDone: () => void; onCancel?: () => void }) {
  const t = makeT(useLocale()); const toast = useToast();
  const [name, setName] = useState(initial?.name ?? ''); const [roles, setRoles] = useState<string[]>(initial?.roles ?? []); const [role, setRole] = useState('');
  const [countries, setCountries] = useState<string[]>(initial?.countries ?? ['AE']); const [industry, setIndustry] = useState(initial?.industry ?? ''); const [busy, setBusy] = useState(false);
  const addRole = () => { const r = role.trim(); if (r.length >= 2 && roles.length < 8 && !roles.includes(r)) setRoles([...roles, r]); setRole(''); };
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!name.trim() || !roles.length || !countries.length) { toast('Add a name, at least one role and one country.'); return; }
    setBusy(true); const body = { name: name.trim(), roles, countries, industry: industry.trim() || null };
    const r = initial ? await patch(`/me/agents/${initial.id}`, body) : await post('/me/agents', body); setBusy(false);
    if (!r.ok) { toast(errorText(r.error)); return; }
    toast(initial ? 'Agent updated' : 'Agent created. It runs now and then every few hours.'); onDone();
  }
  return <form onSubmit={save} className="stack" noValidate>
    <div className="fld"><label htmlFor="ag-n">{t('Agent name')}</label><input id="ag-n" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Finance leadership, UAE and Qatar')} maxLength={80} /></div>
    <div className="fld"><label htmlFor="ag-r">{t('Roles')} <em>{t(`(${roles.length} of 8)`)}</em></label>
      <div style={{ display: 'flex', gap: 8 }}><input id="ag-r" value={role} onChange={(e) => setRole(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addRole(); } }} placeholder={t('e.g. Finance Manager')} maxLength={80} disabled={roles.length >= 8} /><button type="button" className="btn btn-o btn-sm" onClick={addRole} disabled={roles.length >= 8}>{t('Add')}</button></div>
      <div className="chips-on" style={{ marginTop: 8 }}>{roles.map((r) => <button key={r} type="button" className="chip-x" onClick={() => setRoles(roles.filter((x) => x !== r))}>{r}<i>×</i></button>)}</div></div>
    <Chips label="GCC locations" options={COUNTRIES.map((c) => [c, COUNTRY_LABEL[c]])} value={countries} onChange={setCountries} />
    <div className="fld"><label htmlFor="ag-i">{t('Industry')} <em>{t('(optional)')}</em></label><input id="ag-i" value={industry} onChange={(e) => setIndustry(e.target.value)} maxLength={60} /></div>
    <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-g" disabled={busy}>{t(initial ? 'Save agent' : 'Create agent')}</button>{onCancel && <button type="button" className="btn btn-o" onClick={onCancel}>{t('Cancel')}</button>}</div>
  </form>;
}

export function Agents({ agents, can, consent }: { agents: Agent[]; can: boolean; consent: boolean }) {
  const locale = useLocale(); const t = makeT(locale); const toast = useToast(); const router = useRouter();
  const [edit, setEdit] = useState<string | null>(null); const [creating, setCreating] = useState(agents.length === 0);
  const refresh = () => { setEdit(null); setCreating(false); router.refresh(); };
  if (!can) return <div className="d-card d-boost"><b>{t('Career Navigator is a paid service')}</b><p>{t('Job agents apply to matching roles on Khaleej Careers for you, for up to 8 roles across the GCC.')}</p><Link href="/solutions/career-navigator" className="btn btn-w btn-sm">{t('View Career Navigator')}</Link></div>;
  if (!consent) return <div className="d-card"><b>{t('Allow Career Navigator to apply for you')}</b><p className="small" style={{ margin: '8px 0 14px' }}>{t('Agents only apply with your permission. You can withdraw it at any time.')}</p><Link href="/dashboard/settings" className="btn btn-g btn-sm">{t('Open settings')}</Link></div>;
  return <div className="stack">
    {agents.map((a) => <div key={a.id} className="d-card">
      {edit === a.id ? <AgentForm initial={a} onDone={refresh} onCancel={() => setEdit(null)} /> : <>
        <div className="d-h"><h2>{a.name}</h2><span className={`pill ${a.status === 'active' ? 'ok' : 'warn'}`}>{t(a.status === 'active' ? 'Active' : 'Paused')}</span></div>
        <p className="small">{a.roles.join(' · ')}</p>
        <p className="small">{a.countries.map((c) => t(COUNTRY_LABEL[c])).join(', ')}{a.industry ? ` · ${a.industry}` : ''}</p>
        {a.runs[0] && <p className="small" style={{ marginTop: 8 }}>{t('Last run')} {dateFmt(a.runs[0].startedAt, locale)}: {a.runs[0].error ? t(errorText(a.runs[0].error)) : t(`${a.runs[0].matched} matched, ${a.runs[0].applied} applied`)}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-o btn-sm" onClick={async () => { const r = await patch(`/me/agents/${a.id}`, { status: a.status === 'active' ? 'paused' : 'active' }); if (!r.ok) toast(errorText(r.error)); refresh(); }}>{t(a.status === 'active' ? 'Pause' : 'Resume')}</button>
          <button type="button" className="btn btn-o btn-sm" onClick={() => setEdit(a.id)}>{t('Edit')}</button>
          <button type="button" className="btn btn-o btn-sm" onClick={async () => { if (!confirm(t('Delete this agent? Applications it already made stay.'))) return; await del(`/me/agents/${a.id}`); refresh(); }}><X width={12} height={12} /> {t('Delete')}</button>
        </div>
      </>}
    </div>)}
    {creating ? <div className="d-card"><div className="d-h"><h2>{t('New job agent')}</h2></div><AgentForm onDone={refresh} onCancel={agents.length ? () => setCreating(false) : undefined} /></div>
      : agents.length < 3 && <div><button type="button" className="btn btn-o" onClick={() => setCreating(true)}>{t('Add another agent')}</button></div>}
  </div>;
}

export function AgencyCampaign({ campaigns, locations, resumes, can, consent }: { campaigns: Campaign[]; locations: { location: string; agencies: number }[]; resumes: Resume[]; can: boolean; consent: boolean }) {
  const locale = useLocale(); const t = makeT(locale); const toast = useToast(); const router = useRouter();
  const ready = resumes.filter((r) => r.scanStatus === 'clean');
  const [sel, setSel] = useState<string[]>([]); const [cv, setCv] = useState(ready[0]?.id ?? ''); const [busy, setBusy] = useState(false);
  const total = locations.filter((l) => sel.includes(l.location)).reduce((n, l) => n + l.agencies, 0);
  return <div className="stack">
    {campaigns.map((c) => <div key={c.id} className="d-mini" style={{ display: 'block' }}><b>{c.locations.join(', ')}</b><small>{dateFmt(c.createdAt, locale)} · {Object.entries(c.counts).map(([k, n]) => `${n} ${t(k)}`).join(' · ')}</small></div>)}
    {!can ? <p className="small">{t('Included with Career Navigator and Leadership Aid.')}</p>
      : !consent ? <p className="small">{t('Allow agency introductions in')} <Link href="/dashboard/settings">{t('Settings')}</Link> {t('to start.')}</p>
      : !ready.length ? <p className="small"><Link href="/dashboard/profile">{t('Upload a CV')}</Link> {t('to start.')}</p>
      : <>
        <p className="small">{t('Choose where you want to work. We email a short introduction with a 7-day link to your CV to each recruitment agency there. Agencies can unsubscribe at any time.')}</p>
        <Chips label="Locations" options={locations.map((l) => [l.location, `${l.location} (${l.agencies})`])} value={sel} onChange={setSel} />
        <div className="fld"><label htmlFor="ag-cv">{t('CV to send')}</label><select id="ag-cv" value={cv} onChange={(e) => setCv(e.target.value)}>{ready.map((r) => <option key={r.id} value={r.id}>{r.fileName}</option>)}</select></div>
        <div><button type="button" className="btn btn-g" disabled={!sel.length || busy} onClick={async () => {
          if (!confirm(t(`Send your CV to ${total} agencies? This can only be done once per service.`))) return;
          setBusy(true); const r = await post('/me/agency-campaigns', { resumeId: cv, locations: sel }); setBusy(false);
          if (!r.ok) { toast(errorText(r.error)); return; } toast('Introductions are on their way.'); router.refresh();
        }}>{t(`Send to ${total} agencies`)}</button></div>
      </>}
  </div>;
}

/** Without the service: a short video of what it does beside what it costs. With it: the agents on one side, agency introductions on the other. */
export function NavigatorView({ agents, campaigns, locations, resumes, plan, canAgents, canAgency, autoApply, agency }: { agents: Agent[]; campaigns: Campaign[]; locations: { location: string; agencies: number }[]; resumes: Resume[]; plan: Plan | null; canAgents: boolean; canAgency: boolean; autoApply: boolean; agency: boolean }) {
  const locale = useLocale(); const t = makeT(locale);
  if (!canAgents && !canAgency && !agents.length && !campaigns.length) {
    const days = plan?.grants?.find((g) => g.kind === 'career_navigator')?.days, quota = plan?.grants?.find((g) => g.kind === 'ai_cv_tailoring')?.quota;
    const lines = ['Job agents apply to matching roles on Khaleej Careers for you, for up to 8 roles across the GCC.', 'We introduce you to recruitment agencies where you want to work, with a link to your CV.', quota ? `${quota} tailored CVs` : '', days ? `Active for ${days} days` : ''].filter(Boolean);
    return <div className="dx-nvo">
      <section className="d-card"><h2>{t('See how it works')}</h2><NavigatorVideo /></section>
      <section className="d-card dx-nvb"><h2>{t('Career Navigator')}</h2>{plan && <div className="dx-price num">{money(plan.priceMinor, plan.currency, locale)}</div>}
        <ul>{lines.map((l) => <li key={l}>{t(l)}</li>)}</ul>
        {plan && <BuyButton plan={plan.code} label="Buy now" className="btn btn-g" signedIn isSeeker />}
        <Link href="/solutions/career-navigator" className="dx-link">{t('Full details')}</Link>
        <p className="small">{t('Nothing is sent without your permission. You can stop at any time.')}</p></section>
    </div>;
  }
  return <div className="dx-nv">
    <section><h2>{t('Job agents')}</h2><Agents agents={agents} can={canAgents} consent={autoApply} /></section>
    <section><h2>{t('Agency introductions')}</h2><div className="d-card"><AgencyCampaign campaigns={campaigns} locations={locations} resumes={resumes} can={canAgency} consent={agency} /></div></section>
    <details className="d-card dx-how"><summary>{t('See how it works')}</summary><NavigatorVideo /></details>
  </div>;
}
