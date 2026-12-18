import { Link } from '@/i18n/navigation';
import { EMPLOYER_LOGOS } from '@/lib/employers';

type T = (s: string) => string;
// Bubble sizes and heights repeat in a loose pattern so the band looks scattered, not gridded.
const SIZE = [104, 84, 96, 76, 112, 88, 80, 100];
const LIFT = [0, 46, 14, 58, 6, 38, 22, 52];

/** Employers: logos only, in bubbles drifting left. Two copies of the row make the loop seamless. */
export function EmployerBand({ t }: { t: T }) {
  const logos = EMPLOYER_LOGOS; const example = logos.some((l) => l.example);
  const row = (copy: number) => <div className="kb-row" aria-hidden={copy > 0 || undefined}>{logos.map((l, i) => (
    <span key={i} className="kb-b" style={{ ['--s' as string]: `${SIZE[i % SIZE.length]}px`, ['--y' as string]: `${LIFT[i % LIFT.length]}px`, ['--d' as string]: `${(i % 5) * -1.3}s` }}>
      <img src={l.src} alt="" loading="lazy" width={64} height={64} />
    </span>))}</div>;
  return <section className="ksec rvs" id="employers">
    <div className="kb" role="img" aria-label={t('Logos of employers hiring on Khaleej Careers')}><div className="kb-track">{row(0)}{row(1)}</div></div>
    <div className="wrap kb-t">
      <h2>{t('Hiring in the Gulf?')}</h2>
      <p>{t('Post a role, search candidates by level and country, and track every applicant in one place.')}</p>
      <div className="kb-a"><Link href="/employers" className="btn btn-g kb-go">{t('Post a job')}</Link><Link href="/employers" className="btn kb-o">{t('See employer plans')}</Link></div>
      {example && <p className="kb-n">{t('Logos shown are placeholders until employers approve their own.')}</p>}
    </div>
  </section>;
}
