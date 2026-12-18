import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { GCC } from '../config.js';
import { ClientIp, CurrentUser, Public, Roles, type AuthUser } from '../common/auth.js';
import { body } from '../common/zod.js';
import { AGENT, AgentsService } from './agents.service.js';
import { AgencyService } from './agency.service.js';

const Role = z.string().trim().min(2).max(80);
const AgentBody = z.object({
  name: z.string().trim().min(1).max(80),
  roles: z.array(Role).min(1).max(AGENT.maxRoles),
  countries: z.array(z.enum(GCC)).min(1).max(GCC.length),
  industry: z.string().trim().max(60).nullish(),
}).strict();
const AgentPatch = AgentBody.partial().extend({ status: z.enum(['active', 'paused']).optional() }).strict();
const CampaignBody = z.object({ resumeId: z.string().uuid(), locations: z.array(z.string().max(100)).min(1).max(50) }).strict();

@Controller()
export class NavigatorController {
  constructor(private agents: AgentsService, private agency: AgencyService) {}

  // Career Navigator job agents (seeker)
  @Roles('seeker') @Get('me/agents') list(@CurrentUser() u: AuthUser) { return this.agents.list(u.id); }
  @Roles('seeker') @Post('me/agents') create(@CurrentUser() u: AuthUser, @Body(body(AgentBody)) b: z.infer<typeof AgentBody>) { return this.agents.create(u.id, b); }
  @Roles('seeker') @Get('me/agents/:id') get(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.agents.get(u.id, id); }
  @Roles('seeker') @Patch('me/agents/:id') update(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(AgentPatch)) b: z.infer<typeof AgentPatch>) { return this.agents.update(u.id, id, b); }
  @Roles('seeker') @Delete('me/agents/:id') @HttpCode(204) remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.agents.remove(u.id, id); }

  // Agency submissions (seeker)
  @Roles('seeker') @Get('agency/locations') locations() { return this.agency.locations(); }
  @Roles('seeker') @Get('me/agency-campaigns') campaigns(@CurrentUser() u: AuthUser) { return this.agency.campaigns(u.id); }
  @Roles('seeker') @Post('me/agency-campaigns') campaign(@CurrentUser() u: AuthUser, @Body(body(CampaignBody)) b: z.infer<typeof CampaignBody>) { return this.agency.createCampaign(u.id, b); }

  // Agency list (admin)
  @Roles('admin') @Post('admin/agency-contacts/import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  import(@CurrentUser() u: AuthUser, @UploadedFile() f: Express.Multer.File, @ClientIp() ip: string | null) { return this.agency.importContacts(u.id, f, ip); }
  @Roles('admin') @Get('admin/agency-contacts') contacts(@Query('location') location?: string) { return this.agency.listContacts(location); }
  @Roles('admin') @Patch('admin/agency-contacts/:id')
  approve(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ approved: z.boolean() }))) b: { approved: boolean }, @ClientIp() ip: string | null) {
    return this.agency.setApproved(u.id, id, b.approved, ip);
  }
  @Roles('admin') @Post('admin/agents/sweep') @HttpCode(200) sweep() { return this.agents.sweep(); }

  // Public: unsubscribe (link + RFC 8058 one-click) and SES feedback via SNS
  @Public() @Get('agency/unsubscribe')
  async unsubscribePage(@Query('e') e: string, @Query('t') t: string, @Res() res: Response) {
    await this.agency.unsubscribe(e, t);
    res.type('html').send('<!doctype html><meta charset="utf-8"><title>Unsubscribed</title><p>You will no longer receive candidate introductions from Khaleej Careers.</p><p dir="rtl" lang="ar">لن تصلك بعد الآن ترشيحات المرشحين من خليج كارييرز.</p>');
  }
  @Public() @Post('agency/unsubscribe') @HttpCode(200)
  async unsubscribe(@Query('e') e: string, @Query('t') t: string) { await this.agency.unsubscribe(e, t); return { ok: true }; }
  @Public() @Post('webhooks/ses') @HttpCode(200)
  ses(@Query('token') token: string, @Req() req: Request) { return this.agency.sesWebhook(token, req.body); }
}
