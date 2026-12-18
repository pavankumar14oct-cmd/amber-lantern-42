'use client';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { call, get, patch, post } from '@/lib/api.client';
import { errorText } from '@/lib/errors';
import { COUNTRIES, COUNTRY_LABEL, dateFmt, LEVEL_LABEL, TYPE_LABEL } from '@/lib/format';
import { APP_NEXT, APP_STATUS, ENT_KINDS, LEAD_STATUS, type Employer, type Lead, type StaffJob, type StaffUser } from '@/lib/staff';
import { ENT_LABEL, FUNCS } from '@/lib/dash';
import { useToast } from '../Shell';

/** Shared mutation helper: runs the call, toasts the outcome, refreshes server data. */
function useAct() {
  const toast = useToast(); const router = useRouter(); const [busy, setBusy] = useState(false);
  async function run(fn: () => ReturnType<typeof call>, ok: string, after?: (d: any) => void) {
    setBusy(true); const r = await fn(); setBusy(false);
    if (!r.ok) { toast(issues(r.data) ?? errorText(r.error)); return false; }
    toast(ok); after ? after(r.data) : router.refresh(); return true;
  }
  return { busy, run };
}
const issues = (d: any): string | null => (d?.issues?.length ? 'Check: ' + d.issues.map((i: any) => i.path).join(', ') : null);

// ---------- leads ----------
export function LeadStatus({ id, status }: { id: string; status: string }) {
  const { busy, run } = useAct();
  return <select aria-label="Lead status" value={status} disabled={busy} onChange={(e) => run(() => patch(`/crm/leads/${id}/status`, { status: e.target.value }), 'Status updated')}>
    {Object.entries(LEAD_STATUS).map(([v, [l]]) => <option key={v} value={v}>{l}</option>)}
  </select>;
}

export function NoteForm({ id }: { id: string }) {
  const { busy, run } = useAct(); const [text, setText] = useState('');
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post(`/crm/leads/${id}/notes`, { text }), 'Note added')) setText(''); }}>
    <div className="fld"><label htmlFor="nt">Add a note</label><textarea id="nt" rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} /></div>
    <div><button className="btn btn-g btn-sm" disabled={busy || !text.trim()}>Save note</button></div>
  </form>;
}

/** Leads table; admins get row selection and bulk transfer. */
export function LeadsTable({ rows, admin, staff, locale }: { rows: Lead[]; admin: boolean; staff: StaffUser[]; locale: string }) {
  const [sel, setSel] = useState<string[]>([]); const [to, setTo] = useState(''); const { busy, run } = useAct();
  const all = rows.length > 0 && sel.length === rows.length;
  const tog = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  return <>
    {admin && <div className="toolbar" style={{ marginTop: 0 }}>
      <div className="fld"><label htmlFor="to">Assign {sel.length || ''} selected to</label><select id="to" value={to} onChange={(e) => setTo(e.target.value)}><option value="">Choose</option><option value="none">Unassigned</option>{staff.filter((s) => s.status === 'active').map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}</select></div>
      <button type="button" className="btn btn-o btn-sm" disabled={busy || !sel.length || !to} onClick={async () => { if (await run(() => post('/crm/leads/transfer', { leadIds: sel, toOwnerId: to === 'none' ? null : to }), 'Leads reassigned')) setSel([]); }}>Transfer</button>
    </div>}
    <div className="tbl-wrap"><table className="tbl"><thead><tr>
      {admin && <th><input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSel(all ? [] : rows.map((r) => r.id))} /></th>}
      <th>Name</th><th>Contact</th><th>Source</th><th>Status</th><th>Owner</th><th>Last activity</th></tr></thead><tbody>
      {rows.map((l) => { const st = LEAD_STATUS[l.status] ?? [l.status, '']; return <tr key={l.id}>
        {admin && <td><input type="checkbox" aria-label="Select lead" checked={sel.includes(l.id)} onChange={() => tog(l.id)} /></td>}
        <td><Link href={`/staff/leads/${l.id}`}><b>{l.name || 'No name'}</b></Link></td>
        <td dir="ltr" style={{ textAlign: 'start' }}>{l.email}{l.phone && <><br /><small className="muted">{l.phone}</small></>}</td>
        <td>{l.source.replace(/_/g, ' ')}</td><td><span className={`pill ${st[1]}`}>{st[0]}</span></td>
        <td>{l.ownerEmail ?? <span className="muted">Unassigned</span>}</td><td>{dateFmt(l.lastActivity ?? l.createdAt, locale)}</td>
      </tr>; })}
      {!rows.length && <tr><td colSpan={7} className="muted">No leads match.</td></tr>}
    </tbody></table></div>
  </>;
}

