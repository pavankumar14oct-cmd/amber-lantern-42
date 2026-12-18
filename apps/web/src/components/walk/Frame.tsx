import type { ReactNode, Ref } from 'react';
import '../../app/walk.css';

/** The frame, cursor, caption and chapter buttons around a walkthrough. bar: shows a browser bar with the address. small: the 640 wide stage. */
export function WalkFrame({ rootRef, chapters, bar, small, t, children }: { rootRef: Ref<HTMLDivElement>; chapters: [string, string][]; bar?: boolean; small?: boolean; t: (s: string) => string; children: ReactNode }) {
  return <div className={small ? 'wt wt-small' : 'wt'} ref={rootRef}>
    <div className="wt-frame">
      {bar && <div className="wt-bar" aria-hidden="true"><i /><i /><i /><span data-k="url" dir="ltr">khaleejcareers.com</span></div>}
      <div className="wt-stage" data-k="stage" aria-hidden="true">
        <div className="wt-cam" data-k="cam">
        <div className="wt-pg" data-k="pg">{children}</div>
        <div className="wt-cur" data-k="cur"><svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 9-6.5 1.6L8.6 19z" fill="#141838" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg></div>
        </div>
        <div className="wt-cap" data-k="cap" />
      </div>
    </div>
    <div className="wt-ctl" style={{ ['--n' as string]: chapters.length }}><button type="button" className="wt-pp" data-k="pp" aria-label={t('Pause')}>❚❚</button>
      {chapters.map(([b, s], i) => <button type="button" key={b} className={`wt-ch${i === 0 ? ' on' : ''}`} data-i={i}><i /><b>{t(b)}</b><span>{t(s)}</span></button>)}</div>
  </div>;
}
