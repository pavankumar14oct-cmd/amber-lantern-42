import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { GCC } from '../config.js';
import { ClientIp, CurrentUser, Roles, type AuthUser } from '../common/auth.js';
import { body } from '../common/zod.js';
import { MAX_CV_BYTES } from '../storage/documents.js';
import { SeekerService } from './seeker.service.js';

const Country = z.enum(GCC);
const ProfilePatch = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).nullable(),
  headline: z.string().trim().max(160).nullable(),
  yearsExperience: z.number().int().min(0).max(60).nullable(),
  level: z.enum(['entry', 'mid', 'senior', 'leadership']).nullable(),
  func: z.string().max(60).nullable(),
  funcs: z.array(z.string().trim().min(1).max(60)).max(20).transform((x) => [...new Set(x)]),
  industry: z.string().max(60).nullable(),
  currentCity: z.string().max(80).nullable(),
  currentCountry: z.string().length(2).toUpperCase().nullable(),
  targetCountries: z.array(Country).max(6),
  noticePeriod: z.enum(['immediately', '1_month', '2_months', '3_months', 'more']).nullable(),
  linkedinUrl: z.string().url().max(300).refine((u) => /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(u), 'linkedin_url').nullable(),
  defaultResumeId: z.string().uuid().nullable(),
  locale: z.enum(['en', 'ar']),
}).partial().strict();
const Consent = z.object({ granted: z.boolean(), version: z.string().max(20).default('2026-12') });
const ConsentKind = z.enum(['auto_apply', 'agency_submission', 'marketing', 'ai_processing']);

@Roles('seeker')
@Controller('me')
export class SeekerController {
  constructor(private seeker: SeekerService) {}

  @Get('profile') profile(@CurrentUser() u: AuthUser) { return this.seeker.profile(u.id); }

  @Patch('profile')
  update(@CurrentUser() u: AuthUser, @Body(body(ProfilePatch)) b: z.infer<typeof ProfilePatch>) { return this.seeker.updateProfile(u.id, b); }

  @Put('consents/:kind')
  consent(@CurrentUser() u: AuthUser, @Param('kind') kind: string, @Body(body(Consent)) b: z.infer<typeof Consent>, @ClientIp() ip: string | null) {
    return this.seeker.setConsent(u.id, ConsentKind.parse(kind), b.granted, b.version, ip);
  }

  @Get('resumes') resumes(@CurrentUser() u: AuthUser) { return this.seeker.listResumes(u.id); }

  @Post('resumes') @HttpCode(201)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_CV_BYTES + 1, files: 1 } }))
  upload(@CurrentUser() u: AuthUser, @UploadedFile() file: Express.Multer.File) { return this.seeker.upload(u.id, file); }

  @Get('resumes/:id/download')
  async download(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip: string | null) {
    return this.seeker.downloadUrl(u.id, await this.seeker.ownResume(u.id, id), ip);
  }

  @Delete('resumes/:id') @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.seeker.deleteResume(u.id, id); }
}