// ---------- applications ----------
export function AppTransition({ id, status }: { id: string; status: string }) {
  const { busy, run } = useAct(); const [to, setTo] = useState(''); const [note, setNote] = useState('');
  if (status === 'withdrawn' || status === 'hired' || status === 'rejected') return <p className="small muted">This application is closed.</p>;
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post(`/staff/applications/${id}/status`, { status: to, note: note.trim() || undefined }), 'Status updated')) { setTo(''); setNote(''); } }}>
    <div className="fld"><label htmlFor="ts">Move to</label><select id="ts" value={to} onChange={(e) => setTo(e.target.value)}><option value="">Choose</option>{APP_NEXT.filter((s) => s !== status).map((s) => <option key={s} value={s}>{APP_STATUS[s][0]}</option>)}</select></div>
    <div className="fld"><label htmlFor="tn">Note <em>(optional, the candidate sees status only)</em></label><textarea id="tn" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} /></div>
    <div><button className="btn btn-g btn-sm" disabled={busy || !to}>Update status</button></div>
  </form>;
}

export function CvButton({ appId }: { appId: string }) {
  const toast = useToast(); const [busy, setBusy] = useState(false);
  return <button type="button" className="btn btn-o btn-sm" disabled={busy} onClick={async () => {
    setBusy(true); const r = await get<{ url: string }>(`/staff/applications/${appId}/cv`); setBusy(false);
    if (!r.ok) { toast(errorText(r.error)); return; }
    window.open(r.data.url, '_blank', 'noopener');
  }}>Open CV</button>;
}

// ---------- jobs ----------
export function HeldReview({ id }: { id: string }) {
  const { busy, run } = useAct();
  return <span style={{ display: 'inline-flex', gap: 8 }}>
    <button type="button" className="btn btn-g btn-sm" disabled={busy} onClick={() => run(() => post(`/staff/jobs/${encodeURIComponent(id)}/review`, { decision: 'live' }), 'Published')}>Publish</button>
    <button type="button" className="btn btn-o btn-sm" disabled={busy} onClick={() => run(() => post(`/staff/jobs/${encodeURIComponent(id)}/review`, { decision: 'rejected' }), 'Rejected')}>Reject</button>
  </span>;
}

