import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { GCC } from '../config.js';
import { ClientIp, CurrentUser, Public, Roles, type AuthUser } from '../common/auth.js';
import { body, ZodPipe } from '../common/zod.js';
import { SeekerService } from '../seeker/seeker.service.js';
import { ApplicationsService } from './applications.service.js';
import { JobsService } from './jobs.service.js';
import { DiscoverService } from './discover.service.js';
import { AppError } from '../common/errors.js';

const list = z.preprocess((v) => (typeof v === 'string' ? v.split(',').filter(Boolean) : v), z.array(z.string().max(60)).max(20)).optional();
const Search = z.object({
  q: z.string().max(100).optional(), country: list, city: z.string().max(60).optional(), level: list, func: list, industry: list, type: list,
  remote: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  salaryMin: z.coerce.number().int().positive().optional(), currency: z.string().length(3).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(['relevance', 'newest']).default('relevance'),
});
const Matches = Search.omit({ q: true, sort: true }).extend({ min: z.coerce.number().int().min(0).max(99).default(80) });
const Apply = z.object({ resumeId: z.string().uuid().optional(), resumeVersionId: z.string().uuid().optional(), note: z.string().max(1000).optional() });
const Level = z.enum(['entry', 'mid', 'senior', 'leadership']);
const InternalJob = z.object({
  employerId: z.string().uuid(), title: z.string().trim().min(3).max(160), titleAr: z.string().max(160).nullish(), displayEmployer: z.string().max(120).nullish(),
  city: z.string().max(80).nullish(), country: z.enum(GCC), remote: z.boolean().optional(), level: Level, func: z.string().max(60), industry: z.string().max(60).nullish(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'internship', 'temporary']),
  salaryMonthlyMin: z.number().int().positive().nullish(), salaryMonthlyMax: z.number().int().positive().nullish(), salaryCurrency: z.string().length(3).nullish(),
  description: z.string().min(30).max(20000), descriptionAr: z.string().max(20000).nullish(), expiresAt: z.coerce.date().optional(), status: z.enum(['draft', 'live']).optional(),
});
const JobPatch = InternalJob.omit({ employerId: true }).partial().extend({ status: z.enum(['draft', 'live', 'closed']).optional() });
const Swipe = z.object({ jobId: z.string().min(1).max(200), action: z.enum(['pass', 'like']), resumeId: z.string().uuid().optional() });
const Undo = z.object({ jobId: z.string().min(1).max(200) });
const Limit = z.coerce.number().int().min(1).max(30);
const MinMatch = z.coerce.number().int().min(0).max(99);
// Apply to all: every role in the queue (optionally only those at or above a match).
const AutoApply = z.object({ min: z.number().int().min(0).max(99).default(0) });
const Transition = z.object({ status: z.enum(['viewed', 'shortlisted', 'interview', 'offer', 'hired', 'rejected']), note: z.string().max(1000).optional() });

@Controller()
export class JobsController {
  constructor(private jobs: JobsService, private apps: ApplicationsService, private seeker: SeekerService, private discover: DiscoverService) {}

  // ----- seeker: Discover (swipe deck) and recommendations -----
  @Roles('seeker') @Get('me/discover')
  deck(@CurrentUser() u: AuthUser, @Query('limit') limit?: string, @Query('min') min?: string) { return this.discover.deck(u.id, Limit.catch(10).parse(limit), MinMatch.catch(0).parse(min)); }

  @Roles('seeker') @Post('me/discover/auto-apply') @HttpCode(200)
  autoApply(@CurrentUser() u: AuthUser, @Body(body(AutoApply)) b: z.infer<typeof AutoApply>) { return this.discover.autoApply(u.id, b.min); }

  @Roles('seeker') @Post('me/discover/swipe') @HttpCode(200)
  swipe(@CurrentUser() u: AuthUser, @Body(body(Swipe)) b: z.infer<typeof Swipe>) { return this.discover.swipe(u.id, b.jobId, b.action, b.resumeId); }

  @Roles('seeker') @Post('me/discover/undo') @HttpCode(200)
  undo(@CurrentUser() u: AuthUser, @Body(body(Undo)) b: z.infer<typeof Undo>) { return this.discover.undo(u.id, b.jobId); }

