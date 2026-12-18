'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { post } from '@/lib/api.client';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { BodyClass, useToast } from '../Shell';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
import { safeNext } from '@/lib/nav';

function Field({ id, label, error, children }: { id: string; label: React.ReactNode; error?: string | false; children: React.ReactNode }) {
  return <div className={`fld${error ? ' bad' : ''}`}><label htmlFor={id}>{label}</label>{children}{error && <div className="er">{error}</div>}</div>;
}

/** Six-digit email code step, shared by sign-up, sign-in (unverified or staff) and passwordless sign-in. */
function CodeStep({ challengeId, email, onDone, purpose }: { challengeId: string; email: string; onDone: (r: any) => void; purpose: string }) {
  const locale = useLocale(); const t = makeT(locale); const toast = useToast();
  const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [cid, setCid] = useState(challengeId);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!/^\d{6}$/.test(code)) { setErr(t('Enter the 6-digit code from the email.')); return; }
    setBusy(true); const r = await post('/auth/verify', { challengeId: cid, code }); setBusy(false);
    if (!r.ok) { setErr(t(errorText(r.error))); return; }
    onDone(r.data);
  }
  async function resend() {
    const r = await post('/auth/resend', { challengeId: cid, locale });
    if (r.ok) { if (r.data?.challengeId) setCid(r.data.challengeId); toast('We sent a new code.'); } else toast(errorText(r.error));
  }
  return <form onSubmit={submit} noValidate className="stack">
    <p className="small" style={{ fontSize: 15 }}>{t(purpose)} <b dir="ltr">{email}</b>. {t('It expires in 5 minutes.')}</p>
    <Field id="otp" label={t('Verification code')} error={err}><input id="otp" className="otp-in" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(''); }} autoFocus /></Field>
    <button className="btn btn-g" type="submit" disabled={busy}>{t('Verify and continue')}</button>
    <p className="small">{t('Did not get it? Check spam, or')} <button type="button" className="linkish" onClick={resend}>{t('send a new code')}</button>.</p>
  </form>;
}

