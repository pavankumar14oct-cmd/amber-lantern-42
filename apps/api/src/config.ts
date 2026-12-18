import { z } from 'zod';

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1), // 2 behind CloudFront + ALB, so rate limits see the real client IP
  API_BASE_PATH: z.string().regex(/^[a-z0-9-]*$/).default(''), // 'api' when the load balancer forwards /api/* unchanged
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  APP_URL: z.string().url().default('http://localhost:3000'),
  SESSION_SECRET: z.string().min(16),
  OTP_PEPPER: z.string().min(8),
  COOKIE_DOMAIN: z.string().optional(),
  S3_BUCKET: z.string().default('kc-private'),
  S3_REGION: z.string().default('me-central-1'),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  EMAIL_PROVIDER: z.enum(['smtp', 'ses', 'resend', 'memory', 'log']).default('smtp'),
  EMAIL_FROM: z.string().default('Khaleej Careers <no-reply@khaleejcareers.com>'),
  SMTP_URL: z.string().default('smtp://localhost:1025'),
  RESEND_API_KEY: z.string().optional(),
  PAYMENT_PROVIDER: z.string().default('sandbox'),
  PAYMENT_WEBHOOK_SECRET: z.string().default('change-me'),
  INVOICE_PROVIDER: z.string().default('sandbox'),
  AI_PROVIDER: z.enum(['stub', 'anthropic', 'openai']).default('stub'),
  AI_QUALITY_MODEL: z.string().optional(),
  AI_ECONOMY_MODEL: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  AI_MONTHLY_CAP_USD: z.coerce.number().default(200),
  AI_REWRITE_PER_DAY: z.coerce.number().int().min(0).default(500), // scraped jobs rewritten per day; 0 turns the rewrite off
  AGENCY_SEND_PER_MINUTE: z.coerce.number().default(20),
  SES_WEBHOOK_TOKEN: z.string().min(16).optional(), // SNS subscription URL carries ?token=...
  // Sign in with Google (OAuth 2 / OpenID Connect). Off until a client id and secret are set.
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_AUTH_URL: z.string().url().default('https://accounts.google.com/o/oauth2/v2/auth'),
  GOOGLE_TOKEN_URL: z.string().url().default('https://oauth2.googleapis.com/token'),
  GOOGLE_JWKS_URL: z.string().url().default('https://www.googleapis.com/oauth2/v3/certs'),
  GOOGLE_ISSUER: z.string().default('https://accounts.google.com'),
  RATE_LIMIT_STORE: z.enum(['redis', 'postgres']).default('redis'), // postgres + QUEUES_INLINE=1 = no Redis needed
  QUEUES_INLINE: z.enum(['0', '1']).default('0'), // 1 = run queued jobs in-process (tests, local without Redis)
});
export type Config = z.infer<typeof Env>;

let cached: Config | undefined;
export function config(): Config {
  if (!cached) cached = Env.parse(process.env);
  return cached;
}
export function resetConfigForTests() { cached = undefined; }

/** HLD section 10 proposed OTP defaults. */
export const OTP = { length: 6, ttlMs: 5 * 60_000, maxAttempts: 5, resendCooldownMs: 60_000, perEmailPerHour: 10, perIpPerHour: 30 } as const;
export const SESSION = { seekerTtlMs: 30 * 24 * 3600_000, staffTtlMs: 12 * 3600_000, cookie: 'kc_session' } as const;
export const GCC = ['AE', 'SA', 'QA', 'OM', 'BH', 'KW'] as const;