  @Roles('seeker') @Get('me/discover/preferences')
  taste(@CurrentUser() u: AuthUser) { return this.discover.taste(u.id); }

  @Roles('seeker') @Post('me/discover/preferences/reset') @HttpCode(200)
  resetTaste(@CurrentUser() u: AuthUser) { return this.discover.reset(u.id); }

  @Roles('seeker') @Get('me/matches')
  matches(@CurrentUser() u: AuthUser, @Query(new ZodPipe(Matches)) q: z.infer<typeof Matches>) { const { min, page, pageSize, ...f } = q; return this.discover.matches(u.id, f, min, page, pageSize); }

  @Roles('seeker') @Get('me/recommendations')
  async recommended(@CurrentUser() u: AuthUser, @Query('limit') limit?: string) { return (await this.discover.rank(u.id, Limit.catch(6).parse(limit))).jobs; }

  // ----- public (SSR job pages) -----
  @Public() @Get('jobs')
  search(@Query(new ZodPipe(Search)) q: z.infer<typeof Search>) { return this.jobs.search(q); }

  @Public() @Get('jobs/:id')
  get(@Param('id') id: string) { return this.jobs.publicJob(id); }

  @Public() @Get('jobs/:id/similar')
  similar(@Param('id') id: string) { return this.jobs.similar(id); }

  // ----- seeker -----
  @Roles('seeker') @Post('jobs/:id/apply') @HttpCode(201)
  async apply(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body(body(Apply)) b: z.infer<typeof Apply>) {
    const r = await this.apps.apply({ userId: u.id, jobId: id, ...b, via: 'manual' });
    return { id: r.id };
  }

  @Roles('seeker') @Get('me/applications')
  mine(@CurrentUser() u: AuthUser) { return this.apps.mine(u.id); }

  @Roles('seeker') @Post('me/applications/:id/withdraw') @HttpCode(200)
  withdraw(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.apps.withdraw(u.id, id); }

  // ----- staff -----
  @Roles('staff') @Get('staff/jobs')
  staffJobs(@CurrentUser() u: AuthUser, @Query('status') status?: string, @Query('employerId') employerId?: string, @Query('q') q?: string, @Query('origin') origin?: string) { return this.jobs.staffList(u, { status, employerId, q, origin }); }

  @Roles('staff') @Get('staff/jobs/:id')
  staffJob(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.jobs.staffGet(u, id); }

  @Roles('staff') @Post('staff/jobs') @HttpCode(201)
  create(@CurrentUser() u: AuthUser, @Body(body(InternalJob)) b: z.infer<typeof InternalJob>) { return this.jobs.createInternal(u, b); }

  @Roles('staff') @Patch('staff/jobs/:id')
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body(body(JobPatch)) b: z.infer<typeof JobPatch>) { return this.jobs.updateInternal(u, id, b); }

  @Roles('staff') @Get('staff/jobs-held')
  held() { return this.jobs.heldQueue(); }

  @Roles('staff') @Post('staff/jobs/:id/review') @HttpCode(200)
  review(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body(body(z.object({ decision: z.enum(['live', 'rejected']) }))) b: { decision: 'live' | 'rejected' }) {
    return this.jobs.review(u, id, b.decision);
  }

  @Roles('staff') @Get('staff/applications')
  staffApps(@CurrentUser() u: AuthUser, @Query('jobId') jobId?: string, @Query('status') status?: string, @Query('queue') queue?: string) { return this.apps.staffList(u, { jobId, status, team: queue === 'team' }); }

  @Roles('staff') @Get('staff/applications/:id')
  staffApp(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.apps.staffGet(u, id); }

  @Roles('staff') @Post('staff/applications/:id/status') @HttpCode(200)
  move(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(Transition)) b: z.infer<typeof Transition>) {
    return this.apps.staffTransition(u, id, b.status, b.note);
  }

  /** Staff CV download: only for applications in scope; audited. */
  @Roles('staff') @Get('staff/applications/:id/cv')
  async cv(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip: string | null) {
    const a = await this.apps.staffGet(u, id);
    if (!a.resumeId) throw new AppError('no_cv');
    const r = await this.seeker.ownResume(a.userId, a.resumeId);
    return this.seeker.downloadUrl(u.id, r, ip);
  }
}
