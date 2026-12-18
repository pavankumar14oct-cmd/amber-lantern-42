import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.KC_OFFLINE = '1';

const { parseRobots } = await import('../src/http.ts');
const { extractJsonLdJobs, htmlToText, parseRss } = await import('../src/html.ts');
const { parseLocation, inferLevel, inferFunction, parseSalaryText, cleanTitle } = await import('../src/normalise.ts');
const { anonymise, assessQuality, fingerprint } = await import('../src/clean.ts');
const { relativeWorkdayDate } = await import('../src/adapters/ats.ts');
const { runSource } = await import('../src/pipeline.ts');
const { Store } = await import('../src/store.ts');

const NOW = new Date('2026-12-01T09:00:00Z');
const sources = JSON.parse(readFileSync('config/sources.demo.json', 'utf8')).sources;

test('robots.txt rules', () => {
  const r = parseRobots('User-agent: *\nDisallow: /admin\nAllow: /admin/jobs\nDisallow: /*.pdf$\nCrawl-delay: 5');
  assert.equal(r.allows('/careers'), true);
  assert.equal(r.allows('/admin/x'), false);
  assert.equal(r.allows('/admin/jobs/1'), true);
  assert.equal(r.allows('/file.pdf'), false);
  assert.equal(r.crawlDelayMs, 5000);
  const named = parseRobots('User-agent: *\nAllow: /\n\nUser-agent: KhaleejCareersBot\nDisallow: /');
  assert.equal(named.allows('/careers'), false);
});

test('html helpers', () => {
  assert.equal(htmlToText('&lt;p&gt;Hello &amp;amp; welcome&lt;/p&gt;'), 'Hello & welcome');
  assert.equal(extractJsonLdJobs(readFileSync('fixtures/careerpage.html', 'utf8')).length, 2);
  assert.equal(parseRss(readFileSync('fixtures/govportal.rss', 'utf8'))[0].guid, 'GOV-1001');
});

test('locations', () => {
  assert.deepEqual(parseLocation('Dubai, United Arab Emirates'), { city: 'Dubai', country: 'AE' });
  assert.deepEqual(parseLocation('الرياض'), { city: 'Riyadh', country: 'SA' });
  assert.deepEqual(parseLocation('London; Dubai'), { city: 'Dubai', country: 'AE' });
  assert.equal(parseLocation('KSA').country, 'SA');
  assert.equal(parseLocation('Bengaluru, India').foreign, true);
  assert.equal(parseLocation('', 'QA').country, 'QA');
});

test('levels and functions', () => {
  assert.equal(inferLevel('Graduate Trainee Engineer'), 'entry');
  assert.equal(inferLevel('Assistant Manager - Finance'), 'mid');
  assert.equal(inferLevel('Sr. Accountant'), 'senior');
  assert.equal(inferLevel('Chief Financial Officer'), 'leadership');
  assert.equal(inferLevel('Head of Sales'), 'leadership');
  assert.equal(inferLevel('Accountant', '', 'Minimum 8 years of experience'), 'senior');
  assert.equal(inferFunction('Staff Nurse - ICU'), 'Healthcare');
  assert.equal(inferFunction('Quantity Surveyor'), 'Engineering & Construction');
  assert.equal(cleanTitle('Senior Software Engineer (Req 2231)'), 'Senior Software Engineer');
  assert.equal(cleanTitle('Sales Executive - Dubai, UAE'), 'Sales Executive');
});

test('salary to monthly', () => {
  assert.deepEqual(parseSalaryText('Salary: AED 15,000 - 20,000 per month'), { min: 15000, max: 20000, currency: 'AED' });
  assert.deepEqual(parseSalaryText('Package: SAR 240,000 per annum'), { min: 20000, max: 20000, currency: 'SAR' });
  assert.deepEqual(parseSalaryText('salary 25k-30k AED'), { min: 25000, max: 30000, currency: 'AED' });
  assert.equal(parseSalaryText('We need 5 years of experience and have 500 employees'), null);
});

