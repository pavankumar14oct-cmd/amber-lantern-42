'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SERVICES } from '@/lib/services';
import { makeT } from '@/lib/t';
import { Ck } from '../icons';

export function Finder({ prices }: { prices: string[] }) {
  const t = makeT(useLocale()); const [x, setX] = useState(2); const [g, setG] = useState(3);
  let s = g; if (g === 4 || (x === 3 && g !== 2)) s = 4; const S = SERVICES[s];
  return <div className="finder rv"><div><p className="kicker">{t('Not sure which one?')}</p><h2 className="h2" style={{ fontSize: 'clamp(26px,3vw,36px)' }}>{t('Two questions, one recommendation.')}</h2>
    <div className="fq" style={{ marginTop: 24 }}>
      <div><h4>{t('Your experience')}</h4><div className="opts">{['0–4 yrs', '4–8 yrs', '8–15 yrs', '15+ yrs'].map((v, i) => <button key={v} type="button" aria-pressed={i === x} onClick={() => setX(i)}>{t(v)}</button>)}</div></div>
      <div><h4>{t('What do you need most?')}</h4><div className="opts">{['A stronger CV', 'To be found on LinkedIn', 'To prepare for an interview', 'Access to hidden roles', 'A complete senior move'].map((v, i) => <button key={v} type="button" aria-pressed={i === g} onClick={() => setG(i)}>{t(v)}</button>)}</div></div>
    </div></div>
    <div><div className="rec"><span className="tag gr">{t('Recommended for you')}</span><h3>{t(S.n)}</h3><p className="small" style={{ fontSize: 15 }}>{t(S.sub)}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '4px 0 0', display: 'grid', gap: 8, fontSize: 14.5 }}>{S.inc.slice(0, 3).map((i) => <li key={i} style={{ display: 'flex', gap: 10 }}><span style={{ color: 'var(--green-t)', width: 16, flex: 'none', marginTop: 3 }}><Ck /></span>{t(i)}</li>)}</ul>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 12, flexWrap: 'wrap' }}><b className="num" style={{ fontSize: 26 }}>{prices[s]}</b><Link href={`/solutions/${S.id}`} className="btn btn-g">{t(`View ${S.n}`)} {t('→')}</Link></div></div></div>
  </div>;
}