export function JobForm({ job, employers }: { job?: StaffJob; employers: Employer[] }) {
  const router = useRouter(); const toast = useToast(); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [f, setF] = useState({
    employerId: job?.employerId ?? employers[0]?.id ?? '', title: job?.title ?? '', titleAr: job?.titleAr ?? '', displayEmployer: job?.displayEmployer ?? '',
    city: job?.city ?? '', country: job?.country ?? 'AE', remote: job?.remote ?? false, level: job?.level ?? 'mid', func: job?.func ?? FUNCS[0], industry: job?.industry ?? '',
    employmentType: job?.employmentType ?? 'full-time', salaryMonthlyMin: job?.salaryMonthlyMin?.toString() ?? '', salaryMonthlyMax: job?.salaryMonthlyMax?.toString() ?? '', salaryCurrency: job?.salaryCurrency ?? 'AED',
    description: job?.description ?? '', descriptionAr: job?.descriptionAr ?? '', expiresAt: job?.expiresAt?.slice(0, 10) ?? '', status: job?.status ?? 'draft',
  });
  const s = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const n = (v: string) => (v.trim() ? v.trim() : null); const num = (v: string) => (v.trim() ? Number(v) : null);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const body: Record<string, unknown> = {
      title: f.title.trim(), titleAr: n(f.titleAr), displayEmployer: n(f.displayEmployer), city: n(f.city), country: f.country, remote: f.remote, level: f.level, func: f.func, industry: n(f.industry),
      employmentType: f.employmentType, salaryMonthlyMin: num(f.salaryMonthlyMin), salaryMonthlyMax: num(f.salaryMonthlyMax), salaryCurrency: n(f.salaryCurrency)?.toUpperCase() ?? null,
      description: f.description, descriptionAr: n(f.descriptionAr), status: f.status,
    };
    if (f.expiresAt) body.expiresAt = new Date(f.expiresAt + 'T23:59:59+04:00').toISOString();
    const r = job ? await patch(`/staff/jobs/${encodeURIComponent(job.id)}`, body) : await post('/staff/jobs', { ...body, employerId: f.employerId });
    setBusy(false);
    if (!r.ok) { setErr(issues(r.data) ?? errorText(r.error)); return; }
    toast(job ? 'Job saved' : 'Job created'); router.push('/staff/jobs'); router.refresh();
  }
  return <form className="stack" onSubmit={save} noValidate>
    {!job && <div className="fld"><label htmlFor="j0">Employer</label><select id="j0" value={f.employerId} onChange={s('employerId')}>{employers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>}
    <div className="two"><div className="fld"><label htmlFor="j1">Title</label><input id="j1" value={f.title} onChange={s('title')} maxLength={160} required /></div><div className="fld"><label htmlFor="j2">Title in Arabic <em>(optional)</em></label><input id="j2" dir="rtl" value={f.titleAr} onChange={s('titleAr')} maxLength={160} /></div></div>
    <div className="fld"><label htmlFor="j3">Employer name shown to candidates <em>(leave empty to use the employer, or write e.g. “Confidential, leading bank”)</em></label><input id="j3" value={f.displayEmployer} onChange={s('displayEmployer')} maxLength={120} /></div>
    <div className="two">
      <div className="fld"><label htmlFor="j4">Country</label><select id="j4" value={f.country} onChange={s('country')}>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</select></div>
      <div className="fld"><label htmlFor="j5">City</label><input id="j5" value={f.city} onChange={s('city')} maxLength={80} /></div>
    </div>
    <label className="small"><input type="checkbox" checked={f.remote} onChange={(e) => setF({ ...f, remote: e.target.checked })} /> Remote role</label>
    <div className="two">
      <div className="fld"><label htmlFor="j6">Level</label><select id="j6" value={f.level} onChange={s('level')}>{Object.entries(LEVEL_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div className="fld"><label htmlFor="j7">Function</label><select id="j7" value={f.func} onChange={s('func')}>{FUNCS.map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
    </div>
    <div className="two">
      <div className="fld"><label htmlFor="j8">Industry</label><input id="j8" value={f.industry} onChange={s('industry')} maxLength={60} /></div>
      <div className="fld"><label htmlFor="j9">Employment type</label><select id="j9" value={f.employmentType} onChange={s('employmentType')}>{Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
    </div>
    <div className="two">
      <div className="fld"><label htmlFor="j10">Monthly salary from</label><input id="j10" type="number" min={1} value={f.salaryMonthlyMin} onChange={s('salaryMonthlyMin')} /></div>
      <div className="fld"><label htmlFor="j11">Monthly salary to</label><input id="j11" type="number" min={1} value={f.salaryMonthlyMax} onChange={s('salaryMonthlyMax')} /></div>
    </div>
    <div className="two">
      <div className="fld"><label htmlFor="j12">Currency</label><input id="j12" value={f.salaryCurrency} onChange={s('salaryCurrency')} maxLength={3} /></div>
      <div className="fld"><label htmlFor="j13">Closes on <em>(default 60 days)</em></label><input id="j13" type="date" value={f.expiresAt} onChange={s('expiresAt')} /></div>
    </div>
    <div className="fld"><label htmlFor="j14">Description <em>(plain text; lines starting with “- ” become bullets)</em></label><textarea id="j14" rows={12} value={f.description} onChange={s('description')} /></div>
    <div className="fld"><label htmlFor="j15">Description in Arabic <em>(optional)</em></label><textarea id="j15" dir="rtl" rows={6} value={f.descriptionAr} onChange={s('descriptionAr')} /></div>
    <div className="fld"><label htmlFor="j16">Status</label><select id="j16" value={f.status} onChange={s('status')}><option value="draft">Draft (not visible)</option><option value="live">Live</option>{job && <option value="closed">Closed</option>}</select></div>
    {err && <p className="form-err" role="alert">{err}</p>}
    <div><button className="btn btn-g" disabled={busy}>{job ? 'Save job' : 'Create job'}</button></div>
  </form>;
}

// ---------- employers ----------
export function EmployerForm() {
  const { busy, run } = useAct(); const [f, setF] = useState({ name: '', industry: '', website: '', confidential: false });
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post('/admin/employers', { name: f.name.trim(), industry: f.industry.trim() || null, website: f.website.trim() || null, confidential: f.confidential }), 'Employer added')) setF({ name: '', industry: '', website: '', confidential: false }); }}>
    <div className="two"><div className="fld"><label htmlFor="e1">Name</label><input id="e1" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div><div className="fld"><label htmlFor="e2">Industry</label><input id="e2" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} /></div></div>
    <div className="fld"><label htmlFor="e3">Website <em>(optional)</em></label><input id="e3" dir="ltr" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} placeholder="https://" /></div>
    <label className="small"><input type="checkbox" checked={f.confidential} onChange={(e) => setF({ ...f, confidential: e.target.checked })} /> Confidential client (name hidden from candidates)</label>
    <div><button className="btn btn-g btn-sm" disabled={busy || f.name.trim().length < 2}>Add employer</button></div>
  </form>;
}

