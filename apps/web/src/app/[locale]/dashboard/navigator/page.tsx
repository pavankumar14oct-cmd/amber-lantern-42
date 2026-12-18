import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import type { Ent, Profile, Resume } from '@/lib/dash';
import { getOffers } from '@/lib/offers.server';
import { NavigatorView, type Agent, type Campaign } from '@/components/dash/Navigator';

export const metadata = { title: 'Career Navigator' };
export default async function Page({ params }: PageProps<'/[locale]/dashboard/navigator'>) {
  const { locale } = await params; setRequestLocale(locale);
  const [p, ents, agents, campaigns, cvs, offers] = await Promise.all([api<Profile>('/me/profile'), api<Ent[]>('/me/entitlements'), api<Agent[]>('/me/agents'), api<Campaign[]>('/me/agency-campaigns'), api<Resume[]>('/me/resumes'), getOffers()]);
  const live = (k: string) => ents.some((e) => e.kind === k && e.status === 'active' && (!e.expiresAt || new Date(e.expiresAt) > new Date()));
  const can = live('career_navigator') || live('leadership_aid');
  const locations = can ? await api<{ location: string; agencies: number }[]>('/agency/locations').catch(() => []) : [];
  return <NavigatorView agents={agents} campaigns={campaigns} locations={locations} resumes={cvs} plan={offers.navigator} canAgents={live('career_navigator')} canAgency={can} autoApply={!!p.consents.auto_apply} agency={!!p.consents.agency_submission} />;
}
