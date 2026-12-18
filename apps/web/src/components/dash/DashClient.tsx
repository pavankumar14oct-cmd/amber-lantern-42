'use client';
import { useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { call, del, get, patch, post, put } from '@/lib/api.client';
import { COUNTRIES, COUNTRY_LABEL, dateFmt, LEVEL_LABEL } from '@/lib/format';
import { FUNCS, NOTICE, type Profile, type Resume } from '@/lib/dash';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { useToast } from '../Shell';
import { Doc, Up } from '../icons';

const useTT = () => { const locale = useLocale(); return { t: makeT(locale), locale }; };

export function WithdrawButton({ id }: { id: string }) {
  const { t } = useTT(); const toast = useToast(); const router = useRouter(); const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="linkish small" onClick={() => setSure(true)}>{t('Withdraw')}</button>;
  return <span className="small">{t('Withdraw this application?')} <button type="button" className="linkish" onClick={async () => { const r = await post(`/me/applications/${id}/withdraw`); toast(r.ok ? 'Application withdrawn' : errorText(r.error)); router.refresh(); }}>{t('Yes')}</button> · <button type="button" className="linkish" onClick={() => setSure(false)}>{t('No')}</button></span>;
}

export function Chips({ options, value, onChange, label }: { options: [string, string][]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  const { t } = useTT();
  return <div><h4 style={{ fontSize: 15, marginBottom: 10 }}>{t(label)}</h4><div className="multi">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={value.includes(v)} onClick={() => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}>{t(l)}</button>)}</div></div>;
}