export function MemberForm({ employerId, staff }: { employerId: string; staff: StaffUser[] }) {
  const { busy, run } = useAct(); const [u, setU] = useState('');
  return <span style={{ display: 'inline-flex', gap: 6 }}>
    <select aria-label="Staff member" value={u} onChange={(e) => setU(e.target.value)}><option value="">Staff member</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}</select>
    <button type="button" className="linkish small" disabled={busy || !u} onClick={() => run(() => post(`/admin/employers/${employerId}/members`, { userId: u, add: true }), 'Added')}>Add</button>
    <button type="button" className="linkish small" disabled={busy || !u} onClick={() => run(() => post(`/admin/employers/${employerId}/members`, { userId: u, add: false }), 'Removed')}>Remove</button>
  </span>;
}

// ---------- admin: team ----------
export function StaffCreate() {
  const { busy, run } = useAct(); const [email, setEmail] = useState(''); const [role, setRole] = useState<'staff' | 'admin'>('staff');
  return <form className="toolbar" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post('/admin/staff', { email: email.trim(), role }), 'Team member added. They sign in with an email code.')) setEmail(''); }}>
    <div className="fld" style={{ flex: 1 }}><label htmlFor="s1">Work email</label><input id="s1" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
    <div className="fld"><label htmlFor="s2">Role</label><select id="s2" value={role} onChange={(e) => setRole(e.target.value as 'staff' | 'admin')}><option value="staff">Staff</option><option value="admin">Admin</option></select></div>
    <button className="btn btn-g btn-sm" disabled={busy || !email.includes('@')}>Add team member</button>
  </form>;
}
export function UserStatus({ id, status }: { id: string; status: string }) {
  const { busy, run } = useAct(); const lock = status === 'active';
  return <button type="button" className="linkish small" disabled={busy} onClick={() => run(() => post(`/admin/users/${id}/status`, { status: lock ? 'locked' : 'active' }), lock ? 'Account locked' : 'Account unlocked')}>{lock ? 'Lock' : 'Unlock'}</button>;
}

// ---------- admin: sources ----------
export function SourceActions({ id, approved }: { id: string; approved: boolean }) {
  const { busy, run } = useAct(); const enc = encodeURIComponent(id);
  return <span style={{ display: 'inline-flex', gap: 10 }}>
    <button type="button" className="linkish small" disabled={busy} onClick={() => run(() => post(`/admin/sources/${enc}/approval`, { approved: !approved }), approved ? 'Source paused' : 'Source approved')}>{approved ? 'Pause' : 'Approve'}</button>
    {approved && <button type="button" className="linkish small" disabled={busy} onClick={() => run(() => post(`/admin/sources/${enc}/run`), 'Run queued')}>Run now</button>}
  </span>;
}
export function SweepAgents() {
  const { busy, run } = useAct();
  return <button type="button" className="btn btn-o btn-sm" disabled={busy} onClick={() => run(() => post('/admin/agents/sweep'), 'Job agents queued')}>Run job agents now</button>;
}

