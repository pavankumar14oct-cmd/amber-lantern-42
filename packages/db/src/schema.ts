// Khaleej Careers Phase 1 data model (HLD v3, section 08).
// PostgreSQL is the system of record. S3 holds document bytes; tables store object keys.
import { sql } from 'drizzle-orm';
import {
  bigserial, boolean, char, customType, index, integer, jsonb, pgEnum, pgTable, primaryKey, smallint, text,
  timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true });
const created = () => ts('created_at').notNull().defaultNow();
const id = () => uuid('id').primaryKey().defaultRandom();
const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });

// ---------- Identity ----------
export const roleEnum = pgEnum('user_role', ['seeker', 'staff', 'admin', 'employer']);
export const userStatusEnum = pgEnum('user_status', ['active', 'locked', 'deleted']);
export const otpPurposeEnum = pgEnum('otp_purpose', ['verify_email', 'login', 'staff_login', 'password_reset']);
export const consentKindEnum = pgEnum('consent_kind', ['terms', 'privacy', 'auto_apply', 'agency_submission', 'marketing', 'ai_processing']);

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull(), // stored lower-cased
  passwordHash: text('password_hash'), // Argon2id
  role: roleEnum('role').notNull().default('seeker'),
  status: userStatusEnum('status').notNull().default('active'),
  emailVerifiedAt: ts('email_verified_at'),
  locale: char('locale', { length: 2 }).notNull().default('en'),
  failedLogins: smallint('failed_logins').notNull().default(0),
  lastLoginAt: ts('last_login_at'),
  googleSub: text('google_sub'), // Google account id once the user has signed in with Google
  createdAt: created(),
}, (t) => [uniqueIndex('users_email_uq').on(t.email), uniqueIndex('users_google_sub_uq').on(t.googleSub)]);

export const sessions = pgTable('sessions', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  ip: text('ip'),
  userAgent: text('user_agent'),
  expiresAt: ts('expires_at').notNull(),
  revokedAt: ts('revoked_at'),
  createdAt: created(),
}, (t) => [uniqueIndex('sessions_token_uq').on(t.tokenHash), index('sessions_user').on(t.userId)]);

export const consentRecords = pgTable('consent_records', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: consentKindEnum('kind').notNull(),
  granted: boolean('granted').notNull(),
  version: text('version').notNull(),
  ip: text('ip'),
  createdAt: created(),
}, (t) => [index('consent_user_kind').on(t.userId, t.kind, t.createdAt)]);

/** Never store plaintext OTPs: code_digest = HMAC-SHA256(pepper, challengeId + code). */
export const emailOtpChallenges = pgTable('email_otp_challenges', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  purpose: otpPurposeEnum('purpose').notNull(),
  codeDigest: text('code_digest').notNull(),
  expiresAt: ts('expires_at').notNull(),
  attempts: smallint('attempts').notNull().default(0),
  maxAttempts: smallint('max_attempts').notNull().default(5),
  consumedAt: ts('consumed_at'),
  invalidatedAt: ts('invalidated_at'),
  ip: text('ip'),
  createdAt: created(),
}, (t) => [index('otp_email_purpose').on(t.email, t.purpose, t.createdAt)]);

// ---------- Employers (Phase 1: internal accounts; Phase 2 adds external) ----------
export const employerKindEnum = pgEnum('employer_kind', ['internal', 'external']);
export const employers = pgTable('employers', {
  id: id(),
  name: text('name').notNull(),
  kind: employerKindEnum('kind').notNull().default('internal'),
  confidential: boolean('confidential').notNull().default(false),
  industry: text('industry'),
  website: text('website'),
  createdAt: created(),
});
export const employerUsers = pgTable('employer_users', {
  employerId: uuid('employer_id').notNull().references(() => employers.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('member'),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.employerId, t.userId] })]);

// ---------- Recruitment ----------
export const levelEnum = pgEnum('job_level', ['entry', 'mid', 'senior', 'leadership']);
export const jobStatusEnum = pgEnum('job_status', ['draft', 'live', 'held', 'rejected', 'expired', 'duplicate', 'closed']);
export const jobOriginEnum = pgEnum('job_origin', ['internal', 'ingested']);