export function AuthCard({ mode, next, google, error }: { mode: 'sign-in' | 'sign-up'; next?: string; google?: boolean; error?: string }) {
  const locale = useLocale(); const t = makeT(locale); const router = useRouter(); const up = mode === 'sign-up';
  const [f, setF] = useState({ fullName: '', email: '', password: '', terms: false });
  const [bad, setBad] = useState<Record<string, boolean>>({}); const [err, setErr] = useState(error ? t(errorText(error)) : ''); const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<{ challengeId: string; purpose: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function finish(data: any) {
    if (data?.otpRequired && data.challengeId) { setStep({ challengeId: data.challengeId, purpose: 'For staff accounts we also sent a sign-in code to' }); return; }
    const role = data?.user?.role;
    router.replace(safeNext(next, role && role !== 'seeker' ? '/staff' : up ? '/upload-cv' : '/dashboard'));
    router.refresh();
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const b = { fullName: up && f.fullName.trim().length < 2, email: !EMAIL.test(f.email.trim()), password: up ? f.password.length < 10 : !f.password, terms: up && !f.terms };
    setBad(b); if (Object.values(b).some(Boolean)) return;
    setBusy(true);
    const r = up ? await post('/auth/register', { fullName: f.fullName.trim(), email: f.email.trim(), password: f.password, locale, acceptTerms: true })
      : await post('/auth/login', { email: f.email.trim(), password: f.password });
    setBusy(false);
    if (!r.ok) { setErr(t(errorText(r.error))); return; }
    if (r.data?.challengeId && (up || r.data.verifyRequired)) { setStep({ challengeId: r.data.challengeId, purpose: 'We sent a 6-digit code to' }); return; }
    finish(r.data);
  }
  async function codeLogin() {
    if (!EMAIL.test(f.email.trim())) { setBad({ email: true }); return; }
    const r = await post('/auth/login/code', { email: f.email.trim(), locale });
    if (!r.ok) { setErr(t(errorText(r.error))); return; }
    setStep({ challengeId: r.data.challengeId, purpose: 'If there is an account for this email, we sent a sign-in code to' });
  }

  const googleHref = `/api/auth/google?locale=${locale}&next=${encodeURIComponent(safeNext(next, '/dashboard'))}`;
  const qs = next ? `?next=${encodeURIComponent(next)}` : '';
  // Like the best app sign-ins: choose a method first, then the email form slides in.
  const [stage, setStage] = useState<'choose' | 'email' | 'code'>(error || !google ? 'email' : 'choose');
  const [showPw, setShowPw] = useState(false);
  return <section className="au2">
    <BodyClass name="is-auth" />
    <AuthBackdrop t={t} />
    <Link href="/" className="au2-logo" aria-label={t('Khaleej Careers home')}><span className="lg-name" aria-hidden="true" /></Link>
    <div className="au2-col">
      <span className="au2-mark" aria-hidden />
      <h1 className="au2-h">{t(up ? 'Find your next role' : 'Welcome back')}<br /><em>{t(up ? 'Across the Gulf, matched to you' : 'Your matches are waiting')}</em></h1>
      {step ? <div className="au2-panel"><CodeStep challengeId={step.challengeId} email={f.email.trim()} purpose={step.purpose} onDone={finish} /></div>
        : stage === 'choose' ? <div className="au2-stack" key="choose">
          <a className="au2-btn light" href={googleHref}><GoogleG />{t('Continue with Google')}</a>
          <button type="button" className="au2-btn" onClick={() => setStage('email')}><MailIco />{t('Continue with Email')}</button>
          {!up && <button type="button" className="au2-btn" onClick={() => setStage('code')}><KeyIco />{t('Sign in with a one-time code')}</button>}
          <p className="au2-switch">{up ? <>{t('Already have an account?')} <Link href={`/sign-in${qs}`}>{t('Sign in')}</Link></> : <>{t('New to Khaleej Careers?')} <Link href={`/sign-up${qs}`}>{t('Create an account')}</Link></>}</p>
        </div>
        : stage === 'code' ? <div className="au2-stack" key="code">
          <p className="au2-switch">{t('We will email you a 6-digit code. No password needed.')}</p>
          <form className="au2-form" noValidate onSubmit={(e) => { e.preventDefault(); codeLogin(); }}>
            <PillField icon={<MailIco />} error={bad.email && t('Enter a valid email, like you@company.com')}><input id="s1" type="email" aria-label={t('Email')} placeholder={t('Enter your email')} autoComplete="email" dir="ltr" value={f.email} onChange={set('email')} autoFocus /></PillField>
            {err && <p className="au2-err" role="alert">{err}</p>}
            <button className="au2-btn primary" type="submit">{t('Send my code')}<Arrow /></button>
          </form>
          <button type="button" className="au2-btn ghost" onClick={() => { setErr(''); setStage(google ? 'choose' : 'email'); }}><Back />{t('Go back')}</button>
        </div>
        : <div className="au2-stack" key="email">
          <p className="au2-switch">{up ? <>{t('Already have an account?')} <Link href={`/sign-in${qs}`}>{t('Sign in')}</Link></> : <>{t('New to Khaleej Careers?')} <Link href={`/sign-up${qs}`}>{t('Create an account')}</Link></>}</p>
          <form onSubmit={submit} noValidate className="au2-form">
            {up && <PillField icon={<UserIco />} error={bad.fullName && t('Enter your name')}><input id="s0" aria-label={t('Full name')} placeholder={t('Enter your name')} autoComplete="name" value={f.fullName} onChange={set('fullName')} /></PillField>}
            <PillField icon={<MailIco />} error={bad.email && t('Enter a valid email, like you@company.com')}><input id="s1" type="email" aria-label={t('Email')} placeholder={t('Enter your email')} autoComplete="email" dir="ltr" value={f.email} onChange={set('email')} /></PillField>
            <PillField icon={<LockIco />} error={bad.password && t(up ? 'Use at least 10 characters for your password.' : 'Enter your password')}
              after={<button type="button" className="au2-eye" onClick={() => setShowPw(!showPw)} aria-label={t(showPw ? 'Hide password' : 'Show password')}><EyeIco off={!showPw} /></button>}>
              <input id="s2" type={showPw ? 'text' : 'password'} aria-label={t('Password')} placeholder={t('Enter your password')} autoComplete={up ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} /></PillField>
            {up && <label className={`au2-terms${bad.terms ? ' bad' : ''}`}><input type="checkbox" checked={f.terms} onChange={set('terms')} /><span>{t('I agree to the')} <Link href="/terms-of-use">{t('Terms of Use')}</Link> {t('and the')} <Link href="/privacy">{t('Privacy Policy')}</Link>.</span></label>}
            {err && <p className="au2-err" role="alert">{err}</p>}
            <button className="au2-btn primary" type="submit" disabled={busy}>{busy ? <span className="au-spin" aria-hidden /> : null}{t(up ? 'Get started' : 'Sign in')}<Arrow /></button>
          </form>
          {!up && <div className="au2-row"><button type="button" className="au2-link" onClick={codeLogin}>{t('Email me a sign-in code instead')}</button><Link className="au2-link" href="/forgot-password">{t('Forgot password?')}</Link></div>}
          {google && <button type="button" className="au2-btn ghost" onClick={() => { setErr(''); setStage('choose'); }}><Back />{t('Go back')}</button>}
        </div>}
      <p className="au2-fine">{t('By continuing, you agree to our')} <Link href="/terms-of-use">{t('Terms of Use')}</Link> {t('and')} <Link href="/privacy">{t('Privacy Policy')}</Link>.{!up && <><br />{t('Staff accounts always confirm sign-in with a code sent by email.')}</>}</p>
    </div>
  </section>;
}

function PillField({ icon, error, after, children }: { icon: React.ReactNode; error?: string | false; after?: React.ReactNode; children: React.ReactNode }) {
  return <div className={`au2-fld${error ? ' bad' : ''}`}><span className="au2-ico" aria-hidden>{icon}</span>{children}{after}{error && <div className="au2-fe">{error}</div>}</div>;
}
const sv = { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
export const MailIco = () => <svg {...sv}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>;
const UserIco = () => <svg {...sv}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
const LockIco = () => <svg {...sv}><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
const KeyIco = () => <svg {...sv}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9m-3 3 3 3" /></svg>;
const Arrow = () => <svg {...sv} className="au2-arr"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
const Back = () => <svg {...sv} className="au2-back"><path d="m15 6-6 6 6 6" /></svg>;
const EyeIco = ({ off }: { off: boolean }) => <svg {...sv}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M3 3l18 18" />}</svg>;

export function GoogleG() {
  return <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5z" /><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" /></svg>;
}

const ROLES: [string, string, string, string, number][] = [
  ['FR', 'Senior Finance Manager', 'Dubai', 'AED 35k–45k', 94], ['PH', 'Head of Operations', 'Doha', 'QAR 40k+', 88],
  ['GC', 'Procurement Specialist', 'Muscat', 'OMR 1.8k–2.4k', 91], ['SC', 'Merchant Onboarding Lead', 'Jeddah', 'SAR 18k–22k', 86],
  ['DM', 'Civil Engineer', 'Abu Dhabi', 'AED 22k–28k', 90], ['OA', 'Junior Data Analyst', 'Riyadh', 'SAR 9k–12k', 92],
  ['MA', 'HR Business Partner', 'Manama', 'BHD 1.5k–2k', 87], ['GE', 'Director, Operations', 'Kuwait City', 'KWD 2.5k+', 89],
  ['AR', 'Finance Manager', 'Dubai', 'AED 30k–38k', 93], ['MF', 'Junior Accountant', 'Sharjah', 'AED 7k–9k', 85],
  ['SA', 'Supply Chain Manager', 'Dammam', 'SAR 25k–32k', 88], ['EM', 'Marketing Manager', 'Dubai', 'AED 28k–35k', 90],
  ['QN', 'IT Project Manager', 'Doha', 'QAR 30k–38k', 87], ['RB', 'Relationship Manager', 'Riyadh', 'SAR 20k–26k', 91],
  ['HS', 'Hotel Operations Manager', 'Muscat', 'OMR 2k–2.6k', 86], ['KP', 'Petroleum Engineer', 'Kuwait City', 'KWD 3k+', 92],
  ['LC', 'Legal Counsel', 'Abu Dhabi', 'AED 40k–50k', 88], ['RN', 'Registered Nurse', 'Doha', 'QAR 14k–18k', 90],
  ['PD', 'Product Designer', 'Dubai', 'AED 24k–30k', 91], ['HE', 'HSE Manager', 'Dammam', 'SAR 22k–28k', 87],
  ['TL', 'Logistics Team Lead', 'Jebel Ali', 'AED 15k–19k', 89], ['CB', 'Credit Analyst', 'Kuwait City', 'KWD 1.6k–2k', 86],
  ['SE', 'Software Engineer', 'Riyadh', 'SAR 22k–30k', 93], ['AM', 'Account Manager', 'Manama', 'BHD 1.2k–1.6k', 88],
];
const CITY: Record<string, string> = { 'Kuwait City': 'Kuwait', Manama: 'Bahrain' };

// Two rings of job cards circle the sign-in text, each card turned so it faces the centre.
// The inner ring turns clockwise, the outer one (fainter, further out) the other way.
// The inner radius is set from the window so cards at the top and bottom are fully off the screen when they
// change role; r on each ring is its distance beyond the inner radius.
const RINGS = [{ n: 7, r: 0, dur: 170, dir: 1, off: 0 }, { n: 8, r: 210, dur: 240, dir: -1, off: 22 }];
const ZONE = 14; // degrees either side of straight up and straight down, where a card swaps to a new role

/**
 * Background of the auth screen: job cards on two slowly turning circles around the sign-in panel.
 * Each time a card passes the top or the bottom of its circle (where it is mostly off the screen) it fades
 * to a new role, so the circle keeps bringing in new jobs. Roles come from one queue: none shows twice at once.
 */
function AuthBackdrop({ t }: { t: (s: string) => string }) {
  const seq = useRef(0);
  const [roles, setRoles] = useState<number[][]>(() => { let k = 0; return RINGS.map((g) => Array.from({ length: g.n }, () => k++ % ROLES.length)); });
  const [fading, setFading] = useState<Record<string, boolean>>({});
  const [still, setStill] = useState(false);
  const [inner, setInner] = useState(540);
  useEffect(() => {
    const fit = () => setInner(Math.max(540, Math.round(window.innerHeight / 2 + 90)));
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, []);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setStill(true); return; }
    seq.current = RINGS.reduce((a, g) => a + g.n, 0);
    const t0 = performance.now(); const last: Record<string, string> = {}; const timers: ReturnType<typeof setTimeout>[] = [];
    const tick = setInterval(() => {
      const secs = (performance.now() - t0) / 1000;
      RINGS.forEach((g, i) => {
        for (let j = 0; j < g.n; j++) {
          const a = (((j * 360) / g.n + g.off + (g.dir * 360 * secs) / g.dur) % 360 + 360) % 360;
          const zone = a < ZONE || a > 360 - ZONE ? 'top' : Math.abs(a - 180) < ZONE ? 'bottom' : '';
          const key = `${i}-${j}`;
          if (!zone || last[key] === zone) continue;
          const first = last[key] === undefined; last[key] = zone;
          if (first && secs < 1) continue; // already in a zone when the page opened: keep its first role
          setFading((f) => ({ ...f, [key]: true }));
          timers.push(setTimeout(() => {
            setRoles((all) => {
              const shown = new Set(all.flat());
              let r = seq.current % ROLES.length; while (shown.has(r)) r = (r + 1) % ROLES.length; seq.current = r + 1;
              return all.map((list, x) => x !== i ? list : list.map((v, y) => (y === j ? r : v)));
            });
            setFading((f) => ({ ...f, [key]: false }));
          }, 450));
        }
      });
    }, 250);
    return () => { clearInterval(tick); timers.forEach(clearTimeout); };
  }, []);
  return <div className={`au2-bg${still ? ' still' : ''}`} aria-hidden>{RINGS.map((g, i) => <div key={i} className={`au2-ring r${i + 1}`}
    style={{ '--dur': `${g.dur}s` } as React.CSSProperties}>
    {roles[i].map((role, j) => { const [mk, title, city, pay, match] = ROLES[role];
      return <div key={j} className="au2-orb" style={{ '--a': `${(j * 360) / g.n + g.off}deg`, '--r': `${inner + g.r}px` } as React.CSSProperties}>
        <div className={`au2-oc${fading[`${i}-${j}`] ? ' swap' : ''}`}><span className="mk">{mk}</span><span className="tx"><b>{t(title)}</b><small>{t(CITY[city] ?? city)} · {pay}</small></span><em>{match}% {t('match')}</em></div>
      </div>; })}
  </div>)}</div>;
}