test('anonymise removes contact details but keeps salary numbers', () => {
  const out = anonymise('Salary AED 15,000 - 20,000.\nQuestions? email hr@x.com or call +971 50 123 4567.\nWhatsApp your CV to 0501234567\nGreat team.');
  assert.match(out, /15,000 - 20,000/);
  assert.doesNotMatch(out, /@|4567|WhatsApp/);
  assert.match(out, /Great team/);
  assert.equal(anonymise('Acme LLC is hiring. Join Acme.', { employer: 'Acme', confidential: true }), 'the company LLC is hiring. Join the company.');
});

test('scam checks', () => {
  const base = { country: 'AE', remote: false, postedAt: NOW.toISOString(), expiresAt: NOW.toISOString(), salaryMonthlyMax: null, salaryCurrency: null, employer: 'X' };
  const long = 'A real description of the job. '.repeat(30);
  assert.equal(assessQuality({ ...base, title: 'Driver', descriptionRaw: long + 'Pay a visa processing fee.', description: long }, NOW).status, 'rejected');
  assert.equal(assessQuality({ ...base, title: 'Driver', descriptionRaw: long, description: long }, NOW).status, 'live');
  assert.equal(assessQuality({ ...base, title: 'Driver', descriptionRaw: 'Driver.', description: 'Driver.' }, NOW).status, 'held');
});

test('workday relative dates', () => {
  assert.equal(relativeWorkdayDate('Posted 3 Days Ago', NOW)?.slice(0, 10), '2026-11-28');
  assert.equal(relativeWorkdayDate('Posted 30+ Days Ago', NOW)?.slice(0, 10), '2026-11-01');
});

test('same job from two sources is a duplicate', () => {
  assert.equal(
    fingerprint('Senior Software Engineer', 'Falcon Ridge Logistics', 'Dubai', 'AE'),
    fingerprint('Sr. Software Engineer', 'Falcon Ridge Logistics LLC', 'Dubai', 'AE'),
  );
});

test('full run over all sample sources', async () => {
  const store = new Store(':memory:');
  const results = [];
  for (const s of sources) results.push(await runSource(s, store, NOW));
  assert.ok(results.every((r) => !r.error), JSON.stringify(results.filter((r) => r.error)));
  const counts = store.counts();
  assert.equal(counts.live, 8);
  assert.equal(counts.rejected, 2);   // scam post + London job
  assert.equal(counts.held, 1);       // thin government listing
  assert.equal(counts.duplicate, 1);  // career page copy of the Greenhouse job
  const dup = store.byStatus('duplicate')[0];
  assert.equal(dup.sourceId, 'cp-falconridge');   // the employer's own ATS copy wins
  const conf = store.byStatus('live').find((j) => j.sourceId === 'sr-oasis')!;
  assert.match(conf.id, /^c-[0-9a-f]{20}$/);
  assert.equal(conf.displayEmployer, 'Confidential employer');
  assert.match(conf.applyUrl, /khaleejcareers\.com\/apply\//);
  assert.doesNotMatch(conf.description, /Oasis Analytics/);
  const wk = store.get('wk-sandstone:AB12CD34EF')!;
  assert.deepEqual([wk.city, wk.country, wk.level, wk.status], ['Jeddah', 'SA', 'entry', 'live']);
  const wh = store.get('cp-falconridge:FR-WS-07')!;
  assert.deepEqual([wh.salaryMonthlyMin, wh.salaryMonthlyMax, wh.salaryCurrency], [8000, 10000, 'AED']);

  // Second run: nothing new, nothing closed.
  const again = await runSource(sources[0], store, NOW);
  assert.equal(again.inserted, 0);
  assert.equal(again.expired, 0);

  // A job removed at the source is closed on the next run.
  const gh = { ...sources[0], fixture: 'test/greenhouse.one-removed.json' };
  const after = await runSource(gh, store, NOW);
  assert.equal(after.expired, 1);
  store.close();
});
