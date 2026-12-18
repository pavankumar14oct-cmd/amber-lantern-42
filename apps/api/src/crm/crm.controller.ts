import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { ClientIp, CurrentUser, Roles, type AuthUser } from '../common/auth.js';
import { body, ZodPipe } from '../common/zod.js';
import { CrmService } from './crm.service.js';

const Status = z.enum(['new', 'contacted', 'qualified', 'customer', 'lost']);
const ListQ = z.object({ status: Status.optional(), q: z.string().max(80).optional(), owner: z.string().uuid().optional(), unassigned: z.enum(['true']).transform(() => true).optional(), page: z.coerce.number().int().min(1).default(1) });

@Controller()
export class CrmController {
  constructor(private crm: CrmService) {}

  @Roles('staff') @Get('crm/dashboard') dashboard(@CurrentUser() u: AuthUser) { return this.crm.dashboard(u); }
  @Roles('staff') @Get('crm/leads') list(@CurrentUser() u: AuthUser, @Query(new ZodPipe(ListQ)) q: z.infer<typeof ListQ>) { return this.crm.list(u, q); }
  @Roles('staff') @Get('crm/leads/:id') get(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip: string | null) { return this.crm.get(u, id, ip); }
  @Roles('staff') @Post('crm/leads/:id/notes') @HttpCode(201)
  note(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ text: z.string().trim().min(1).max(4000) }))) b: { text: string }) { return this.crm.addNote(u, id, b.text); }
  @Roles('staff') @Patch('crm/leads/:id/status')
  status(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ status: Status }))) b: { status: z.infer<typeof Status> }) { return this.crm.setStatus(u, id, b.status); }

  @Roles('admin') @Post('crm/leads/transfer') @HttpCode(200)
  transfer(@CurrentUser() u: AuthUser, @Body(body(z.object({ leadIds: z.array(z.string().uuid()).min(1).max(500), toOwnerId: z.string().uuid().nullable() }))) b: { leadIds: string[]; toOwnerId: string | null }, @ClientIp() ip: string | null) {
    return this.crm.transfer(u, b.leadIds, b.toOwnerId, ip);
  }

  @Roles('admin') @Get('crm/export.xlsx')
  async export(@CurrentUser() u: AuthUser, @Query('status') status: string | undefined, @Query('owner') owner: string | undefined, @ClientIp() ip: string | null, @Res() res: Response) {
    const buf = await this.crm.exportXlsx(u, { status: status ? Status.parse(status) : undefined, owner }, ip);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="khaleej-leads-${new Date().toISOString().slice(0, 10)}.xlsx"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(buf);
  }

  @Roles('admin') @Get('admin/staff') staffUsers() { return this.crm.staffUsers(); }
  @Roles('admin') @Post('admin/staff') @HttpCode(201)
  createStaff(@CurrentUser() u: AuthUser, @Body(body(z.object({ email: z.string().email(), role: z.enum(['staff', 'admin']) }))) b: { email: string; role: 'staff' | 'admin' }, @ClientIp() ip: string | null) { return this.crm.createStaff(u, b.email, b.role, ip); }
  @Roles('admin') @Post('admin/users/:id/status') @HttpCode(200)
  userStatus(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ status: z.enum(['active', 'locked']) }))) b: { status: 'active' | 'locked' }, @ClientIp() ip: string | null) { return this.crm.setUserStatus(u, id, b.status, ip); }

  @Roles('staff') @Get('staff/employers') mine(@CurrentUser() u: AuthUser) { return this.crm.myEmployers(u); }
  @Roles('admin') @Get('admin/employers') employers() { return this.crm.employers(); }
  @Roles('admin') @Post('admin/employers') @HttpCode(201)
  createEmployer(@CurrentUser() u: AuthUser, @Body(body(z.object({ name: z.string().trim().min(2).max(120), confidential: z.boolean().optional(), industry: z.string().max(60).nullish(), website: z.string().url().nullish() }))) b: { name: string; confidential?: boolean; industry?: string | null; website?: string | null }) { return this.crm.createEmployer(u, b); }
  @Roles('admin') @Post('admin/employers/:id/members') @HttpCode(200)
  member(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ userId: z.string().uuid(), add: z.boolean() }))) b: { userId: string; add: boolean }) { return this.crm.setMember(u, id, b.userId, b.add); }
  @Roles('admin') @Get('admin/audit')
  audit(@Query('entity') entity?: string, @Query('entityId') entityId?: string, @Query('actorId') actorId?: string) { return this.crm.auditLog({ entity, entityId, actorId }); }
}