// ---------- admin: agency ----------
export function AgencyImport() {
  const { busy, run } = useAct(); const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<{ imported: number; invalidCount: number; invalidRows: number[] } | null>(null);
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!file) return; const fd = new FormData(); fd.append('file', file); await run(() => call('POST', '/admin/agency-contacts/import', fd), 'Import finished', (d) => { setRes(d); setFile(null); }); }}>
    <div className="fld"><label htmlFor="ai">CSV or Excel file with columns agency, location, email</label><input id="ai" type="file" accept=".csv,.xlsx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
    <div><button className="btn btn-g btn-sm" disabled={busy || !file}>Import</button></div>
    {res && <p className="small">{res.imported} contacts imported or updated.{res.invalidCount ? ` ${res.invalidCount} skipped (check ` + 'row ' + res.invalidRows.slice(0, 10).join(', ') + ').' : ''} <a href="" onClick={(e) => { e.preventDefault(); location.reload(); }}>Refresh list</a></p>}
  </form>;
}
export function AgencyApprove({ id, approved }: { id: string; approved: boolean }) {
  const { busy, run } = useAct();
  return <button type="button" className="linkish small" disabled={busy} onClick={() => run(() => patch(`/admin/agency-contacts/${id}`, { approved: !approved }), approved ? 'Excluded' : 'Included')}>{approved ? 'Exclude' : 'Include'}</button>;
}

// ---------- admin: orders / entitlements ----------
export function InvoiceRetry({ orderId }: { orderId: string }) {
  const { busy, run } = useAct();
  return <button type="button" className="linkish small" disabled={busy} onClick={() => run(() => post(`/admin/invoices/${orderId}/retry`), 'Invoice retry queued')}>Retry</button>;
}
export function EntGrant({ userId }: { userId: string }) {
  const { busy, run } = useAct(); const [f, setF] = useState({ kind: 'resume_writing', quotaTotal: '', days: '', reason: '' });
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post('/admin/entitlements', { userId, kind: f.kind, quotaTotal: f.quotaTotal ? Number(f.quotaTotal) : null, days: f.days ? Number(f.days) : null, reason: f.reason.trim() }), 'Service granted')) setF({ ...f, reason: '' }); }}>
    <div className="fld"><label htmlFor="g1">Service</label><select id="g1" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{ENT_KINDS.map((k) => <option key={k} value={k}>{ENT_LABEL[k] ?? k}</option>)}</select></div>
    <div className="two"><div className="fld"><label htmlFor="g2">Uses <em>(empty = unlimited)</em></label><input id="g2" type="number" min={1} value={f.quotaTotal} onChange={(e) => setF({ ...f, quotaTotal: e.target.value })} /></div><div className="fld"><label htmlFor="g3">Days <em>(empty = no end)</em></label><input id="g3" type="number" min={1} value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></div></div>
    <div className="fld"><label htmlFor="g4">Reason (kept in the audit log)</label><input id="g4" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} maxLength={300} /></div>
    <div><button className="btn btn-g btn-sm" disabled={busy || f.reason.trim().length < 3}>Grant</button></div>
  </form>;
}
export function EntRevoke({ id }: { id: string }) {
  const { busy, run } = useAct(); const [reason, setReason] = useState(''); const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className="linkish small" onClick={() => setOpen(true)}>Revoke</button>;
  return <span style={{ display: 'inline-flex', gap: 6 }}><input aria-label="Reason" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} style={{ padding: '4px 8px', fontSize: 13 }} />
    <button type="button" className="linkish small" disabled={busy || reason.trim().length < 3} onClick={() => run(() => post(`/admin/entitlements/${id}/revoke`, { reason: reason.trim() }), 'Revoked')}>Confirm</button></span>;
}

