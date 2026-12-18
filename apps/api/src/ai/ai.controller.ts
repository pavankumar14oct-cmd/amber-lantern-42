import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.js';
import { body } from '../common/zod.js';
import { AiService } from './ai.service.js';

const Req = z.object({ kind: z.enum(['tailor_cv', 'summary', 'cover_email']), resumeId: z.string().uuid(), jobId: z.string().max(200).nullish(), locale: z.enum(['en', 'ar']).default('en') });

@Controller()
export class AiController {
  constructor(private ai: AiService) {}
  @Roles('seeker') @Post('me/ai/requests') @HttpCode(202)
  create(@CurrentUser() u: AuthUser, @Body(body(Req)) b: z.infer<typeof Req>) { const { kind, ...i } = b; return this.ai.request(u.id, kind, i); }
  @Roles('seeker') @Get('me/ai/requests') list(@CurrentUser() u: AuthUser) { return this.ai.list(u.id); }
  @Roles('seeker') @Get('me/ai/requests/:id') get(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.ai.get(u.id, id); }
  @Roles('admin') @Get('admin/ai/usage') usage() { return this.ai.usage(); }
}
