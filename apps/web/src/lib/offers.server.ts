import { publicApi } from './api.server';
import type { Plan } from './services';

/** Live plans sold from inside the dashboard, so prices and what is included always match the cart. */
export async function getOffers() {
  const plans = await publicApi<Plan[]>('/plans', 300).catch(() => null); const find = (c: string) => plans?.find((p) => p.code === c && p.active) ?? null;
  return { pack: find('ai_cv_pack'), navigator: find('career_navigator') };
}
