import type { SourceKind } from './types.ts';

/** How often each kind of source is collected (minutes). */
export const INTERVALS: Record<SourceKind, number> = {
  greenhouse: 120, lever: 120, smartrecruiters: 120, workable: 120, workday: 240, careerpage: 720, govportal: 720,
};