export function ProfileForm({ p, onSaved, compact }: { p: Profile; onSaved?: () => void; compact?: boolean }) {
  const { t } = useTT(); const toast = useToast(); const router = useRouter();
  const [f, setF] = useState({ fullName: p.fullName ?? '', phone: p.phone ?? '', headline: p.headline ?? '', yearsExperience: p.yearsExperience?.toString() ?? '', level: p.level ?? '', func: p.func ?? '', currentCity: p.currentCity ?? '', noticePeriod: p.noticePeriod ?? '', linkedinUrl: p.linkedinUrl ?? '', targetCountries: p.targetCountries });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const s = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const n = (v: string) => (v.trim() ? v.trim() : null);
  async function save(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true); setErr('');
    const body: Record<string, unknown> = { fullName: f.fullName.trim(), phone: n(f.phone), headline: n(f.headline), yearsExperience: f.yearsExperience ? Number(f.yearsExperience) : null, level: f.level || null, func: f.func || null, noticePeriod: f.noticePeriod || null, targetCountries: f.targetCountries };
    if (!compact) Object.assign(body, { currentCity: n(f.currentCity), linkedinUrl: n(f.linkedinUrl) });
    const r = await patch('/me/profile', body); setBusy(false);
    if (!r.ok) { setErr(r.data?.issues ? t('Check the highlighted fields.') + ' ' + Object.keys(r.data.issues).join(', ') : t(errorText(r.error))); return; }
    // Upload CV shows its own done step, so no toast there.
    if (!compact) toast('Profile saved'); onSaved ? onSaved() : router.refresh();
  }
  return <form onSubmit={save} className="stack" noValidate>
    {!compact && <div className="two"><div className="fld"><label htmlFor="pf1">{t('Full name')}</label><input id="pf1" value={f.fullName} onChange={s('fullName')} autoComplete="name" /></div><div className="fld"><label htmlFor="pf2">{t('Phone')} <em>{t('(optional)')}</em></label><input id="pf2" type="tel" dir="ltr" value={f.phone} onChange={s('phone')} autoComplete="tel" placeholder="+971 50 123 4567" /></div></div>}
    {!compact && <div className="fld"><label htmlFor="pf3">{t('Headline')}</label><input id="pf3" value={f.headline} onChange={s('headline')} placeholder={t('e.g. Head of Finance, FP&A and IFRS')} maxLength={160} /></div>}
    <Chips label="Which function?" options={FUNCS.map((x) => [x, x])} value={f.func ? [f.func] : []} onChange={(v) => setF({ ...f, func: v.filter((x) => x !== f.func)[0] ?? '' })} />
    <Chips label="Where would you work?" options={COUNTRIES.map((c) => [c, COUNTRY_LABEL[c]])} value={f.targetCountries} onChange={(v) => setF({ ...f, targetCountries: v })} />
    <div className="two">
      <div className="fld"><label htmlFor="pf4">{t('Level')}</label><select id="pf4" value={f.level} onChange={s('level')}><option value="">{t('Choose')}</option>{Object.entries(LEVEL_LABEL).reverse().map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></div>
      <div className="fld"><label htmlFor="pf5">{t('Notice period')}</label><select id="pf5" value={f.noticePeriod} onChange={s('noticePeriod')}><option value="">{t('Choose')}</option>{NOTICE.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></div>
    </div>
    <div className="two">
      <div className="fld"><label htmlFor="pf6">{t('Years of experience')}</label><input id="pf6" type="number" min={0} max={60} value={f.yearsExperience} onChange={s('yearsExperience')} /></div>
      {!compact && <div className="fld"><label htmlFor="pf7">{t('Current city')}</label><input id="pf7" value={f.currentCity} onChange={s('currentCity')} /></div>}
    </div>
    {!compact && <div className="fld"><label htmlFor="pf8">{t('LinkedIn profile')} <em>{t('(optional)')}</em></label><input id="pf8" dir="ltr" value={f.linkedinUrl} onChange={s('linkedinUrl')} placeholder="https://www.linkedin.com/in/..." /></div>}
    {err && <p className="form-err" role="alert">{err}</p>}
    <div><button className="btn btn-g" disabled={busy}>{t(compact ? 'Finish' : 'Save profile')}</button></div>
  </form>;
}

/** Drag-and-drop CV upload (PDF or Word, 10 MB). The same box everywhere: it shows the upload, then a tick when the CV is in. */
export function CvDrop({ onUploaded }: { onUploaded: (r: Resume) => void }) {
  const { t } = useTT(); const toast = useToast(); const [over, setOver] = useState(false); const [busy, setBusy] = useState<string | null>(null); const [done, setDone] = useState<string | null>(null); const input = useRef<HTMLInputElement>(null);
  async function send(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast(errorText('file_too_large')); return; }
    setDone(null); setBusy(file.name); const fd = new FormData(); fd.append('file', file);
    const r = await call<Resume>('POST', '/me/resumes', fd); setBusy(null);
    if (input.current) input.current.value = '';
    if (!r.ok) { toast(errorText(r.error)); return; }
    setDone(r.data.fileName); onUploaded(r.data);
  }
  return <label className={`drop${over ? ' ov' : ''}${busy ? ' busy' : ''}${done ? ' ok' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files[0]); }}>
    {busy ? <><span className="drop-ic"><Doc /></span><b>{busy}</b><span className="small">{t('Uploading and scanning…')}</span><i className="drop-bar" aria-hidden="true"><i /></i></>
      : done ? <><span className="drop-tick" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" /><path d="M15 27l7.5 7.5L37 19" /></svg></span><b>{t('CV uploaded')}</b><span className="small">{done}</span><span className="small drop-again">{t('Drop another file to replace it')}</span></>
      : <><span className="drop-ic"><Up /></span><b>{t('Drop your CV here or browse')}</b><span className="small">{t('PDF or Word, up to 10 MB')}</span></>}
    <span className="dx-sr" role="status">{done ? t('CV uploaded') : ''}</span>
    <input ref={input} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => send(e.target.files?.[0])} />
  </label>;
}

export function CvManager({ initial, defaultId }: { initial: Resume[]; defaultId: string | null }) {
  const { t, locale } = useTT(); const toast = useToast(); const router = useRouter(); const [list, setList] = useState(initial); const [def, setDef] = useState(defaultId);
  const status = (r: Resume) => r.scanStatus === 'clean' ? <span className="pill ok">{t('Ready')}</span> : r.scanStatus === 'pending' ? <span className="pill warn">{t('Checking')}</span> : <span className="pill bad">{t('Rejected')}</span>;
  return <div className="stack">
    {/* First CV: the full Upload CV steps. After that, upload straight here. */}
    {list.length ? <CvDrop onUploaded={(r) => { setList([r, ...list]); if (!def) setDef(r.id); router.refresh(); }} />
      : <Link href="/upload-cv?next=/dashboard/profile" className="btn btn-g dx-upbtn"><Up width={18} height={18} /> {t('Upload your CV')}</Link>}
    {!list.length && <p className="small" style={{ textAlign: 'center' }}>{t('PDF or Word, up to 10 MB')}. {t('Every application uses it.')}</p>}
    {list.length > 0 && <div className="tbl-wrap"><table className="tbl"><thead><tr><th>{t('File')}</th><th>{t('Uploaded')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>
      {list.map((r) => <tr key={r.id}><td><b style={{ fontWeight: 500 }}>{r.fileName}</b>{def === r.id && <> <span className="pill">{t('Default')}</span></>}<br /><span className="small">{Math.round(r.bytes / 1024)} KB{!r.hasText && r.scanStatus === 'clean' ? ` · ${t('No readable text: AI tools cannot use this file')}` : ''}</span></td>
        <td>{dateFmt(r.createdAt, locale)}</td><td>{status(r)}</td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <button type="button" className="linkish" onClick={async () => { const x = await get<{ url: string }>(`/me/resumes/${r.id}/download`); if (x.ok) location.href = x.data.url; else toast(errorText(x.error)); }}>{t('Download')}</button>
          {def !== r.id && r.scanStatus === 'clean' && <> · <button type="button" className="linkish" onClick={async () => { const x = await patch('/me/profile', { defaultResumeId: r.id }); if (x.ok) { setDef(r.id); toast('Default CV updated'); } }}>{t('Make default')}</button></>}
          {' · '}<button type="button" className="linkish" onClick={async () => { if (!confirm(t('Delete this CV? It will no longer be attached to new applications.'))) return; const x = await del(`/me/resumes/${r.id}`); if (x.ok) { setList(list.filter((y) => y.id !== r.id)); toast('CV deleted'); router.refresh(); } else toast(errorText(x.error)); }}>{t('Delete')}</button>
        </td></tr>)}
    </tbody></table></div>}
  </div>;
}

const CONSENTS: [string, string, string][] = [
  ['ai_processing', 'AI CV tools', 'Allow your CV to be sent to our AI provider to tailor it, write summaries and draft cover emails. Nothing is used to train models.'],
  ['auto_apply', 'Career Navigator auto-apply', 'Allow your job agents to apply to matching roles on Khaleej Careers for you, with your default CV.'],
  ['agency_submission', 'Agency introductions', 'Allow us to email your CV to recruitment agencies in the locations you choose, when you start a campaign.'],
  ['marketing', 'News and offers', 'Occasional emails about new services and career events.'],
];
export function Consents({ initial }: { initial: Record<string, boolean> }) {
  const { t } = useTT(); const toast = useToast(); const [c, setC] = useState(initial);
  return <div className="stack">{CONSENTS.map(([k, title, d]) => <label key={k} className="opt" style={{ alignItems: 'flex-start', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
    <input type="checkbox" checked={!!c[k]} onChange={async (e) => { const on = e.target.checked; const r = await put(`/me/consents/${k}`, { granted: on }); if (r.ok) { setC(r.data); toast(on ? 'Permission granted' : 'Permission withdrawn'); } else toast(errorText(r.error)); }} />
    <span><b style={{ fontWeight: 500 }}>{t(title)}</b><br /><span className="small">{t(d)}</span></span></label>)}</div>;
}

export function LocalePref({ current }: { current: string }) {
  const { t } = useTT(); const toast = useToast();
  return <div className="fld" style={{ maxWidth: 260 }}><label htmlFor="lp">{t('Email language')}</label><select id="lp" defaultValue={current} onChange={async (e) => { const r = await patch('/me/profile', { locale: e.target.value }); toast(r.ok ? 'Saved' : errorText(r.error)); }}><option value="en">English</option><option value="ar">العربية</option></select></div>;
}
export { Link };
