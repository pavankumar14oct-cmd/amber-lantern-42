import { Body, Controller, Get, HttpCode, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { Inject } from '@nestjs/common';
import { seekerProfiles, users, type Db } from '@kc/db';
import { config, SESSION } from '../config.js';
import { AllowUnverified, ClientIp, CurrentUser, Public, type AuthUser } from '../common/auth.js';
import { body } from '../common/zod.js';
import { DB } from '../common/tokens.js';
import { AuthService, type SessionOut } from './auth.service.js';
import { OtpService } from './otp.service.js';
import { GoogleAuthService, OAUTH_COOKIE } from './google.service.js';

const Locale = z.enum(['en', 'ar']).default('en');
const Password = z.string().min(10, 'password_too_short').max(200);
const Email = z.string().trim().email().max(254);
const Register = z.object({ email: Email, password: Password, fullName: z.string().trim().min(2).max(120), locale: Locale, acceptTerms: z.literal(true) });
const Login = z.object({ email: Email, password: z.string().min(1).max(200) });
const Code = z.object({ challengeId: z.string().uuid(), code: z.string().trim() });
const EmailOnly = z.object({ email: Email, locale: Locale });
const Resend = z.object({ challengeId: z.string().uuid(), locale: Locale });
const Reset = Code.extend({ password: Password });

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService, private otp: OtpService, private google: GoogleAuthService, @Inject(DB) private db: Db) {}

  private setCookie(res: Response, s: SessionOut) {
    res.cookie(SESSION.cookie, s.token, { httpOnly: true, secure: config().NODE_ENV === 'production', sameSite: 'lax', expires: s.expiresAt, path: '/', domain: config().COOKIE_DOMAIN });
    return { user: s.user, expiresAt: s.expiresAt };
  }
  private finish(res: Response, r: { session?: SessionOut } & Record<string, unknown>) {
    if (!r.session) return r;
    const { session, ...rest } = r;
    return { ...rest, ...this.setCookie(res, session) };
  }

  /** Which sign-in methods the site should offer. */
  @Public() @Get('providers')
  providers() { return { google: this.google.enabled() }; }

  @Public() @Get('google')
  googleStart(@Query('next') next: string | undefined, @Query('locale') locale: string | undefined, @Res() res: Response) {
    const s = this.google.start(next, locale);
    res.cookie(OAUTH_COOKIE, s.cookie, { httpOnly: true, secure: config().NODE_ENV === 'production', sameSite: 'lax', maxAge: s.maxAgeMs, path: '/' });
    res.redirect(302, s.url);
  }

  @Public() @Get('google/callback')
  async googleCallback(@Query() q: { code?: string; state?: string; error?: string }, @ClientIp() ip: string | null, @Req() req: Request, @Res() res: Response) {
    const r = await this.google.callback(q, (req as Request & { cookies?: Record<string, string> }).cookies?.[OAUTH_COOKIE], ip, req.headers['user-agent']);
    res.clearCookie(OAUTH_COOKIE, { path: '/' });
    const app = config().APP_URL.replace(/\/$/, '');
    if (!('session' in r) || !r.session) return res.redirect(302, `${app}/${r.locale}/sign-in?error=${'error' in r ? r.error : 'google_failed'}&next=${encodeURIComponent(r.next)}`);
    this.setCookie(res, r.session);
    res.redirect(302, `${app}/${r.locale}${r.created ? '/dashboard?welcome=1' : r.next}`);
  }

  @Public() @Post('register') @HttpCode(202)
  register(@Body(body(Register)) b: z.infer<typeof Register>, @ClientIp() ip: string | null) {
    return this.auth.register({ ...b, ip });
  }

  @Public() @Post('login') @HttpCode(200)
  async login(@Body(body(Login)) b: z.infer<typeof Login>, @ClientIp() ip: string | null, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.finish(res, await this.auth.login({ ...b, ip, userAgent: req.headers['user-agent'] }));
  }

  @Public() @Post('login/code') @HttpCode(202)
  loginCode(@Body(body(EmailOnly)) b: z.infer<typeof EmailOnly>, @ClientIp() ip: string | null) {
    return this.auth.requestLoginCode({ ...b, ip });
  }

  @Public() @Post('verify') @HttpCode(200)
  async verify(@Body(body(Code)) b: z.infer<typeof Code>, @ClientIp() ip: string | null, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.finish(res, await this.auth.verifyCode({ ...b, ip, userAgent: req.headers['user-agent'] }));
  }

  @Public() @Post('resend') @HttpCode(202)
  async resend(@Body(body(Resend)) b: z.infer<typeof Resend>, @ClientIp() ip: string | null) {
    return { challengeId: await this.otp.resend(b.challengeId, b.locale, ip) };
  }

  @Public() @Post('password/forgot') @HttpCode(202)
  forgot(@Body(body(EmailOnly)) b: z.infer<typeof EmailOnly>, @ClientIp() ip: string | null) {
    return this.auth.forgotPassword({ ...b, ip });
  }

  @Public() @Post('password/reset') @HttpCode(200)
  reset(@Body(body(Reset)) b: z.infer<typeof Reset>, @ClientIp() ip: string | null) {
    return this.auth.resetPassword({ ...b, ip });
  }

  @AllowUnverified() @Post('logout') @HttpCode(204)
  async logout(@CurrentUser() u: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(u.sessionId);
    res.clearCookie(SESSION.cookie, { path: '/', domain: config().COOKIE_DOMAIN });
  }

  @AllowUnverified() @Get('me')
  async me(@CurrentUser() u: AuthUser) {
    const [row] = await this.db.select({ id: users.id, email: users.email, role: users.role, locale: users.locale, fullName: seekerProfiles.fullName })
      .from(users).leftJoin(seekerProfiles, eq(seekerProfiles.userId, users.id)).where(eq(users.id, u.id));
    return { ...row, emailVerified: u.emailVerified };
  }
}
