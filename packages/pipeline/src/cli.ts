// Command line:
//   node src/cli.ts run [--source <id>] [--kind <kind>]   run enabled sources once, then publish
//   node src/cli.ts schedule                               keep running on each source kind's interval
//   node src/cli.ts check <career-page-url>                is this page allowed and does it carry job data?
//   node src/cli.ts stats                                  counts by status and last run per source
import { readFileSync } from 'node:fs';
import { httpText } from './http.ts';
import { extractJsonLdJobs, findJobLinks } from './html.ts';
import { runSource } from './pipeline.ts';
import { pushToCrm, writeFeed, writeHealthReport } from './publish.ts';
import { Store } from './store.ts';
import type { RunStats, SourceConfig, SourceKind } from './types.ts';

import { INTERVALS } from './intervals.ts';
export { INTERVALS };

/** KC_NOW pins the clock (used by the offline demo so sample dates never go stale). */
const now = () => (process.env.KC_NOW ? new Date(process.env.KC_NOW) : new Date());

function loadSources(): SourceConfig[] {
  const path = process.env.KC_SOURCES ?? 'config/sources.json';
  const list = JSON.parse(readFileSync(path, 'utf8')) as { sources: SourceConfig[] };
  const ids = new Set<string>();
  for (const s of list.sources) {
    if (ids.has(s.id)) throw new Error(`duplicate source id ${s.id}`);
    ids.add(s.id);
  }
  return list.sources;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

/** Runs sources with limited parallelism; sources on the same host never run at the same time. */
export async function runAll(sources: SourceConfig[], store: Store, parallel = 4): Promise<RunStats[]> {
  const byHost = new Map<string, SourceConfig[]>();
  for (const s of sources) {
    const host = s.workday?.host ?? (s.url ? new URL(s.url).host : s.kind);
    byHost.set(host, [...(byHost.get(host) ?? []), s]);
  }
  const lanes = [...byHost.values()];
  const results: RunStats[] = [];
  let next = 0;
  const worker = async () => {
    while (next < lanes.length) {
      const lane = lanes[next++];
      for (const s of lane) {
        const r = await runSource(s, store, now());
        results.push(r);
        log(r);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, lanes.length) }, worker));
  return results;
}

function log(r: RunStats) {
  const tail = r.error ? `  ! ${r.error}` : '';
  console.log(
    `${r.sourceId.padEnd(24)} fetched ${String(r.fetched).padStart(4)}  new ${String(r.inserted).padStart(4)}  upd ${String(r.updated).padStart(4)}  dup ${String(r.duplicates).padStart(3)}  held ${String(r.held).padStart(3)}  rej ${String(r.rejected).padStart(3)}  closed ${String(r.expired).padStart(3)}  ${r.ms}ms${tail}`,
  );
}

async function publish(store: Store, results: RunStats[], since: string) {
  const closed = store.expireByDate(now().toISOString());
  const n = writeFeed(store);
  let pushed = 0;
  try { pushed = await pushToCrm(store, since); } catch (e) { console.error(String(e)); }
  writeHealthReport(store, results);
  console.log(`\nclosed by date ${closed} · live feed ${n} jobs -> out/jobs.json · pushed to CRM ${pushed} · health -> out/health.html`);
}

async function main() {
  const cmd = process.argv[2] ?? 'run';
  if (cmd === 'check') return check(process.argv[3]);
  const store = new Store();
  try {
    if (cmd === 'stats') {
      console.log(store.counts());
      console.table(store.lastRuns().map((r) => ({ source: r.source_id, last: r.started_at, fetched: r.fetched, live: r.live_now, error: r.error ?? '' })));
      return;
    }
    let sources = loadSources().filter((s) => s.enabled);
    const only = arg('source'), kind = arg('kind');
    if (only) sources = sources.filter((s) => s.id === only);
    if (kind) sources = sources.filter((s) => s.kind === kind);
    if (!sources.length) throw new Error('no enabled sources match');

    if (cmd === 'run') {
      const since = now().toISOString();
      const results = await runAll(sources, store);
      await publish(store, results, since);
      if (results.some((r) => r.error)) process.exitCode = 2;
      return;
    }
    if (cmd === 'schedule') {
      // In production the same loop is BullMQ repeatable jobs (see src/queue.ts); this keeps the PoC install-free.
      const lastRun = new Map<string, number>();
      for (;;) {
        const due = sources.filter((s) => Date.now() - (lastRun.get(s.id) ?? 0) >= INTERVALS[s.kind] * 60_000);
        if (due.length) {
          const since = now().toISOString();
          due.forEach((s) => lastRun.set(s.id, Date.now()));
          await publish(store, await runAll(due, store), since);
        }
        await new Promise((r) => setTimeout(r, 60_000));
      }
    }
    throw new Error(`unknown command ${cmd}`);
  } finally {
    if (cmd !== 'schedule') store.close();
  }
}

/** Quick assessment of a new career page or portal before adding it to sources.json. */
async function check(url?: string) {
  if (!url) throw new Error('usage: check <url>');
  try {
    const html = await httpText(url, { checkRobots: true });
    const jobs = extractJsonLdJobs(html);
    const links = findJobLinks(html, url);
    const rss = html.match(/<link[^>]+type=["']application\/(rss|atom)\+xml["'][^>]*href=["']([^"']+)/i)?.[2];
    console.log(`robots.txt: allowed`);
    console.log(`JSON-LD job postings on this page: ${jobs.length}`);
    console.log(`links that look like job pages: ${links.length}${links.length ? ` (e.g. ${links[0]})` : ''}`);
    if (rss) console.log(`RSS/Atom feed: ${new URL(rss, url).href}`);
    const likely = jobs.length ? 'mode "jsonld"' : rss ? 'mode "rss"' : links.length ? 'mode "jsonld" (follows job links; check one job page has JSON-LD)' : 'mode "selectors" with render: true (needs Playwright)';
    console.log(`suggested setup: ${likely}`);
    if (html.length < 5000 && !jobs.length) console.log('page is very small: probably built in the browser, try render: true');
  } catch (e) {
    console.log(`cannot use this page: ${e instanceof Error ? e.message : e}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('cli.ts')) {
  main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
