import { createParamDecorator, Injectable, SetMetadata, type CanActivate, type ExecutionContext, Inject } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { sessions, users, type Db } from '@kc/db';
import type { Request } from 'express';
import { SESSION } from '../config.js';
import { sha256 } from './crypto.js';
import { AppError, forbidden } from './errors.js';
import { DB } from './tokens.js';

export type Role = 'seeker' | 'staff' | 'admin' | 'employer';
export interface AuthUser { id: string; email: string; role: Role; emailVerified: boolean; sessionId: string }
export type AuthedRequest = Request & { user?: AuthUser };

export const PUBLIC = 'kc:public';
export const ROLES = 'kc:roles';
export const ALLOW_UNVERIFIED = 'kc:allowUnverified';
/** Route needs no session. */
export const Public = () => SetMetadata(PUBLIC, true);
/** Route restricted to these roles (admin always passes staff checks). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
/** Signed-in but email not yet verified may still call this route. */
export const AllowUnverified = () => SetMetadata(ALLOW_UNVERIFIED, true);

export const CurrentUser = createParamDecorator((_d: unknown, ctx: ExecutionContext) => (ctx.switchToHttp().getRequest<AuthedRequest>()).user);
export const ClientIp = createParamDecorator((_d: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request>().ip ?? null);

export function readSessionToken(req: Request): string | undefined {
  const c = (req as Request & { cookies?: Record<string, string> }).cookies?.[SESSION.cookie];
  if (c) return c;
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

/** Global guard: session lookup + RBAC. Resource-level checks live in each service. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector, @Inject(DB) private db: Db) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const targets = [ctx.getHandler(), ctx.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC, targets);
    const token = readSessionToken(req);
    if (token) {
      const [row] = await this.db.select({ sid: sessions.id, id: users.id, email: users.email, role: users.role, verified: users.emailVerifiedAt, status: users.status })
        .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
        .where(and(eq(sessions.tokenHash, sha256(token)), isNull(sessions.revokedAt), gt(sessions.expiresAt, new Date())))
        .limit(1);
      if (row && row.status === 'active') req.user = { id: row.id, email: row.email, role: row.role, emailVerified: !!row.verified, sessionId: row.sid };
    }
    if (isPublic) return true;
    if (!req.user) throw new AppError('unauthenticated', 401);
    if (!req.user.emailVerified && !this.reflector.getAllAndOverride<boolean>(ALLOW_UNVERIFIED, targets)) throw forbidden('email_not_verified');
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, targets);
    if (roles?.length && !roles.includes(req.user.role) && !(req.user.role === 'admin' && roles.includes('staff'))) throw forbidden();
    return true;
  }
}
