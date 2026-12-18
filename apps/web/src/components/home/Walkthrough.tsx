'use client';
import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { makeT } from '@/lib/t';
import { Link } from '@/i18n/navigation';
import { ICON, ITEMS } from '../dash/DashNav';
import { startWalk } from '../walk/engine';
import { WalkFrame } from '../walk/Frame';

/**
 * Homepage walkthrough: plays like a short video inside a browser frame, on copies of the real screens, all inside the dashboard
 * (Upload CV, Overview, Discover, AI CV tools, back to Overview). One person, one job, start to finish, with a few camera zooms.
 * The side menu comes from the real one. Sara, Al Noor Group, Oman Trading House and all numbers are examples.
 */
const CHAPTERS: [string, string][] = [['Upload CV', 'Profile in a minute'], ['Dashboard', 'Your matches'], ['Swipe', 'Right applies, left passes'], ['How it learns', 'Sharper every swipe'], ['Tailor your CV', 'AI cover email'], ['Track it', 'Applied to interview']];
const LETTER = {
  en: 'Dear Hiring Team,\n\nI am applying for the Finance Manager role at Al Noor Group. Over eight years I have led month-end close and IFRS reporting for a regional retail group, and cut the close from nine days to five.\n\nI would welcome the chance to bring the same discipline to your finance team in Dubai.\n\nKind regards,\nSara Ahmed',
  ar: 'فريق التوظيف المحترم،\n\nأتقدم لوظيفة مدير مالي في مجموعة النور. على مدى ثماني سنوات قدت إقفال الحسابات الشهرية وإعداد تقارير المعايير الدولية لمجموعة تجزئة إقليمية، وقلّصت مدة الإقفال من تسعة أيام إلى خمسة.\n\nيسعدني أن أنقل الانضباط نفسه إلى فريقكم المالي في دبي.\n\nمع خالص التحية،\nسارة أحمد',
};
const STAGES = ['Applied', 'Viewed', 'Shortlisted', 'Interview', 'Offer'];
const MATCHES: [string, string, string, number][] = [['AN', 'Finance Manager', 'Al Noor Group', 83], ['FC', 'Financial Controller', 'Doha', 81], ['HF', 'Head of Finance', 'Dubai', 78]];
const LEARN: [string, string][] = [
  ['Your profile sets the start', 'Your field, level and countries give every job its match score.'],
  ['Your swipes fine-tune it', 'Right swipes bring more roles like that one. Left swipes show fewer. Your profile always counts most.'],
  ['Every score shows its reasons', 'The match analyser lists why each role fits, so you know why it is there.'],
];
type Card = { k: string; m: string; title: string; co: string; tags: string[]; why: string[]; pct: number };
const CARDS: Card[] = [
  { k: 'sw', m: 'AN', title: 'Finance Manager', co: 'Al Noor Group', tags: ['Dubai, UAE', 'Senior', 'Full-time', 'AED 30k–38k'], why: ['Matches your field: Finance', 'Right level for you', 'In UAE, where you want to work'], pct: 83 },
  { k: 'sw2', m: 'OT', title: 'HR Officer', co: 'Oman Trading House', tags: ['Muscat, Oman', 'Mid level', 'Full-time'], why: ['Full-time'], pct: 62 },
  { k: 'sw3', m: 'FC', title: 'Financial Controller', co: 'Gulf Horizon Holdings', tags: ['Doha, Qatar', 'Senior', 'Full-time', 'QAR 32k–40k'], why: ['Matches your field: Finance', 'Right level for you'], pct: 81 },
];
const Tick = () => <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" /><path d="M15 27l7.5 7.5L37 19" /></svg>;

