// Source tier 1: public job feeds of applicant tracking systems.
// These are published by the employers themselves for job boards to read.
import { httpJson } from '../http.ts';
import type { RawJob, SourceConfig } from '../types.ts';

const fx = (src: SourceConfig, suffix = '') =>
  src.fixture ? src.fixture.replace(/(\.\w+)$/, `${suffix}$1`) : undefined;

// ---------- Greenhouse ----------
// GET https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true
// Boards hosted in Greenhouse's EU region (job-boards.eu.greenhouse.io) use boards-api.eu.greenhouse.io: set "region": "eu".
export async function greenhouse(src: SourceConfig): Promise<RawJob[]> {
  const host = src.region === 'eu' ? 'boards-api.eu.greenhouse.io' : 'boards-api.greenhouse.io';
  const url = `https://${host}/v1/boards/${src.board}/jobs?content=true`;
  const data = await httpJson<{ jobs: any[] }>(url, { fixture: src.fixture, rateLimitMs: src.rateLimitMs });
  return (data.jobs ?? []).map((j) => ({
    sourceId: src.id,
    externalId: String(j.id),
    title: j.title,
    employer: src.employer,
    url: j.absolute_url,
    applyUrl: j.absolute_url,
    locationText: j.location?.name ?? j.offices?.map((o: any) => o.location || o.name).join('; '),
    descriptionHtml: j.content,
    department: j.departments?.[0]?.name,
    postedAt: j.first_published ?? j.updated_at,
    employmentType: metaValue(j.metadata, /employment|job type/i),
  }));
}

function metaValue(meta: any[] | undefined, key: RegExp): string | undefined {
  const m = meta?.find((x) => key.test(x?.name ?? ''));
  return typeof m?.value === 'string' ? m.value : undefined;
}

// ---------- Lever ----------
// GET https://api.lever.co/v0/postings/{board}?mode=json
export async function lever(src: SourceConfig): Promise<RawJob[]> {
  const url = `https://api.lever.co/v0/postings/${src.board}?mode=json`;
  const data = await httpJson<any[]>(url, { fixture: src.fixture, rateLimitMs: src.rateLimitMs });
  return (data ?? []).map((j) => {
    const lists = (j.lists ?? []).map((l: any) => `<h3>${l.text}</h3><ul>${l.content}</ul>`).join('');
    return {
      sourceId: src.id,
      externalId: j.id,
      title: j.text,
      employer: src.employer,
      url: j.hostedUrl,
      applyUrl: j.applyUrl ?? j.hostedUrl,
      locationText: j.categories?.allLocations?.join('; ') ?? j.categories?.location,
      descriptionHtml: `${j.description ?? ''}${lists}${j.additional ?? ''}`,
      department: j.categories?.team ?? j.categories?.department,
      employmentType: j.categories?.commitment,
      postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : undefined,
      remote: j.workplaceType === 'remote',
      salary: j.salaryRange
        ? { min: j.salaryRange.min, max: j.salaryRange.max, currency: j.salaryRange.currency, period: j.salaryRange.interval }
        : undefined,
    } satisfies RawJob;
  });
}

// ---------- SmartRecruiters ----------
// GET https://api.smartrecruiters.com/v1/companies/{board}/postings  (list)
// GET https://api.smartrecruiters.com/v1/companies/{board}/postings/{id} (detail with job ad)
export async function smartrecruiters(src: SourceConfig): Promise<RawJob[]> {
  const base = `https://api.smartrecruiters.com/v1/companies/${src.board}/postings`;
  const out: RawJob[] = [];
  let offset = 0;
  const max = src.maxJobs ?? 500;
  for (;;) {
    const page = await httpJson<{ content: any[]; totalFound: number }>(`${base}?limit=100&offset=${offset}`, {
      fixture: src.fixture, rateLimitMs: src.rateLimitMs,
    });
    for (const p of page.content ?? []) {
      let detail: any = null;
      try {
        detail = await httpJson(`${base}/${p.id}`, { fixture: fx(src, '.detail'), rateLimitMs: src.rateLimitMs });
      } catch { /* list data is still usable */ }
      const sections = detail?.jobAd?.sections ?? {};
      const html = ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
        .map((k) => sections[k] && `<h3>${sections[k].title}</h3>${sections[k].text}`)
        .filter(Boolean)
        .join('');
      const loc = p.location ?? {};
      out.push({
        sourceId: src.id,
        externalId: p.id,
        title: p.name,
        employer: p.company?.name ?? src.employer,
        url: detail?.postingUrl ?? `https://jobs.smartrecruiters.com/${src.board}/${p.id}`,
        applyUrl: detail?.applyUrl ?? detail?.postingUrl,
        locationText: [loc.city, loc.region, loc.country?.toUpperCase()].filter(Boolean).join(', '),
        descriptionHtml: html,
        department: p.department?.label ?? p.function?.label,
        employmentType: p.typeOfEmployment?.label,
        experienceText: p.experienceLevel?.label,
        postedAt: p.releasedDate,
        remote: !!loc.remote,
      });
      if (out.length >= max) return out;
    }
    offset += 100;
    if (!page.content?.length || offset >= (page.totalFound ?? 0) || src.fixture) break;
  }
  return out;
}

