// Source tiers 3 and 4: company career pages without a feed, and government job portals.
// Strategy, cheapest first:
//   1. JSON-LD JobPosting data (most career sites publish it for Google Jobs)
//   2. RSS / Atom feed (common on government portals)
//   3. CSS selectors on a page rendered by Playwright (last resort, needs `npm i playwright`)
import { httpText } from '../http.ts';
import { extractJsonLdJobs, findJobLinks, htmlToText, parseRss } from '../html.ts';
import type { RawJob, SourceConfig } from '../types.ts';

export async function careerPage(src: SourceConfig): Promise<RawJob[]> {
  const mode = src.mode ?? 'jsonld';
  if (mode === 'rss') return fromRss(src);
  if (mode === 'selectors') return fromSelectors(src);
  return fromJsonLd(src);
}

/** Government portals use the same strategies; kept separate so they get their own defaults. */
export async function govPortal(src: SourceConfig): Promise<RawJob[]> {
  return careerPage({ rateLimitMs: 4000, ...src, mode: src.mode ?? 'rss' });
}

async function getHtml(src: SourceConfig, url: string, fixture?: string): Promise<string> {
  if (src.render && process.env.KC_OFFLINE !== '1') return renderWithPlaywright(url);
  return httpText(url, { checkRobots: true, rateLimitMs: src.rateLimitMs ?? 3000, fixture });
}

async function fromJsonLd(src: SourceConfig): Promise<RawJob[]> {
  const listing = await getHtml(src, src.url!, src.fixture);
  let postings = extractJsonLdJobs(listing);
  // Listing page with links only: open each job page and read its JSON-LD.
  if (!postings.length && process.env.KC_OFFLINE !== '1') {
    const links = findJobLinks(listing, src.url!).slice(0, src.maxJobs ?? 50);
    for (const link of links) {
      try {
        const page = await getHtml(src, link);
        for (const p of extractJsonLdJobs(page)) postings.push({ url: link, ...p });
      } catch { /* skip one bad page, keep going */ }
    }
  }
  return postings.slice(0, src.maxJobs ?? 500).map((p) => jsonLdToRaw(src, p));
}

export function jsonLdToRaw(src: SourceConfig, p: any): RawJob {
  const locs = ([] as any[]).concat(p.jobLocation ?? []);
  const locationText = locs
    .map((l) => {
      const a = l?.address ?? l;
      if (typeof a === 'string') return a;
      const country = typeof a?.addressCountry === 'object' ? a.addressCountry?.name : a?.addressCountry;
      return [a?.addressLocality, a?.addressRegion, country].filter(Boolean).join(', ');
    })
    .filter(Boolean)
    .join('; ');
  const sal = p.baseSalary?.value ?? p.baseSalary;
  const id = p.identifier?.value ?? p.identifier ?? p.url ?? `${p.title}|${p.datePosted}`;
  return {
    sourceId: src.id,
    externalId: String(typeof id === 'object' ? JSON.stringify(id) : id),
    title: htmlToText(p.title),
    employer: p.hiringOrganization?.name ?? src.employer,
    url: p.url ?? src.url!,
    applyUrl: p.directApply ? p.url : p.url ?? src.url,
    locationText,
    descriptionHtml: p.description,
    employmentType: [].concat(p.employmentType ?? []).join(', ') || undefined,
    experienceText: p.experienceRequirements?.monthsOfExperience
      ? `${Math.round(p.experienceRequirements.monthsOfExperience / 12)} years`
      : typeof p.experienceRequirements === 'string' ? p.experienceRequirements : undefined,
    salary: sal && (sal.minValue || sal.value || sal.maxValue)
      ? {
          min: Number(sal.minValue ?? sal.value) || undefined,
          max: Number(sal.maxValue ?? sal.value) || undefined,
          currency: p.baseSalary?.currency,
          period: sal.unitText,
        }
      : undefined,
    postedAt: p.datePosted,
    validThrough: p.validThrough,
    remote: p.jobLocationType === 'TELECOMMUTE',
  };
}

async function fromRss(src: SourceConfig): Promise<RawJob[]> {
  const xml = await httpText(src.url!, { checkRobots: true, rateLimitMs: src.rateLimitMs ?? 4000, fixture: src.fixture });
  return parseRss(xml)
    .slice(0, src.maxJobs ?? 500)
    .map((it) => {
      // Portals often put "Title - Entity - City" in the title, and location/closing date in the body.
      const text = htmlToText(it.description);
      const loc = text.match(/(?:location|city|emirate|work location)\s*[:\-]\s*([^\n]+)/i)?.[1];
      const close = text.match(/(?:closing|deadline|apply by|last date)[^:\n]*[:\-]\s*([^\n]+)/i)?.[1];
      const closeDate = close ? new Date(close) : null;
      return {
        sourceId: src.id,
        externalId: it.guid || it.link,
        title: it.title,
        employer: text.match(/(?:entity|organi[sz]ation|employer|department)\s*[:\-]\s*([^\n]+)/i)?.[1]?.trim() ?? src.employer,
        url: it.link,
        applyUrl: it.link,
        locationText: loc?.trim(),
        descriptionHtml: it.description,
        postedAt: it.pubDate ? safeIso(it.pubDate) : undefined,
        validThrough: closeDate && !isNaN(+closeDate) ? closeDate.toISOString() : undefined,
      } satisfies RawJob;
    });
}

async function fromSelectors(src: SourceConfig): Promise<RawJob[]> {
  const s = src.selectors;
  if (!s) throw new Error(`${src.id}: mode "selectors" needs a selectors block`);
  const pw = await loadPlaywright();
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage({ userAgent: (await import('../http.ts')).USER_AGENT });
    await page.goto(src.url!, { waitUntil: 'networkidle', timeout: 45_000 });
    const rows: any[] = await page.$$eval(
      s.item,
      (els: Element[], sel: any) =>
        els.map((el) => {
          const q = (k?: string) => (k ? (el.querySelector(k) as HTMLElement | null) : null);
          const link = q(sel.link) as HTMLAnchorElement | null;
          return {
            title: q(sel.title)?.innerText?.trim() ?? '',
            href: link?.href ?? '',
            location: q(sel.location)?.innerText?.trim(),
            date: q(sel.date)?.innerText?.trim(),
            description: q(sel.description)?.innerHTML,
          };
        }),
      s,
    );
    return rows
      .filter((r) => r.title && r.href)
      .slice(0, src.maxJobs ?? 500)
      .map((r) => ({
        sourceId: src.id,
        externalId: r.href,
        title: r.title,
        employer: src.employer,
        url: r.href,
        applyUrl: r.href,
        locationText: r.location,
        descriptionHtml: r.description,
        postedAt: r.date ? safeIso(r.date) : undefined,
      }));
  } finally {
    await browser.close();
  }
}

async function renderWithPlaywright(url: string): Promise<string> {
  const pw = await loadPlaywright();
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45_000 });
    return await page.content();
  } finally {
    await browser.close();
  }
}

async function loadPlaywright(): Promise<any> {
  try {
    return await import('playwright');
  } catch {
    throw new Error('This source needs a browser. Run `npm install playwright && npx playwright install chromium`.');
  }
}

function safeIso(s: string): string | undefined {
  const d = new Date(s);
  return isNaN(+d) ? undefined : d.toISOString();
}