export function Walkthrough({ signedIn = false }: { signedIn?: boolean }) {
  const locale = useLocale(); const t = makeT(locale); const ar = locale === 'ar';
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => root.current ? startWalk(root.current, { width: 1280, ar, t, make: ({ q, kids, on, text, sleep, to, at, click, say, type, url, zoom }) => {
    const letter = ar ? LETTER.ar : LETTER.en;
    const VIEWS = ['dUp', 'dOv', 'dDisc', 'dCv'] as const;
    const dash = (id: (typeof VIEWS)[number], path: string) => { for (const k of VIEWS) on(k, k === id); const i = ITEMS.findIndex((x) => x.href === (id === 'dUp' ? '/dashboard/profile' : `/dashboard${path}`)); kids('menu').forEach((m, j) => m.classList.toggle('on', j === i)); url(id === 'dUp' ? '/upload-cv' : `/dashboard${path}`); };
    const step = (n: number) => { kids('ust').forEach((d, i) => { d.className = i < n ? 'past' : i === n ? 'now' : ''; }); ['u1', 'u2', 'u3'].forEach((k, i) => on(k, i === n)); };
    const stage = (n: number) => { kids('stg').forEach((d, i) => { d.classList.toggle('on', i === n); d.firstElementChild!.textContent = i === n ? '1' : '0'; }); kids('trk').forEach((d, i) => d.classList.toggle('on', i <= n)); };
    const deck = (order: string[]) => { for (const c of CARDS) { const i = order.indexOf(c.k); q(c.k).dataset.pos = i < 0 ? 'out' : String(i); } };
    const job = () => { on('jsel'); text('jtxt', `${t('Finance Manager')} · ${t('Al Noor Group')}`); };
    const kind = (i: number) => kids('kinds').forEach((c, j) => c.classList.toggle('on', j === i));
    const menu = (href: string) => kids('menu')[ITEMS.findIndex((x) => x.href === href)];
    const queue = (n: number) => { text('bq', String(n)); text('nq', String(n)); };
    const applied = () => { q('noapp').style.display = 'none'; q('arow').style.display = ''; text('napp', '1'); queue(23); stage(0); };
    const toast = (s: string | null) => { if (s) text('toastt', s); q('toast').classList.toggle('in', !!s); };
    const learned = (v: boolean) => { on('pref0', !v); on('pref1', v); };
    const ring = (k: string, n: number) => { const r = q(k).querySelector<HTMLElement>('.wt-ring')!; r.style.setProperty('--p', String(n)); r.firstChild!.textContent = `${n}%`; };
    return {
      reset: () => {
        dash('dUp', ''); say('Upload your CV once.'); step(0);
        q('drop').className = 'wt-drop'; q('cont').classList.add('off');
        for (const c of ['fld', 'cty']) kids(c).forEach((x) => x.classList.remove('on')); text('lvl', t('Choose'));
        deck(['sw', 'sw2', 'sw3']); for (const c of CARDS) { q(c.k).classList.remove('lean', 'go', 'leanl', 'gol', 'lift'); ring(c.k, c.pct); }
        toast(null); learned(false); on('learn', false); kids('lrn').forEach((x) => x.classList.remove('on'));
        text('jtxt', t('No specific job')); on('jsel', false); kind(1); text('typed', ''); q('typed').classList.remove('wt-caret'); on('draft', false);
        text('napp', '0'); text('nint', t('0 at interview stage')); queue(24); q('noapp').style.display = ''; q('arow').style.display = 'none'; stage(-1);
      },
      scenes: [
        // 1. Upload CV, inside the dashboard. The file lands and the tick draws itself (zoom 1).
        { ms: 10500, play: async () => {
          at(640, 620); await sleep(300); to('drop'); await sleep(950); click(); q('drop').classList.add('busy'); await sleep(250);
          zoom('drop', 1.55); await sleep(750); q('drop').className = 'wt-drop ok'; await sleep(1500); zoom(null); q('cont').classList.remove('off'); await sleep(600);
          to('cont'); await sleep(900); click(); step(1); say('Tell us your field, level and countries.');
          for (const [g, i] of [['fld', 1], ['cty', 0]] as [string, number][]) { const c = kids(g)[i]; to(c); await sleep(750); click(); c.classList.add('on'); await sleep(200); }
          to('lvl'); await sleep(750); click(); text('lvl', t('Senior')); await sleep(300);
          to('fin'); await sleep(800); click(); step(2); say('Roles that fit you, with a match score on each.'); await sleep(1500);
        }, end: () => { q('drop').className = 'wt-drop ok'; q('cont').classList.remove('off'); kids('fld')[1].classList.add('on'); kids('cty')[0].classList.add('on'); text('lvl', t('Senior')); step(2); say('Roles that fit you, with a match score on each.'); } },
        // 2. The dashboard, a quick pass-through (no zoom).
        { ms: 5200, play: async () => {
          to('todash'); await sleep(800); click(); await sleep(200); dash('dOv', ''); say('Your dashboard shows your matches and your next step.'); await sleep(1500); to('need', 0.4, 0.5); await sleep(1400); to(menu('/dashboard/discover'), 0.4); await sleep(1100);
        }, end: () => { dash('dOv', ''); say('Your dashboard shows your matches and your next step.'); } },
        // 3. Right swipe applies, the job behind comes forward, left swipe passes, the preferences panel learns (zooms 2 and 3).
        { ms: 14500, play: async () => {
          click(); dash('dDisc', '/discover'); say('Every job shows how well it fits you.'); await sleep(900); to('sw', 0.55, 0.45); await sleep(700);
          zoom('deck', 1.25); await sleep(2100); zoom(null); await sleep(600);
          say('Swipe right to apply. Your CV goes to the employer.'); q('sw').classList.add('lean'); await sleep(700);
          click(); q('sw').classList.replace('lean', 'go'); deck(['sw2', 'sw3']); at(900, 330); await sleep(450); toast(t('Applying to Finance Manager')); applied(); await sleep(1500);
          say('Not for you?'); to('sw2', 0.45, 0.45); await sleep(1000); toast(null);
          say('Swipe left to pass. You won’t see it again.'); q('sw2').classList.add('leanl'); await sleep(700);
          click(); q('sw2').classList.replace('leanl', 'gol'); deck(['sw3']); at(380, 330); await sleep(450); toast(t('Passed on HR Officer')); queue(22); await sleep(1300);
          toast(null); say('Each swipe tells us what you like.'); to('pref', 0.5, 0.3); await sleep(800); learned(true); zoom('pref', 1.4); await sleep(2200); zoom(null); await sleep(500);
        }, end: () => { dash('dDisc', '/discover'); q('sw').classList.add('go'); q('sw2').classList.add('gol'); deck(['sw3']); applied(); queue(22); learned(true); toast(null); say('Each swipe tells us what you like.'); } },
        // 4. How the matches learn: three plain cards over the dimmed Discover screen, then the next card's score goes up.
        { ms: 8200, play: async () => {
          toast(null); on('learn'); say('Your matches learn from every swipe.'); await sleep(500);
          for (const c of kids('lrn')) { c.classList.add('on'); await sleep(1500); }
          await sleep(600); on('learn', false); await sleep(400); to('sw3', 0.8, 0.12); await sleep(700);
          q('sw3').classList.add('lift'); ring('sw3', 84); say('Your next matches are sharper.'); await sleep(1700);
        }, end: () => { on('learn', false); kids('lrn').forEach((x) => x.classList.add('on')); q('sw3').classList.add('lift'); ring('sw3', 84); say('Your next matches are sharper.'); } },
        // 5. AI cover email for the job she applied to (zoom 4 on the draft).
        { ms: 9500, play: async () => {
          to(menu('/dashboard/cv-tools'), 0.4); await sleep(900); click(); dash('dCv', '/cv-tools'); say('Now write a cover email for that same job.'); await sleep(500);
          to(kids('kinds')[2]); await sleep(900); click(); kind(2); await sleep(300); to('jsel'); await sleep(800); click(); job(); await sleep(500); to('gen'); await sleep(800); click(); on('draft'); say('AI drafts a cover email from the facts in your CV.');
          await sleep(300); zoom('draft', 1.4); const typing = type('typed', letter); await sleep(2300); zoom(null); await typing; await sleep(800);
        }, end: () => { dash('dCv', '/cv-tools'); kind(2); job(); on('draft'); text('typed', letter); say('AI drafts a cover email from the facts in your CV.'); } },
        // 6. Back to Overview: applied to interview (zoom 5 on the status card).
        { ms: 8000, play: async () => {
          to(menu('/dashboard'), 0.4); await sleep(900); click(); dash('dOv', ''); say('Follow it from applied to interview.'); await sleep(500); to(kids('stg')[0]);
          for (let i = 1; i < 3; i++) { await sleep(1000); to(kids('stg')[i]); await sleep(300); stage(i); }
          await sleep(700); zoom('stgc', 1.3); to(kids('stg')[3]); await sleep(900); stage(3); text('nint', t('1 at interview stage')); say('Interview invite. That is the whole journey.'); await sleep(1600); zoom(null); await sleep(600);
        }, end: () => { dash('dOv', ''); stage(3); text('nint', t('1 at interview stage')); say('Interview invite. That is the whole journey.'); } },
      ],
    };
  } }) : undefined, [ar]); // eslint-disable-line react-hooks/exhaustive-deps

  const card = (c: Card) => <div key={c.k} className="wt-sw" data-k={c.k} data-pos="0">
    <span className="wt-stamp">{t('APPLY')}</span><span className="wt-stamp p">{t('PASS')}</span>
    <div className="wt-row1"><span className="wt-av wt-av2">{c.m}</span><span className="wt-ring" style={{ ['--p' as string]: c.pct }}>{`${c.pct}%`}<small>{t('MATCH')}</small></span></div>
    <h4>{t(c.title)}</h4><div className="wt-co">{t(c.co)}</div>
    <div className="wt-tags">{c.tags.map((x) => <span key={x}>{x.includes(', ') ? x.split(', ').map(t).join(ar ? '، ' : ', ') : t(x)}</span>)}</div>
    <ul className="wt-why">{c.why.map((x) => <li key={x}>{t(x)}</li>)}</ul>
    <div className="wt-src">{t('Applies straight to the employer')}</div></div>;

  return (
    <section className="wrap ksec wt" id="how">
      <div className="wt-head">
        <p className="kpr-k">{t('How it works')}</p>
        <h2>{t('See how Khaleej Careers works')}</h2>
        <p>{t('Follow one job seeker from CV to interview, on the real screens.')}</p>
      </div>
      <WalkFrame rootRef={root} chapters={CHAPTERS} bar t={t}>
            <div className="wt-dash wt-view on">
              <div className="wt-sb">
                <span className="lg-name" />
                <div className="wt-menu" data-k="menu">{ITEMS.map((i) => <span key={i.href}>{ICON[i.icon]}{t(i.label)}{i.icon === 'discover' && <em data-k="bq">24</em>}{i.icon === 'profile' && <em className="need">1</em>}</span>)}</div>
                <div className="wt-sbf"><div className="wt-str"><span><b>{t('Profile strength')}</b><b>88%</b></span><i /><small>{t('Add your notice period')}</small></div>
                  <div className="wt-me"><span>{t('Sara').slice(0, 1)}</span><div><b>{t('Sara Ahmed')}</b><small dir="ltr">sara@example.com</small></div>{ICON.out}</div></div>
              </div>
              <div className="wt-m">
                <div className="wt-view wt-up on" data-k="dUp"><p className="wt-line">{t('Two short steps. Your CV, then the roles you want. We match you from there.')}</p>
                  <div className="wt-upg">
                    <div className="wt-c wt-upk">
                      <ol className="wt-ust" data-k="ust">{['Your CV', 'Roles you want', 'Your matches'].map((s, i) => <li key={s}><i><b>{i + 1}</b><Tick /></i>{t(s)}</li>)}</ol>
                      <div className="wt-upp">
                        <div className="wt-view" data-k="u1"><h5>{t('Add your CV')}</h5><p className="wt-sub">{t('Upload it once. Every application you send uses it.')}</p>
                          <div className="wt-drop" data-k="drop">
                            <span className="wt-di">⤒</span><span className="wt-dt"><Tick /></span>
                            <b className="wt-d0">{t('Drop your CV here or browse')}</b><small className="wt-d0">{t('PDF or Word, up to 10 MB')}</small>
                            <b className="wt-d1">{t('Uploading and scanning…')}</b><i className="wt-bar2"><i /></i>
                            <b className="wt-d2">{t('CV uploaded')}</b><small className="wt-d2">Sara_Ahmed_CV.pdf</small>
                          </div>
                          <div className="wt-foot"><span>🔒 {t('Private. Never shared without your approval.')}</span><span className="wt-gbtn" data-k="cont">{t('Continue')} {t('→')}</span></div></div>
                        <div className="wt-view" data-k="u2"><h5>{t('What roles do you want?')}</h5><p className="wt-sub">{t('Your field, level and countries set the match score on every job.')}</p>
                          <div className="wt-lab">{t('Which function?')}</div><div className="wt-chips" data-k="fld">{['Human Resources', 'Finance', 'Marketing', 'Technology', 'Engineering', 'Healthcare'].map((s) => <span key={s} className="wt-chip">{t(s)}</span>)}</div>
                          <div className="wt-lab">{t('Where would you work?')}</div><div className="wt-chips" data-k="cty">{['UAE', 'Saudi Arabia', 'Qatar', 'Oman', 'Bahrain', 'Kuwait'].map((s) => <span key={s} className="wt-chip">{t(s)}</span>)}</div>
                          <div className="wt-lab">{t('Level')}</div><div className="wt-selx" data-k="lvl">{t('Choose')}</div>
                          <div className="wt-foot"><span /><span className="wt-gbtn" data-k="fin">{t('Finish')}</span></div></div>
                        <div className="wt-view wt-done2" data-k="u3"><div className="wt-dh"><span className="wt-tk"><Tick /></span><div><h5>{t('Your profile is in.')}</h5><p className="wt-sub">{t('A consultant will review it within 48 hours. These roles already match you.')}</p></div></div>
                          {MATCHES.map(([m, n, c, p]) => <div key={n} className="wt-jr2"><span className="wt-av">{m}</span><span><b>{t(n)} <em>{p}%</em></b><small>{t(c)} · {t('Senior')}</small></span><span>{t('View →')}</span></div>)}
                          <div className="wt-acts2"><span className="wt-gbtn">{t('Start discovering')}</span><span className="wt-obtn" data-k="todash">{t('Go to my dashboard')}</span></div></div>
                      </div>
                    </div>
                    <div className="wt-side">
                      <div className="wt-c wt-how"><h5>{t('What happens next')}</h5><ol>
                        <li><b>{t('Every job gets a match score')}</b><span>{t('We compare each role with your field, level and the countries you choose.')}</span></li>
                        <li><b>{t('You swipe in Discover')}</b><span>{t('Right sends your CV to apply. Left passes.')}</span></li>
                        <li><b>{t('Your matches get sharper')}</b><span>{t('Each swipe teaches your recommendations what you like.')}</span></li></ol></div>
                      <div className="wt-c"><h5>🔒 {t('Your CV stays private')}</h5><p>{t('Only employers you apply to see it. Every file is scanned before it is stored.')}</p></div>
                    </div>
                  </div>
                </div>

                <div className="wt-view wt-ov" data-k="dOv">
                  <div className="wt-hi"><b>{t(`Good morning, ${t('Sara')}`)}</b><p>{t('Roles, alerts and updates based on your profile.')}</p></div>
                  <div className="wt-stats">
                    <div className="wt-c"><small>{t('Applications')}</small><b data-k="napp">0</b><span data-k="nint" /></div>
                    <div className="wt-c"><small>{t('New matches')}</small><b data-k="nq">24</b><a>{t('Open Discover')}</a></div>
                    <div className="wt-c"><small>{t('Active services')}</small><b>0</b><a>{t('View services')}</a></div>
                    <div className="wt-c"><small>{t('CV tailoring credits')}</small><b>10</b><a>{t('Open CV tools')}</a></div>
                  </div>
                  <div className="wt-2">
                    <div className="wt-c"><div className="wt-t"><span>{t('Needs you')} <em>2</em></span><small>{t('Next steps to move forward')}</small></div>
                      <div className="wt-need" data-k="need"><b>{t('Swipe through your matches')}</b><small>{t('Swipe right to apply, left to pass')}</small></div>
                      <div className="wt-need"><b>{t('Add your notice period')}</b><small>{t('Employers look for this')}</small></div></div>
                    <div className="wt-c wt-pf"><div className="wt-big">88%</div><div><b>{t('Profile strength')}</b><small>{t('Matching on')}</small><p>{['Senior', 'Finance', 'UAE'].map((x) => <span key={x}>{t(x)}</span>)}</p></div></div>
                  </div>
                  <div className="wt-c" data-k="stgc"><div className="wt-t"><span>{t('Application status')}</span><a>{t('Find more roles →')}</a></div>
                    <div className="wt-stg" data-k="stg">{STAGES.map((s) => <div key={s}><i>0</i>{t(s)}</div>)}</div>
                    <div className="wt-e" data-k="noapp">{t('No applications yet. Browse roles.')}</div>
                    <div className="wt-ar" data-k="arow" style={{ display: 'none' }}><span className="wt-av">AN</span><span>{t('Finance Manager')}<small>{t('Al Noor Group')} · {t('Dubai')} · {t('Applied by swipe')}</small></span>
                      <div className="wt-trk" data-k="trk">{STAGES.slice(0, 4).map((s) => <div key={s}>{t(s)}</div>)}</div></div></div>
                </div>

                <div className="wt-view" data-k="dDisc"><p className="wt-line">{t('Jobs picked for you. Apply or pass, and your next matches get sharper.')}</p>
                  <div className="wt-disc"><div className="wt-panel">
                    <div className="wt-vw"><span className="on">{t('Cards')}</span><span>{t('List')}</span></div>
                    <div className="wt-view wt-deck on" data-k="deck">
                      {CARDS.map(card)}
                      <div className="wt-btns"><span>✕</span><span className="u">↶</span><span className="y">✓</span></div>
                    </div>
                  </div>
                  <div className="wt-side"><div className="wt-c"><h5>{t('Apply to all your matches')}</h5><p>{t('Sends your CV to every role in your queue, like swiping right on each one.')}</p><div className="wt-sl"><span>{t('Minimum match')}</span><span>80%+</span></div><i className="wt-rg" /><span className="wt-gbtn">{t('Apply to all')} 12</span></div>
                    <div className="wt-c wt-pref" data-k="pref"><h5>{t('What we have learned')}</h5>
                      <p className="wt-view on" data-k="pref0">{t('Swipe a few jobs and we will learn what you like. Your matches get sharper with every swipe.')}</p>
                      <div className="wt-view" data-k="pref1"><div className="wt-pst"><span><b>1</b>{t('Applied')}</span><span><b>1</b>{t('Passed')}</span><span><b>22</b>{t('In your queue')}</span></div>
                        <small>{t('More of')}</small><p className="wt-pc up">{['Finance', 'UAE', 'Senior'].map((x) => <span key={x}>{t(x)}</span>)}</p>
                        <small>{t('Less of')}</small><p className="wt-pc down">{['Human Resources', 'Oman'].map((x) => <span key={x}>{t(x)}</span>)}</p></div></div></div>
                  </div>
                  <div className="wt-toast" data-k="toast"><span data-k="toastt" /> <em>{t('Undo')}</em></div>
                  <div className="wt-learn" data-k="learn"><h5>{t('How your matches learn')}</h5><div data-k="lrn">{LEARN.map(([b, s], i) => <div key={b}><i>{i + 1}</i><b>{t(b)}</b><span>{t(s)}</span></div>)}</div></div>
                </div>

                <div className="wt-view" data-k="dCv"><p className="wt-line">{t('Tailor your CV to any job description, write a profile summary and draft a cover email.')}</p>
                  <div className="wt-cvt"><div>
                    <div className="wt-c"><div className="wt-chips" data-k="kinds">{['Tailor my CV to a job', 'Profile summary', 'Cover email'].map((s) => <span key={s} className="wt-chip">{t(s)}</span>)}</div>
                      <div className="wt-f"><div><small>{t('CV')}</small><span>Sara_Ahmed_CV.pdf</span></div><div><small>{t('Job')}</small><span data-k="jsel"><span data-k="jtxt" /></span></div></div>
                      <span className="wt-gbtn" data-k="gen">{t('Generate')}</span></div>
                    <div className="wt-c wt-draft" data-k="draft"><div className="wt-t"><span>{t('Cover email')}</span></div><div className="wt-out" data-k="typed" /></div></div>
                    <div className="wt-c wt-his"><h5>{t('History')}</h5><p>{t('Nothing yet.')}</p></div>
                  </div></div>
              </div>
            </div>
      </WalkFrame>
      <div className="wt-end"><Link href={signedIn ? '/dashboard' : '/sign-up?next=/upload-cv'} className="btn btn-g wt-go">{t(signedIn ? 'Go to my dashboard' : 'Create your profile')} <span className="ar">{t('→')}</span></Link></div>
      <p className="wt-fine">{t('Sara, Al Noor Group, Oman Trading House and the numbers shown are examples.')}</p>
    </section>
  );
}