export const seekerProfiles = pgTable('seeker_profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  headline: text('headline'),
  yearsExperience: smallint('years_experience'),
  level: levelEnum('level'),
  /** The first of `funcs`. Kept for older readers; `funcs` is the one to use. */
  func: text('func'),
  /** Job areas the seeker wants. Empty means any. */
  funcs: text('funcs').array().notNull().default(sql`'{}'`),
  industry: text('industry'),
  currentCity: text('current_city'),
  currentCountry: char('current_country', { length: 2 }),
  targetCountries: text('target_countries').array().notNull().default(sql`'{}'`),
  noticePeriod: text('notice_period'),
  linkedinUrl: text('linkedin_url'),
  defaultResumeId: uuid('default_resume_id'),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const scanStatusEnum = pgEnum('scan_status', ['pending', 'clean', 'infected', 'error']);
export const resumes = pgTable('resumes', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  s3Key: text('s3_key').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  bytes: integer('bytes').notNull(),
  sha256: text('sha256').notNull(),
  extractedText: text('extracted_text'),
  scanStatus: scanStatusEnum('scan_status').notNull().default('pending'),
  deletedAt: ts('deleted_at'),
  createdAt: created(),
}, (t) => [index('resumes_user').on(t.userId)]);

export const resumeVersionKindEnum = pgEnum('resume_version_kind', ['original', 'tailored', 'summary', 'cover_email']);
export const resumeVersions = pgTable('resume_versions', {
  id: id(),
  resumeId: uuid('resume_id').notNull().references(() => resumes.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: resumeVersionKindEnum('kind').notNull(),
  jobId: text('job_id').references(() => jobs.id),
  content: jsonb('content').notNull(),
  aiRequestId: uuid('ai_request_id'),
  createdAt: created(),
}, (t) => [index('resume_versions_user').on(t.userId, t.createdAt)]);

export const jobSources = pgTable('job_sources', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  employer: text('employer').notNull(),
  config: jsonb('config').notNull(),
  enabled: boolean('enabled').notNull().default(false),
  approvedBy: text('approved_by'),
  approvedAt: ts('approved_at'),
  createdAt: created(),
});

export const jobs = pgTable('jobs', {
  id: text('id').primaryKey(), // "<source_id>:<external_id>" for ingested, "kc:<uuid>" for internal
  origin: jobOriginEnum('origin').notNull(),
  sourceId: text('source_id').references(() => jobSources.id),
  sourceKind: text('source_kind'),
  externalId: text('external_id'),
  employerId: uuid('employer_id').references(() => employers.id),
  title: text('title').notNull(),
  titleAr: text('title_ar'),
  employer: text('employer').notNull(), // internal only
  displayEmployer: text('display_employer').notNull(),
  url: text('url'),
  applyUrl: text('apply_url'),
  city: text('city'),
  country: char('country', { length: 2 }),
  remote: boolean('remote').notNull().default(false),
  level: levelEnum('level').notNull(),
  func: text('func').notNull(),
  industry: text('industry'),
  employmentType: text('employment_type').notNull(),
  salaryMonthlyMin: integer('salary_monthly_min'),
  salaryMonthlyMax: integer('salary_monthly_max'),
  salaryCurrency: char('salary_currency', { length: 3 }),
  description: text('description').notNull(), // what the site shows: the AI rewrite for scraped jobs once it exists
  descriptionAr: text('description_ar'),
  // Scraped jobs only, staff-only: the employer's text (contact details removed) and the contacts found in it.
  descriptionSource: text('description_source'),
  sourceContacts: jsonb('source_contacts'),
  rewriteHash: text('rewrite_hash'), // md5 of description_source when the rewrite was made
  rewrittenAt: ts('rewritten_at'),
  rewriteError: text('rewrite_error'),
  postedAt: ts('posted_at').notNull(),
  expiresAt: ts('expires_at').notNull(),
  fingerprint: text('fingerprint'),
  qualityScore: smallint('quality_score'),
  qualityFlags: text('quality_flags').array().notNull().default(sql`'{}'`),
  status: jobStatusEnum('status').notNull(),
  duplicateOf: text('duplicate_of'),
  reviewedBy: uuid('reviewed_by').references(() => users.id),
  createdBy: uuid('created_by').references(() => users.id),
  firstSeenAt: ts('first_seen_at').notNull().defaultNow(),
  lastSeenAt: ts('last_seen_at').notNull().defaultNow(),
  search: tsvector('search').generatedAlwaysAs(sql`
    setweight(to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(title_ar, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(display_employer, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(description, '') || ' ' || coalesce(description_ar, '')), 'C')`),
}, (t) => [
  index('jobs_browse').on(t.status, t.country, t.level, t.postedAt),
  index('jobs_fingerprint').on(t.fingerprint),
  index('jobs_source').on(t.sourceId, t.status),
  index('jobs_search').using('gin', t.search),
  index('jobs_title_trgm').using('gin', sql`${t.title} gin_trgm_ops`),
]);

