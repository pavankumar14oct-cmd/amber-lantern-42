// Publishing: a public jobs feed for the website, a push to the CRM, and a health report for the team.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Store } from './store.ts';
import type { Job, RunStats } from './types.ts';

/** Public shape: never exposes the real employer of a confidential role, or the source system. */
export function publicJob(j: Job) {
  return {
    id: j.id,
    title: j.title,
    company: j.displayEmployer,
    city: j.city,
    country: j.country,
    remote: j.remote,
    level: j.level,
    function: j.func,
    type: j.employmentType,
    salary: j.salaryMonthlyMin ? { min: j.salaryMonthlyMin, max: j.salaryMonthlyMax, currency: j.salaryCurrency, per: 'month' } : null,
    description: j.description,
    applyUrl: j.applyUrl,
    postedAt: j.postedAt,
    expiresAt: j.expiresAt,
  };
}

export function writeFeed(store: Store, path = 'out/jobs.json') {
  const jobs = store.live().map(publicJob);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ generatedAt: new Date().toISOString(), count: jobs.length, jobs }, null, 2));
  return jobs.length;
}

/** Sends new and changed jobs to the CRM (or the website API) if KC_CRM_WEBHOOK is set. */
export async function pushToCrm(store: Store, sinceIso: string): Promise<number> {
  const url = process.env.KC_CRM_WEBHOOK;
  if (!url) return 0;
  const jobs = store.live().filter((j) => j.lastSeenAt >= sinceIso);
  for (let i = 0; i < jobs.length; i += 100) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(process.env.KC_CRM_TOKEN ? { authorization: `Bearer ${process.env.KC_CRM_TOKEN}` } : {}) },
      body: JSON.stringify({ jobs: jobs.slice(i, i + 100).map((j) => ({ ...publicJob(j), employer: j.employer, sourceUrl: j.url, quality: j.quality })) }),
    });
    if (!res.ok) throw new Error(`CRM push failed: HTTP ${res.status}`);
  }
  return jobs.length;
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A single-file HTML health page: which sources work, which broke, what is waiting for review. */
export function writeHealthReport(store: Store, latest: RunStats[], path = 'out/health.html') {
  const runs = store.lastRuns();
  const counts = store.counts();
  const held = store.byStatus('held', 100);
  const rejected = store.byStatus('rejected', 100);
  const row = (r: any) => {
    const bad = r.error ? (r.failures_in_a_row >= 3 ? 'bad' : 'warn') : 'ok';
    return `<tr class="${bad}"><td>${esc(r.source_id)}</td><td>${esc(r.started_at?.slice(0, 16).replace('T', ' '))}</td>
      <td>${r.fetched ?? 0}</td><td>${r.inserted ?? 0}</td><td>${r.updated ?? 0}</td><td>${r.duplicates ?? 0}</td>
      <td>${r.held ?? 0}</td><td>${r.rejected ?? 0}</td><td>${r.expired ?? 0}</td><td>${r.live_now}</td>
      <td>${r.error ? esc(r.error) + (r.failures_in_a_row > 1 ? ` <b>(${r.failures_in_a_row} runs in a row)</b>` : '') : 'OK'}</td></tr>`;
  };
  const jobRow = (j: Job) =>
    `<tr><td>${esc(j.title)}</td><td>${esc(j.employer)}</td><td>${esc(j.city ?? j.country ?? '')}</td><td>${j.quality.score}</td><td>${esc(j.quality.flags.join(', '))}</td><td><a href="${esc(j.url)}">source</a></td></tr>`;
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Job pipeline health</title>
<style>
:root{--ink:#1F2457;--plum:#3B2433;--taupe:#C9B6A8;--bg:#fff;--line:#e8e2dc}
body{font:14px/1.5 -apple-system,Segoe UI,Inter,sans-serif;color:var(--ink);background:var(--bg);margin:0;padding:32px 16px;max-width:1200px;margin:auto}
h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:32px 0 8px}.muted{color:#6b6f8a}
.kpis{display:flex;gap:12px;flex-wrap:wrap;margin:20px 0}.kpi{border:1px solid var(--line);border-radius:12px;padding:12px 16px;min-width:110px}
.kpi b{display:block;font-size:22px}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line);vertical-align:top}th{font-weight:600;color:var(--plum)}
tr.warn td:first-child{border-left:3px solid #c98a1b}tr.bad td:first-child{border-left:3px solid #b3261e}tr.ok td:first-child{border-left:3px solid #2e7d4f}
</style>
<h1>Job pipeline health</h1><div class="muted">Generated ${esc(new Date().toISOString().slice(0, 16).replace('T', ' '))} UTC · ${latest.length} sources in the last run</div>
<div class="kpis">${['live', 'held', 'rejected', 'duplicate', 'expired'].map((k) => `<div class="kpi"><b>${counts[k] ?? 0}</b>${k}</div>`).join('')}</div>
<h2>Sources</h2><div class="wrap"><table><tr><th>Source</th><th>Last run</th><th>Fetched</th><th>New</th><th>Updated</th><th>Duplicates</th><th>Held</th><th>Rejected</th><th>Closed</th><th>Live now</th><th>Status</th></tr>${runs.map(row).join('')}</table></div>
<h2>Waiting for review (${held.length})</h2><div class="wrap"><table><tr><th>Title</th><th>Employer</th><th>Location</th><th>Score</th><th>Why</th><th></th></tr>${held.map(jobRow).join('') || '<tr><td colspan=6 class=muted>Nothing to review</td></tr>'}</table></div>
<h2>Rejected (${rejected.length})</h2><div class="wrap"><table><tr><th>Title</th><th>Employer</th><th>Location</th><th>Score</th><th>Why</th><th></th></tr>${rejected.map(jobRow).join('') || '<tr><td colspan=6 class=muted>None</td></tr>'}</table></div>`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, html);
}
