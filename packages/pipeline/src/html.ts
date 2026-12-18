// Small, dependency-free HTML helpers: text extraction, JSON-LD, RSS.

const ENT: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', bull: '•', middot: '·',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

/** HTML (possibly entity-escaped, as Greenhouse returns it) -> readable plain text. */
export function htmlToText(html: string | undefined): string {
  if (!html) return '';
  let s = html;
  if (/&lt;\w/.test(s)) s = decodeEntities(s); // double-escaped feeds
  s = s
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|div|h[1-6]|ul|ol|li|tr|section)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .filter((l, i, a) => l || (a[i - 1] ?? '') !== '')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Every schema.org JobPosting found in <script type="application/ld+json"> blocks. */
export function extractJsonLdJobs(html: string): any[] {
  const out: any[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let data: any;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      try { data = JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g, ' ')); } catch { continue; }
    }
    const walk = (n: any) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(walk);
      const t = n['@type'];
      if (t === 'JobPosting' || (Array.isArray(t) && t.includes('JobPosting'))) out.push(n);
      if (n['@graph']) walk(n['@graph']);
      if (n.itemListElement) walk(n.itemListElement);
      if (n.item) walk(n.item);
    };
    walk(data);
  }
  return out;
}

/** Links on a listing page that look like individual job pages (for JSON-LD crawling). */
export function findJobLinks(html: string, base: string, pattern?: string): string[] {
  const re = /<a\s[^>]*href=["']([^"'#]+)["']/gi;
  const want = pattern ? new RegExp(pattern, 'i') : /\/(jobs?|careers?|vacanc(y|ies)|positions?|openings?)\/[^/?]+/i;
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      const u = new URL(decodeEntities(m[1]), base);
      if (u.origin !== new URL(base).origin) continue;
      if (want.test(u.pathname) && u.href !== base) seen.add(u.href);
    } catch { /* bad href */ }
  }
  return [...seen];
}

export interface RssItem { title: string; link: string; description: string; pubDate?: string; guid?: string }

export function parseRss(xml: string): RssItem[] {
  const items: RssItem[] = [];
  const tag = (block: string, name: string) => {
    const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
    if (!m) return undefined;
    return decodeEntities(m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')).trim();
  };
  for (const m of xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)) {
    const b = m[0];
    const atomLink = b.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1];
    items.push({
      title: tag(b, 'title') ?? '',
      link: tag(b, 'link') || atomLink || '',
      description: tag(b, 'description') ?? tag(b, 'content') ?? tag(b, 'summary') ?? '',
      pubDate: tag(b, 'pubDate') ?? tag(b, 'published') ?? tag(b, 'updated'),
      guid: tag(b, 'guid') ?? tag(b, 'id'),
    });
  }
  return items;
}