export const ingestionRuns = pgTable('ingestion_runs', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  sourceId: text('source_id').notNull().references(() => jobSources.id),
  startedAt: ts('started_at').notNull(),
  fetched: integer('fetched'), inserted: integer('inserted'), updated: integer('updated'),
  duplicates: integer('duplicates'), held: integer('held'), rejected: integer('rejected'), expired: integer('expired'),
  error: text('error'),
  ms: integer('ms'),
}, (t) => [index('runs_source').on(t.sourceId, t.id)]);

export const applicationStatusEnum = pgEnum('application_status', ['applied', 'viewed', 'shortlisted', 'interview', 'offer', 'hired', 'rejected', 'withdrawn']);
export const applicationViaEnum = pgEnum('application_via', ['manual', 'agent', 'staff', 'swipe']);
export const applications = pgTable('applications', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  jobId: text('job_id').notNull().references(() => jobs.id),
  resumeId: uuid('resume_id').references(() => resumes.id),
  resumeVersionId: uuid('resume_version_id').references(() => resumeVersions.id),
  via: applicationViaEnum('via').notNull().default('manual'),
  agentId: uuid('agent_id'),
  status: applicationStatusEnum('status').notNull().default('applied'),
  note: text('note'),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [
  uniqueIndex('applications_user_job_uq').on(t.userId, t.jobId), // HLD: unique application key per seeker/job
  index('applications_job').on(t.jobId, t.status),
]);

/** One row per seeker and job they swiped in the Discover deck. The swipes teach the recommendations. */
export const swipeActionEnum = pgEnum('swipe_action', ['pass', 'like']);
export const jobSwipes = pgTable('job_swipes', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  jobId: text('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  action: swipeActionEnum('action').notNull(),
  applicationId: uuid('application_id'),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.userId, t.jobId] }), index('job_swipes_user').on(t.userId, t.createdAt)]);

export const applicationHistory = pgTable('application_history', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  fromStatus: applicationStatusEnum('from_status'),
  toStatus: applicationStatusEnum('to_status').notNull(),
  actorId: uuid('actor_id').references(() => users.id),
  note: text('note'),
  createdAt: created(),
});

// ---------- Automation: Career Navigator & agency submissions ----------
export const agentStatusEnum = pgEnum('agent_status', ['active', 'paused', 'deleted']);
export const jobAgents = pgTable('job_agents', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  entitlementId: uuid('entitlement_id').references(() => entitlements.id),
  name: text('name').notNull(),
  countries: text('countries').array().notNull(), // ISO-2, GCC only
  industry: text('industry'),
  status: agentStatusEnum('status').notNull().default('active'),
  lastRunAt: ts('last_run_at'),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [index('agents_status').on(t.status, t.lastRunAt)]);

export const agentRoles = pgTable('agent_roles', {
  id: id(),
  agentId: uuid('agent_id').notNull().references(() => jobAgents.id, { onDelete: 'cascade' }),
  title: text('title').notNull(), // max 8 per agent, enforced in the service
});

export const agentRuns = pgTable('agent_runs', {
  id: id(),
  agentId: uuid('agent_id').notNull().references(() => jobAgents.id, { onDelete: 'cascade' }),
  startedAt: ts('started_at').notNull().defaultNow(),
  finishedAt: ts('finished_at'),
  matched: integer('matched').notNull().default(0),
  applied: integer('applied').notNull().default(0),
  skipped: jsonb('skipped').notNull().default(sql`'{}'::jsonb`),
  error: text('error'),
});

export const agencyContacts = pgTable('agency_contacts', {
  id: id(),
  agency: text('agency').notNull(),
  location: text('location').notNull(),
  email: text('email').notNull(),
  approved: boolean('approved').notNull().default(true),
  createdAt: created(),
}, (t) => [uniqueIndex('agency_email_uq').on(t.email)]);

export const submissionCampaigns = pgTable('submission_campaigns', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  entitlementId: uuid('entitlement_id').notNull().references(() => entitlements.id),
  resumeId: uuid('resume_id').notNull().references(() => resumes.id),
  locations: text('locations').array().notNull(),
  status: text('status').notNull().default('queued'),
  createdAt: created(),
});

