import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.js';
import { body } from '../common/zod.js';
import { IngestionService } from './ingestion.service.js';

@Controller('admin/sources')
export class IngestionController {
  constructor(private ing: IngestionService) {}
  @Roles('staff') @Get() list() { return this.ing.sources(); }
  @Roles('staff') @Get('stats') stats() { return this.ing.stats(); }
  @Roles('admin') @Post(':id/approval') @HttpCode(200)
  approve(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body(body(z.object({ approved: z.boolean() }))) b: { approved: boolean }) { return this.ing.approve(u, id, b.approved); }
  @Roles('admin') @Post(':id/run') @HttpCode(202)
  run(@Param('id') id: string) { return this.ing.runNow(id); }
}