// ---------- Workday ----------
// POST https://{host}/wday/cxs/{tenant}/{site}/jobs   (list, 20 per page)
// GET  https://{host}/wday/cxs/{tenant}/{site}{externalPath} (detail)
export async function workday(src: SourceConfig): Promise<RawJob[]> {
  const w = src.workday!;
  const api = `https://${w.host}/wday/cxs/${w.tenant}/${w.site}`;
  const max = src.maxJobs ?? 200;
  const out: RawJob[] = [];
  for (let offset = 0; offset < max; offset += 20) {
    const page = await httpJson<{ total: number; jobPostings: any[] }>(`${api}/jobs`, {
      method: 'POST',
      body: { appliedFacets: {}, limit: 20, offset, searchText: '' },
      fixture: src.fixture,
      rateLimitMs: src.rateLimitMs ?? 2000,
    });
    for (const p of page.jobPostings ?? []) {
      let info: any = {};
      try {
        info = (await httpJson<any>(`${api}${p.externalPath}`, {
          fixture: fx(src, '.detail'), rateLimitMs: src.rateLimitMs ?? 2000,
        })).jobPostingInfo ?? {};
      } catch { /* keep list data */ }
      out.push({
        sourceId: src.id,
        externalId: info.jobReqId ?? p.bulletFields?.[0] ?? p.externalPath,
        title: info.title ?? p.title,
        employer: src.employer,
        url: info.externalUrl ?? `https://${w.host}/${w.site}${p.externalPath}`,
        applyUrl: info.externalUrl,
        locationText: info.location ?? p.locationsText,
        descriptionHtml: info.jobDescription,
        employmentType: info.timeType,
        postedAt: info.startDate ?? relativeWorkdayDate(p.postedOn),
      });
    }
    if (!page.jobPostings?.length || offset + 20 >= (page.total ?? 0) || src.fixture) break;
  }
  return out;
}

/** Workday lists dates as "Posted Today", "Posted 3 Days Ago", "Posted 30+ Days Ago". */
export function relativeWorkdayDate(s: string | undefined, now = new Date()): string | undefined {
  if (!s) return undefined;
  const d = new Date(now);
  if (/today/i.test(s)) return d.toISOString();
  if (/yesterday/i.test(s)) { d.setUTCDate(d.getUTCDate() - 1); return d.toISOString(); }
  const n = s.match(/(\d+)\+?\s*day/i);
  if (n) { d.setUTCDate(d.getUTCDate() - Number(n[1])); return d.toISOString(); }
  return undefined;
}

// ---------- Workable ----------
// GET https://apply.workable.com/api/v1/widget/accounts/{board}?details=true
// The public widget feed Workable provides for showing a company's jobs on other sites. Common with GCC scale-ups.
export async function workable(src: SourceConfig): Promise<RawJob[]> {
  const url = `https://apply.workable.com/api/v1/widget/accounts/${src.board}?details=true`;
  const data = await httpJson<{ name?: string; jobs: any[] }>(url, { fixture: src.fixture, rateLimitMs: src.rateLimitMs });
  return (data.jobs ?? []).slice(0, src.maxJobs ?? 500).map((j) => {
    const locs: any[] = j.locations?.length ? j.locations : [{ city: j.city, region: j.state, country: j.country }];
    return {
      sourceId: src.id,
      externalId: String(j.shortcode ?? j.code ?? j.url),
      title: j.title,
      employer: src.employer || data.name || '',
      url: j.url ?? j.shortlink,
      applyUrl: j.application_url ?? j.url,
      locationText: locs.map((l) => [l.city, l.region, l.country].filter(Boolean).join(', ')).join('; '),
      descriptionHtml: [j.description, j.requirements, j.benefits].filter(Boolean).join(''),
      department: j.department ?? j.function,
      employmentType: j.employment_type,
      experienceText: j.experience,
      postedAt: j.published_on ?? j.created_at,
      remote: !!j.telecommuting,
    } satisfies RawJob;
  });
}
