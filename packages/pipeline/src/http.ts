// Polite HTTP: identifies itself, respects robots.txt, rate-limits per host,
// retries transient errors, and can serve saved fixtures for offline runs.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const USER_AGENT =
  process.env.KC_USER_AGENT ??
  'KhaleejCareersBot/1.0 (+https://khaleejcareers.com/bot)';

const BOT_TOKEN = 'khaleejcareersbot';

export interface FetchOpts {
  method?: 'GET' | 'POST';
  body?: unknown;
  headers?: Record<string, string>;
  rateLimitMs?: number;
  checkRobots?: boolean;     // ATS JSON APIs are public feeds; pages and portals check robots
  fixture?: string;          // when offline, read this file instead
}

export class RobotsBlocked extends Error {}

const lastHit = new Map<string, number>();
const robotsCache = new Map<string, RobotsRules>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function isOffline(): boolean {
  return process.env.KC_OFFLINE === '1';
}

export async function httpText(url: string, o: FetchOpts = {}): Promise<string> {
  if (isOffline()) {
    if (!o.fixture) throw new Error(`offline mode and no fixture for ${url}`);
    return readFile(resolve(o.fixture), 'utf8');
  }
  const u = new URL(url);
  if (o.checkRobots) {
    const rules = await robotsFor(u);
    if (!rules.allows(u.pathname + u.search)) throw new RobotsBlocked(`robots.txt disallows ${url}`);
    if (rules.crawlDelayMs) o.rateLimitMs = Math.max(o.rateLimitMs ?? 0, rules.crawlDelayMs);
  }
  await throttle(u.host, o.rateLimitMs ?? 1500);

  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        method: o.method ?? 'GET',
        headers: {
          'user-agent': USER_AGENT,
          accept: 'application/json, text/html;q=0.9, */*;q=0.8',
          ...(o.body ? { 'content-type': 'application/json' } : {}),
          ...o.headers,
        },
        body: o.body ? JSON.stringify(o.body) : undefined,
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 429 || res.status >= 500) {
        const wait = Number(res.headers.get('retry-after')) * 1000 || 2 ** attempt * 2000;
        lastErr = new Error(`HTTP ${res.status} for ${url}`);
        await sleep(wait);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (e) {
      lastErr = e;
      if (e instanceof Error && /HTTP 4\d\d/.test(e.message) && !/429/.test(e.message)) throw e;
      await sleep(2 ** attempt * 1000);
    }
  }
  throw lastErr;
}

export async function httpJson<T = unknown>(url: string, o: FetchOpts = {}): Promise<T> {
  return JSON.parse(await httpText(url, o)) as T;
}

async function throttle(host: string, gap: number) {
  const now = Date.now();
  const next = (lastHit.get(host) ?? 0) + gap;
  lastHit.set(host, Math.max(now, next));
  if (next > now) await sleep(next - now);
}

// ---------- robots.txt ----------
export interface RobotsRules { allows(path: string): boolean; crawlDelayMs: number }

async function robotsFor(u: URL): Promise<RobotsRules> {
  const key = u.origin;
  const hit = robotsCache.get(key);
  if (hit) return hit;
  let txt = '';
  try {
    const res = await fetch(`${u.origin}/robots.txt`, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) txt = await res.text();
    else if (res.status === 401 || res.status === 403) txt = 'User-agent: *\nDisallow: /';
  } catch {
    /* unreachable robots.txt = no rules */
  }
  const rules = parseRobots(txt);
  robotsCache.set(key, rules);
  return rules;
}

export function parseRobots(txt: string, agent = BOT_TOKEN): RobotsRules {
  type Group = { agents: string[]; rules: { allow: boolean; path: string }[]; delay: number };
  const groups: Group[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    const v = m[2].trim();
    if (k === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [], delay: 0 }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (k === 'allow' || k === 'disallow') {
      if (v) cur.rules.push({ allow: k === 'allow', path: v });
    } else if (k === 'crawl-delay') cur.delay = Number(v) * 1000 || 0;
  }
  const mine =
    groups.find((g) => g.agents.some((a) => a !== '*' && agent.includes(a))) ??
    groups.find((g) => g.agents.includes('*'));
  const rules = mine?.rules ?? [];
  const toRe = (p: string) =>
    new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
  return {
    crawlDelayMs: mine?.delay ?? 0,
    allows(path: string) {
      let best: { allow: boolean; len: number } | null = null;
      for (const r of rules) {
        if (toRe(r.path).test(path) && (!best || r.path.length > best.len || (r.path.length === best.len && r.allow))) {
          best = { allow: r.allow, len: r.path.length };
        }
      }
      return best ? best.allow : true;
    },
  };
}