export const submissionStatusEnum = pgEnum('submission_status', ['queued', 'sent', 'delivered', 'bounced', 'complained', 'failed', 'suppressed']);
export const submissionLogs = pgTable('submission_logs', {
  id: id(),
  campaignId: uuid('campaign_id').notNull().references(() => submissionCampaigns.id, { onDelete: 'cascade' }),
  agencyContactId: uuid('agency_contact_id').notNull().references(() => agencyContacts.id),
  submissionKey: text('submission_key').notNull(), // campaign:recipient, prevents duplicate sends on retry
  status: submissionStatusEnum('status').notNull().default('queued'),
  providerMessageId: text('provider_message_id'),
  error: text('error'),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('submission_key_uq').on(t.submissionKey)]);

export const suppressionList = pgTable('suppression_list', {
  email: text('email').primaryKey(),
  reason: text('reason').notNull(), // unsubscribe | bounce | complaint | manual
  createdAt: created(),
});

// ---------- CRM ----------
export const leadStatusEnum = pgEnum('lead_status', ['new', 'contacted', 'qualified', 'customer', 'lost']);
export const leads = pgTable('leads', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  emailNorm: text('email_norm'),
  phoneNorm: text('phone_norm'),
  name: text('name'),
  source: text('source').notNull(), // registration | application | purchase | contact_form | ingestion_apply
  status: leadStatusEnum('status').notNull().default('new'),
  ownerId: uuid('owner_id').references(() => users.id),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [
  uniqueIndex('leads_email_uq').on(t.emailNorm),
  index('leads_phone').on(t.phoneNorm),
  index('leads_owner').on(t.ownerId, t.status),
]);

export const leadAssignments = pgTable('lead_assignments', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  leadId: uuid('lead_id').notNull().references(() => leads.id, { onDelete: 'cascade' }),
  fromOwnerId: uuid('from_owner_id').references(() => users.id),
  toOwnerId: uuid('to_owner_id').references(() => users.id),
  byUserId: uuid('by_user_id').references(() => users.id),
  createdAt: created(),
});

export const leadActivities = pgTable('lead_activities', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  leadId: uuid('lead_id').notNull().references(() => leads.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(), // note | status | registered | applied | purchased | email
  actorId: uuid('actor_id').references(() => users.id),
  body: jsonb('body').notNull().default(sql`'{}'::jsonb`),
  createdAt: created(),
}, (t) => [index('lead_activities_lead').on(t.leadId, t.createdAt)]);

// ---------- Commerce ----------
export const entitlementKindEnum = pgEnum('entitlement_kind', [
  'resume_writing', 'linkedin_optimization', 'interview_prep', 'career_navigator', 'leadership_aid', 'ai_cv_tailoring',
]);
export const servicePlans = pgTable('service_plans', {
  code: text('code').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  priceMinor: integer('price_minor').notNull(),
  currency: char('currency', { length: 3 }).notNull().default('AED'),
  grants: jsonb('grants').notNull(), // [{ kind, quota?, days? }]
  active: boolean('active').notNull().default(true),
  sort: smallint('sort').notNull().default(0),
});

export const discountCodes = pgTable('discount_codes', {
  code: text('code').primaryKey(),
  percentOff: smallint('percent_off'),
  amountOffMinor: integer('amount_off_minor'),
  validFrom: ts('valid_from'),
  validTo: ts('valid_to'),
  maxRedemptions: integer('max_redemptions'),
  redemptions: integer('redemptions').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

export const carts = pgTable('carts', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('open'), // open | ordered
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('carts_open_uq').on(t.userId).where(sql`status = 'open'`)]);

export const cartItems = pgTable('cart_items', {
  cartId: uuid('cart_id').notNull().references(() => carts.id, { onDelete: 'cascade' }),
  planCode: text('plan_code').notNull().references(() => servicePlans.code),
  quantity: smallint('quantity').notNull().default(1),
}, (t) => [primaryKey({ columns: [t.cartId, t.planCode] })]);

export const orderStatusEnum = pgEnum('order_status', ['pending', 'paid', 'failed', 'cancelled', 'refunded']);
export const orders = pgTable('orders', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id),
  status: orderStatusEnum('status').notNull().default('pending'),
  subtotalMinor: integer('subtotal_minor').notNull(),
  discountMinor: integer('discount_minor').notNull().default(0),
  totalMinor: integer('total_minor').notNull(),
  currency: char('currency', { length: 3 }).notNull(),
  discountCode: text('discount_code'),
  paidAt: ts('paid_at'),
  createdAt: created(),
}, (t) => [index('orders_user').on(t.userId, t.createdAt)]);

