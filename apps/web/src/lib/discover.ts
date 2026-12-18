import { COUNTRY_LABEL, LEVEL_LABEL, TYPE_LABEL, type PublicJob } from './format';
import type { T } from './t';

export interface Reason { kind: 'func' | 'level' | 'country' | 'city' | 'industry' | 'type' | 'remote'; value: string; from: 'profile' | 'swipes' }
export type DeckJob = PublicJob & { match: number; reasons: Reason[] };
export interface Deck { jobs: DeckJob[]; remaining: number; hasCv: boolean; scores?: number[] }
export interface Taste { swipes: number; likes: number; passes: number; likesMost: { kind: Reason['kind']; value: string }[]; passesMost: { kind: Reason['kind']; value: string }[] }

const val = (r: { kind: Reason['kind']; value: string }, t: T) =>
  r.kind === 'country' ? t(COUNTRY_LABEL[r.value] ?? r.value) : r.kind === 'level' ? t(LEVEL_LABEL[r.value] ?? r.value) : r.kind === 'type' ? t(TYPE_LABEL[r.value] ?? r.value) : r.kind === 'remote' ? t('Remote') : t(r.value);

/** One short line on why a job was picked. */
export function reasonText(r: Reason, t: T): string {
  const v = val(r, t);
  if (r.from === 'profile') {
    if (r.kind === 'func') return t(`Matches your field: ${v}`);
    if (r.kind === 'level') return t('Right level for you');
    if (r.kind === 'city') return t('In your city');
    return t(`In ${v}, where you want to work`);
  }
  if (r.kind === 'remote') return t('Remote, like roles you liked');
  if (r.kind === 'country' || r.kind === 'city') return t(`You like jobs in ${v}`);
  return t(`You like ${v} roles`);
}
export const tasteText = (r: { kind: Reason['kind']; value: string }, t: T) => val(r, t);
