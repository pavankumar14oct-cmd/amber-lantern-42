'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { post } from '@/lib/api.client';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { Ck } from './icons';

const TOPICS = ['A job I saw', 'Choosing a service', 'Leadership Aid', 'Hiring with Khaleej Careers', 'A complaint', 'Something else'];
export function ContactForm({ topic }: { topic?: string }) {
  const t = makeT(useLocale());
  const [f, setF] = useState({ name: '', email: '', phone: '', topic: TOPICS.includes(topic ?? '') ? topic! : TOPICS[0], message: '', website: '' });
  const [bad, setBad] = useState<Record<string, boolean>>({}); const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'); const [err, setErr] = useState('');
  const s = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const b = { name: f.name.trim().length < 2, email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()), message: f.message.trim().length < 5 };
    setBad(b); if (Object.values(b).some(Boolean)) return;
    setState('busy'); const r = await post('/contact', { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() || undefined, topic: f.topic, message: f.message.trim(), ...(f.website ? { website: f.website } : {}) });
    if (!r.ok) { setState('idle'); setErr(t(errorText(r.error))); return; }
    setState('done');
  }
  return <form className="formc" onSubmit={submit} noValidate>
    <div className="two"><div className={`fld${bad.name ? ' bad' : ''}`}><label htmlFor="c1">{t('Name')}</label><input id="c1" autoComplete="name" value={f.name} onChange={s('name')} /><div className="er">{t('Enter your name')}</div></div>
      <div className={`fld${bad.email ? ' bad' : ''}`}><label htmlFor="c2">{t('Email')}</label><input id="c2" type="email" dir="ltr" autoComplete="email" value={f.email} onChange={s('email')} /><div className="er">{t('Enter a valid email')}</div></div></div>
    <div className="fld"><label htmlFor="c3">{t('Phone')} <em>{t('(optional)')}</em></label><input id="c3" type="tel" dir="ltr" autoComplete="tel" value={f.phone} onChange={s('phone')} /></div>
    <div className="fld"><label htmlFor="c4">{t('How can we help?')}</label><select id="c4" value={f.topic} onChange={s('topic')}>{TOPICS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></div>
    <div className={`fld${bad.message ? ' bad' : ''}`}><label htmlFor="c5">{t('Message')}</label><textarea id="c5" value={f.message} onChange={s('message')} /><div className="er">{t('Write a short message')}</div></div>
    <input type="text" name="website" value={f.website} onChange={s('website')} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', clipPath: 'inset(50%)', pointerEvents: 'none' }} />
    {err && <p className="form-err">{err}</p>}
    <button className="btn btn-g" type="submit" disabled={state !== 'idle'}>{t('Send message')}</button>
    {state === 'done' && <div className="concierge"><span className="av"><Ck width={16} height={16} /></span><span>{t('Message sent. We’ll reply within one working day.')}</span></div>}
  </form>;
}