export const orderItems = pgTable('order_items', {
  id: id(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  planCode: text('plan_code').notNull().references(() => servicePlans.code),
  nameEn: text('name_en').notNull(),
  unitPriceMinor: integer('unit_price_minor').notNull(),
  quantity: smallint('quantity').notNull(),
});

export const paymentStatusEnum = pgEnum('payment_status', ['created', 'pending', 'succeeded', 'failed', 'cancelled', 'unknown']);
export const payments = pgTable('payments', {
  id: id(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  provider: text('provider').notNull(),
  providerRef: text('provider_ref'),
  paymentUrl: text('payment_url'),
  status: paymentStatusEnum('status').notNull().default('created'),
  amountMinor: integer('amount_minor').notNull(),
  currency: char('currency', { length: 3 }).notNull(),
  raw: jsonb('raw'),
  createdAt: created(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('payments_provider_ref_uq').on(t.provider, t.providerRef)]);

/** Every inbound webhook, keyed by the provider's event id, so replays are no-ops. */
export const webhookEvents = pgTable('webhook_events', {
  provider: text('provider').notNull(),
  eventId: text('event_id').notNull(),
  payload: jsonb('payload').notNull(),
  receivedAt: ts('received_at').notNull().defaultNow(),
  processedAt: ts('processed_at'),
}, (t) => [primaryKey({ columns: [t.provider, t.eventId] })]);

export const invoices = pgTable('invoices', {
  id: id(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  provider: text('provider').notNull(),
  providerRef: text('provider_ref'),
  number: text('number'),
  url: text('url'),
  status: text('status').notNull().default('pending'), // pending | issued | failed
  attempts: smallint('attempts').notNull().default(0),
  lastError: text('last_error'),
  createdAt: created(),
}, (t) => [uniqueIndex('invoices_order_uq').on(t.orderId)]);

export const entitlements = pgTable('entitlements', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').references(() => orders.id),
  kind: entitlementKindEnum('kind').notNull(),
  quotaTotal: integer('quota_total'), // null = unlimited within period
  quotaUsed: integer('quota_used').notNull().default(0),
  startsAt: ts('starts_at').notNull().defaultNow(),
  expiresAt: ts('expires_at'),
  status: text('status').notNull().default('active'), // active | expired | revoked
  grantedBy: uuid('granted_by').references(() => users.id), // admin grant, audited
  createdAt: created(),
}, (t) => [
  index('entitlements_user_kind').on(t.userId, t.kind, t.status),
  uniqueIndex('entitlements_order_kind_uq').on(t.orderId, t.kind),
]);

// ---------- AI ----------
export const aiRequests = pgTable('ai_requests', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }), // null for platform jobs (job_rewrite)
  kind: text('kind').notNull(), // tailor_cv | summary | cover_email | job_rewrite
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  promptVersion: text('prompt_version').notNull(),
  status: text('status').notNull().default('queued'), // queued | running | succeeded | failed | rejected
  input: jsonb('input').notNull(), // ids only, never raw CV text
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  costMicroUsd: integer('cost_micro_usd'),
  error: text('error'),
  createdAt: created(),
  finishedAt: ts('finished_at'),
}, (t) => [index('ai_requests_user').on(t.userId, t.createdAt), index('ai_requests_month').on(t.createdAt)]);

// ---------- Operations ----------
export const auditLogs = pgTable('audit_logs', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  actorId: uuid('actor_id').references(() => users.id),
  action: text('action').notNull(), // e.g. lead.transfer, resume.download, crm.export, entitlement.grant
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  meta: jsonb('meta').notNull().default(sql`'{}'::jsonb`),
  ip: text('ip'),
  createdAt: created(),
}, (t) => [index('audit_entity').on(t.entity, t.entityId), index('audit_actor').on(t.actorId, t.createdAt)]);

export const notifications = pgTable('notifications', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  payload: jsonb('payload').notNull(),
  readAt: ts('read_at'),
  createdAt: created(),
}, (t) => [index('notifications_user').on(t.userId, t.createdAt)]);

/** Transactional outbox: written in the same transaction as the business change, drained by workers. */
export const outboxEvents = pgTable('outbox_events', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  topic: text('topic').notNull(),
  payload: jsonb('payload').notNull(),
  attempts: smallint('attempts').notNull().default(0),
  lastError: text('last_error'),
  availableAt: ts('available_at').notNull().defaultNow(),
  processedAt: ts('processed_at'),
  createdAt: created(),
}, (t) => [index('outbox_pending').on(t.availableAt).where(sql`processed_at IS NULL`)]);