export function ForgotForm() {
  const locale = useLocale(); const t = makeT(locale); const router = useRouter(); const toast = useToast();
  const [email, setEmail] = useState(''); const [cid, setCid] = useState(''); const [code, setCode] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!EMAIL.test(email.trim())) { setErr(t('Enter a valid email, like you@company.com')); return; }
    setBusy(true); const r = await post('/auth/password/forgot', { email: email.trim(), locale }); setBusy(false);
    if (!r.ok) { setErr(t(errorText(r.error))); return; }
    setErr(''); setCid(r.data.challengeId);
  }
  async function reset(e: React.FormEvent) {
    e.preventDefault(); if (pw.length < 10) { setErr(t('Use at least 10 characters for your password.')); return; }
    setBusy(true); const r = await post('/auth/password/reset', { challengeId: cid, code, password: pw }); setBusy(false);
    if (!r.ok) { setErr(t(errorText(r.error))); return; }
    toast('Password changed. Sign in with your new password.'); router.replace('/sign-in');
  }
  return <section className="wrap auth-g">
    <div className="auth-l"><p className="kicker">{t('Account')}</p><h1>{t('Reset your password')}</h1><p className="lede">{t('We email you a 6-digit code. Enter it with your new password. Other signed-in devices are signed out.')}</p></div>
    <div className="formc auth-c">
      {!cid ? <form onSubmit={send} className="stack" noValidate>
        <div className={`fld${err ? ' bad' : ''}`}><label htmlFor="fe">{t('Email')}</label><input id="fe" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />{err && <div className="er">{err}</div>}</div>
        <button className="btn btn-g" disabled={busy}>{t('Send code')}</button>
        <p className="small"><Link href="/sign-in">{t('Back to sign in')}</Link></p>
      </form> : <form onSubmit={reset} className="stack" noValidate>
        <p className="small">{t('If there is an account for this email, we sent a code to')} <b dir="ltr">{email}</b>.</p>
        <div className="fld"><label htmlFor="rc">{t('Verification code')}</label><input id="rc" className="otp-in" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></div>
        <div className="fld"><label htmlFor="rp">{t('New password')}</label><input id="rp" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn btn-g" disabled={busy}>{t('Change password')}</button>
      </form>}
    </div>
  </section>;
}
