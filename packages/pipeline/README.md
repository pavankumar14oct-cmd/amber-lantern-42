# Khaleej Careers: job pipeline

This pipeline collects GCC job listings from other sites, cleans them and publishes them to Khaleej Careers. It is built in TypeScript on Node 22. The proof of concept needs **no installs**: Node 22.18 or newer runs the TypeScript directly, and its built-in SQLite stands in for PostgreSQL.

## Try it (offline, with sample data)

```bash
npm run demo     # runs 6 sample sources, writes out/jobs.json and out/health.html
npm test         # tests: parsing, cleaning, scam checks, duplicates, closing jobs
```

The demo uses saved responses in `fixtures/`, so it works without internet. The sample employers in those files are made up.

## What it covers (sources 1, 3 and 4)

| Tier | Source | How it reads jobs | File |
|---|---|---|---|
| 1 | Employer job feeds on Greenhouse, Lever, Workable, SmartRecruiters and Workday | Each system's public jobs feed (JSON) | `src/adapters/ats.ts` |
| 3 | Company career pages with no feed | The page's JSON-LD job data (what Google Jobs reads), then an RSS feed, then a Playwright browser with CSS selectors as a last resort | `src/adapters/pages.ts` |
| 4 | Government job portals | Same methods as tier 3, with slower request rates and RSS first | `src/adapters/pages.ts` |

Oracle and SuccessFactors career sites usually publish JSON-LD, so they are handled as tier 3 career pages until a dedicated adapter is worth building.

## What happens to each job

1. **Collect.** Adapters fetch listings politely. The bot names itself in its user agent, follows `robots.txt` (including `Crawl-delay`), waits between requests to the same site, and retries only on rate limits or server errors.
2. **Standardise** (`src/normalise.ts`)
   - Location becomes city and country. It covers all six GCC countries, English and Arabic names.
   - Level becomes entry, mid, senior or leadership, judged from the title, then the stated experience level, then years of experience.
   - The job is assigned one of 17 functions.
   - Employment type is detected.
   - Salary is converted to a monthly figure in the posting's own currency. Currencies are never converted.
   - Requisition numbers and trailing locations are removed from titles.
3. **Anonymise** (`src/clean.ts`)
   - Sentences that contain an email address or phone number are removed, along with "WhatsApp your CV" lines, so candidates apply through Khaleej Careers.
   - Sources marked `confidential` show "Confidential employer", the company name is removed from the text, and applications go to our own `/apply/<id>` page, which feeds the CRM.
4. **Quality and scam checks.** Each job gets a score out of 100.
   - **Rejected outright:** asks for a fee, passport or bank details; too good to be true; outside the GCC; older than 60 days.
   - **Lose points:** thin description, unknown location, shouting or "URGENT!!!" titles, personal Gmail contacts, unrealistic salary.
   - **Status:** 60 or more is **live**, under 60 is **held** for a person to review.
5. **Duplicates.** A fingerprint is built from the cleaned title, employer and city, so "Sr. Software Engineer, Falcon Ridge LLC" matches "Senior Software Engineer (Req 2231), Falcon Ridge Logistics". There is also a fuzzy check for reposts with small edits. When two sources have the same job, the employer's own ATS copy wins over a career page, and a career page wins over a portal. Two openings with the same title in one employer's own system are kept, because they are separate vacancies.
6. **Store and close.**
   - A job that disappears from its source is closed on the next run.
   - Jobs also close when their closing date passes, or when the source has not shown them for 45 days.
   - **Safety catch:** if a source suddenly returns far fewer jobs than before (the site changed or blocked us), nothing is closed and the run is flagged.
7. **Publish** (`src/publish.ts`)
   - `out/jobs.json` is the public feed for the website. It never includes the real employer of a confidential job.
   - If `KC_CRM_WEBHOOK` is set, new and changed jobs are sent to the CRM.
   - `out/health.html` is a status page. It shows each source's last run, which sources are failing (and how many runs in a row), and the held and rejected jobs with their reasons.

## The starter list

`config/sources.json` holds 29 researched GCC sources: 13 employer feeds (Greenhouse, Lever, Workable) that are switched on, 15 large employers' career pages and 1 government portal that stay off until checked. Run `npm run run` on a machine with normal internet to pull them.

## Adding a real source

1. Get the employer's or portal's careers URL.
2. Run `npm run check -- https://their-site.com/careers`. It says whether `robots.txt` allows it, whether the page has JSON-LD job data or an RSS feed, and which setup to use.
3. Add an entry to `config/sources.json`. There are templates for every kind. Set `enabled: true`.
4. Run `npm run run -- --source <id>` and look at `out/health.html`.

For ATS feeds you only need the board name from the careers link:

| System | Careers link looks like | Config to set |
|---|---|---|
| Greenhouse | `boards.greenhouse.io/<token>` | `board` |
| Lever | `jobs.lever.co/<slug>` | `board` |
| Greenhouse (EU) | `job-boards.eu.greenhouse.io/<token>` | `board` and `"region": "eu"` |
| Workable | `apply.workable.com/<account>` | `board` |
| SmartRecruiters | `jobs.smartrecruiters.com/<id>` | `board` |
| Workday | `<tenant>.wd3.myworkdayjobs.com/<site>` | the `workday` block |

## Running it on a schedule

- `npm run schedule` keeps running. ATS feeds are collected every 2 hours, Workday every 4 hours, and career pages and portals every 12 hours.
- In production, `src/queue.ts` does the same with **BullMQ and Redis** (ElastiCache), with retries and backoff. Run `npm install bullmq` and set `REDIS_URL`.
- `db/schema.postgres.sql` is the **PostgreSQL** schema for RDS. It uses the same tables, plus full-text search and `pg_trgm` for typo-tolerant title search. Swapping `src/store.ts` from SQLite to Postgres keeps the same method names.
- Career pages that only show jobs after JavaScript runs need Playwright: `npm install playwright && npx playwright install chromium`.

## Settings (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `KC_SOURCES` | `config/sources.json` | Source list |
| `KC_DB` | `data/jobs.db` | Database file |
| `KC_SITE_URL` | `https://khaleejcareers.com` | Used for our own apply links |
| `KC_CRM_WEBHOOK`, `KC_CRM_TOKEN` | unset | Where to send new and changed jobs |
| `KC_USER_AGENT` | `KhaleejCareersBot/1.0 (+https://khaleejcareers.com/bot)` | Bot name. Publish a short `/bot` page explaining it. |
| `KC_OFFLINE` | unset | `1` uses the fixtures instead of the internet |

## Ground rules

- Only sources someone on our side has approved are enabled. The Postgres `sources` table records who approved each one and when.
- Respect `robots.txt` and each site's terms. Skip portals that need a login or that forbid reuse.
- Every job links back to the original posting. We do not copy logos.
- Remove a source within a day if its owner asks.
- Personal contact details are never published.

## Still open

- The client's list of approved APIs and partners (tier 2), and the first list of target employers and portals.
- Whether held jobs get reviewed in the CRM or in a small admin page.
- An AI fallback for career pages with no structured data. The plan is a low-cost model, run only when JSON-LD, RSS and selectors all fail.
