import { cache } from 'react';
import { api } from './api.server';
import type { Profile, Resume } from './dash';
import type { Deck } from './discover';

// Shared by the dashboard layout (side menu) and its pages: each is asked for once per request.
export const getProfile = cache(() => api<Profile>('/me/profile'));
export const getResumes = cache(() => api<Resume[]>('/me/resumes'));
/** How many roles are waiting in the Discover deck. None before the first CV, because Discover asks for it first. */
export const getQueue = cache(() => api<Deck>('/me/discover?limit=1').then((d) => (d.hasCv ? d.jobs.length + d.remaining : 0)).catch(() => 0));
