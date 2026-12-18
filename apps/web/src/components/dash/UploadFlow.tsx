'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { get } from '@/lib/api.client';
import type { Profile } from '@/lib/dash';
import { band } from '@/lib/format';
import { reasonText, type DeckJob } from '@/lib/discover';
import { makeT } from '@/lib/t';
import { Mark, titleOf } from '../jobs';
import { Ck, Lock } from '../icons';
import { CvDrop, ProfileForm } from './DashClient';

const STEPS = ['Your CV', 'Roles you want', 'Your matches'];

/** Upload CV, inside the dashboard space: the steps on one white card, what happens with the CV beside it. */
export function UploadFlow({ profile, hasCv, next }: { profile: Profile; hasCv: boolean; next?: string }) {
  const locale = useLocale(); const t = makeT(locale); const router = useRouter();
  const [step, setStep] = useState(0); const [file, setFile] = useState<string | null>(null); const [matches, setMatches] = useState<DeckJob[] | null>(null);
  async function finish() {
    // The side menu lives in the layout, which keeps its old numbers until it is asked again.
    if (next) { router.push(next); router.refresh(); return; }
    setStep(2);
    setMatches((await get<DeckJob[]>('/me/recommendations?limit=3')).data ?? []);
  }
  return <section className="wrap d-g dx-up">
    <div className="d-main"><div className="d-card dx-up-c">
      <ol className="dx-upst" aria-label={t('Steps')}>
        {STEPS.map((s, i) => <li key={s} className={i < step ? 'past' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}><i className="num">{i < step ? <Ck /> : i + 1}</i><span>{t(s)}</span></li>)}
      </ol>

      {step === 0 && <div className="dx-up-b" key="cv">
        <div><h2>{t('Add your CV')}</h2><p className="small">{t('Upload it once. Every application you send uses it.')}</p></div>
        <CvDrop onUploaded={(r) => setFile(r.fileName)} />
        <div className="dx-up-foot">
          <span className="small"><Lock width={13} height={13} /> {t('Private. Never shared without your approval.')}</span>
          {hasCv && !file && <button type="button" className="linkish dx-up-skip" onClick={() => setStep(1)}>{t('Keep my current CV')}</button>}
          <button className="btn btn-g" type="button" disabled={!file} onClick={() => setStep(1)}>{t('Continue')} <span className="ar">{t('→')}</span></button>
        </div>
      </div>}

      {step === 1 && <div className="dx-up-b" key="roles">
        <div><h2>{t('What roles do you want?')}</h2><p className="small">{t('Your field, level and countries set the match score on every job.')}</p></div>
        <ProfileForm p={profile} compact onSaved={finish} />
      </div>}

      {step === 2 && <div className="dx-up-b" key="done">
        <div className="dx-up-done"><span className="ck"><Ck /></span><div><h2>{t('Your profile is in.')}</h2><p className="small">{t('A consultant will review it within 48 hours. These roles already match you.')}</p></div></div>
        <div className="dx-up-rec">
          {matches === null ? [0, 1, 2].map((i) => <div key={i} className="sk" style={{ height: 62, borderRadius: 12 }} />)
            : matches.length ? matches.map((j) => <Link key={j.id} className="d-rec" href={`/jobs/${encodeURIComponent(j.id)}`}><Mark j={j} t={t} /><div><b>{titleOf(j, locale)}<span className="pct num">{j.match}%</span></b><small>{j.employer} · {t(j.city ?? '')} · <span className="num">{band(j) ?? t('On request')}</span></small>{j.reasons[0] && <span className="why">{reasonText(j.reasons[0], t)}</span>}</div><span className="dx-up-go" aria-hidden="true">{t('View →')}</span></Link>)
            : <p className="small">{t('We’ll alert you as soon as a matching role opens.')}</p>}
        </div>
        <div className="dx-up-acts"><Link href="/dashboard/discover" className="btn btn-g">{t('Start discovering')}</Link><Link href="/dashboard" className="btn btn-o">{t('Go to my dashboard')}</Link></div>
      </div>}
    </div></div>

    <aside className="d-side">
      <section className="d-card dx-up-how">
        <h2>{t('What happens next')}</h2>
        <ol>
          <li><b>{t('Every job gets a match score')}</b><span>{t('We compare each role with your field, level and the countries you choose.')}</span></li>
          <li><b>{t('You swipe in Discover')}</b><span>{t('Right sends your CV to apply. Left passes.')}</span></li>
          <li><b>{t('Your matches get sharper')}</b><span>{t('Each swipe teaches your recommendations what you like.')}</span></li>
        </ol>
      </section>
      <section className="d-card dx-up-safe">
        <Lock width={18} height={18} />
        <div><b>{t('Your CV stays private')}</b><p className="small">{t('Only employers you apply to see it. Every file is scanned before it is stored.')}</p></div>
      </section>
    </aside>
  </section>;
}
