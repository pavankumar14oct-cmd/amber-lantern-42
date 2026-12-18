// Turns messy source data into the fields the site filters on:
// country, city, level, function, employment type, monthly salary.
import type { Job, Level } from './types.ts';

// ---------- Location ----------
export const GCC = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'] as const;

const COUNTRY_ALIASES: [RegExp, string][] = [
  [/\b(u\.?a\.?e|united arab emirates|emirates)\b|الإمارات/i, 'AE'],
  [/\b(k\.?s\.?a|saudi( arabia)?|kingdom of saudi arabia)\b|السعودية/i, 'SA'],
  [/\bqatar\b|قطر/i, 'QA'],
  [/\bkuwait\b|الكويت/i, 'KW'],
  [/\bbahrain\b|البحرين/i, 'BH'],
  [/\boman\b|عمان|عُمان/i, 'OM'],
];

/** city -> [display name, country] */
const CITIES: [RegExp, string, string][] = [
  [/\bdubai\b|دبي/i, 'Dubai', 'AE'],
  [/\babu ?dhabi\b|أبوظبي|ابوظبي/i, 'Abu Dhabi', 'AE'],
  [/\bsharjah\b|الشارقة/i, 'Sharjah', 'AE'],
  [/\bajman\b|عجمان/i, 'Ajman', 'AE'],
  [/\bras al[- ]?khaimah\b|\brak\b|رأس الخيمة/i, 'Ras Al Khaimah', 'AE'],
  [/\bfujairah\b|الفجيرة/i, 'Fujairah', 'AE'],
  [/\bumm al[- ]?quwain\b/i, 'Umm Al Quwain', 'AE'],
  [/\bal ?ain\b|العين/i, 'Al Ain', 'AE'],
  [/\briyadh\b|الرياض/i, 'Riyadh', 'SA'],
  [/\bjedd?ah\b|جدة/i, 'Jeddah', 'SA'],
  [/\bdammam\b|الدمام/i, 'Dammam', 'SA'],
  [/\bkhobar\b|al[- ]khobar|الخبر/i, 'Al Khobar', 'SA'],
  [/\bdhahran\b|الظهران/i, 'Dhahran', 'SA'],
  [/\bmecca|makkah\b|مكة/i, 'Makkah', 'SA'],
  [/\bmedina|madinah\b|المدينة/i, 'Madinah', 'SA'],
  [/\bneom\b|نيوم/i, 'NEOM', 'SA'],
  [/\bjubail\b|الجبيل/i, 'Jubail', 'SA'],
  [/\bdoha\b|الدوحة/i, 'Doha', 'QA'],
  [/\blusail\b|لوسيل/i, 'Lusail', 'QA'],
  [/\bkuwait city\b|مدينة الكويت/i, 'Kuwait City', 'KW'],
  [/\bmanama\b|المنامة/i, 'Manama', 'BH'],
  [/\bmuscat\b|مسقط/i, 'Muscat', 'OM'],
  [/\bsalalah\b|صلالة/i, 'Salalah', 'OM'],
  [/\bsohar\b|صحار/i, 'Sohar', 'OM'],
];

const ISO_TAIL = /(?:,|\s)\s*(AE|SA|QA|KW|BH|OM|ARE|SAU|QAT|KWT|BHR|OMN)\s*$/;
const ISO3: Record<string, string> = { ARE: 'AE', SAU: 'SA', QAT: 'QA', KWT: 'KW', BHR: 'BH', OMN: 'OM' };

/** Places we can say for certain are outside the Gulf. */
const FOREIGN = /\b(united kingdom|uk|england|london|united states|usa|u\.s\.|new york|canada|india|bangalore|bengaluru|mumbai|delhi|hyderabad|pune|chennai|pakistan|karachi|lahore|egypt|cairo|jordan|amman|lebanon|beirut|turkey|istanbul|germany|berlin|france|paris|netherlands|amsterdam|ireland|dublin|spain|singapore|philippines|manila|australia|sydney|south africa|kenya|nigeria|poland|portugal|lisbon|remote - (us|eu|europe|emea))\b/i;

export function parseLocation(text: string | undefined, fallbackCountry?: string): { city: string | null; country: string | null; foreign?: boolean } {
  const t = text ?? '';
  // A posting can list several places: prefer the first GCC one.
  for (const part of t.split(/;|\||\//)) {
    for (const [re, city, cc] of CITIES) if (re.test(part)) return { city, country: cc };
  }
  for (const [re, cc] of COUNTRY_ALIASES) if (re.test(t)) return { city: null, country: cc };
  const iso = t.match(ISO_TAIL)?.[1];
  if (iso) return { city: null, country: ISO3[iso] ?? iso };
  if (FOREIGN.test(t)) return { city: null, country: null, foreign: true };
  return { city: null, country: t.trim() ? null : fallbackCountry ?? null };
}

// ---------- Level ----------
const LEADERSHIP = /\b(chief|c[etfoi]o|cxo|vp|svp|evp|vice[- ]president|president|director|head of|general manager|gm|managing partner|partner)\b/i;
const SENIOR = /\b(senior|sr\.?|lead|principal|staff (engineer|scientist|designer)|architect|manager|supervisor|team leader|consultant ii+|specialist ii+)\b/i;
const ENTRY = /\b(intern(ship)?|graduate|trainee|junior|jr\.?|entry[- ]level|apprentice|fresh(er)?|associate i\b|assistant(?! (general )?manager|director))\b/i;
const ASSISTANT_MANAGER = /\bassistant (general )?manager\b/i;

export function parseYears(text: string): number | null {
  const m = text.match(/(\d{1,2})\s*(?:\+|plus)?\s*(?:-|to|–)?\s*(\d{1,2})?\s*\+?\s*(?:years|yrs)/i);
  return m ? Number(m[1]) : null;
}

export function inferLevel(title: string, experienceText = '', description = ''): Level {
  if (ASSISTANT_MANAGER.test(title)) return 'mid';
  if (LEADERSHIP.test(title)) return 'leadership';
  if (ENTRY.test(title)) return 'entry';
  if (SENIOR.test(title)) return 'senior';
  const lvl = experienceText.toLowerCase();
  if (/intern|entry|graduate/.test(lvl)) return 'entry';
  if (/executive|director/.test(lvl)) return 'leadership';
  if (/senior|mid-senior/.test(lvl)) return 'senior';
  const yrs = parseYears(experienceText) ?? parseYears(description);
  if (yrs !== null) return yrs <= 2 ? 'entry' : yrs <= 6 ? 'mid' : yrs <= 12 ? 'senior' : 'leadership';
  return 'mid';
}

// ---------- Function ----------
const FUNCTIONS: [string, RegExp][] = [
  ['Technology', /\b(software|developer|engineer(ing)? (software|devops|cloud|data|platform|backend|frontend|qa)|devops|sre|cloud|it\b|information technology|cyber|security analyst|network|full[- ]?stack|front[- ]?end|back[- ]?end|mobile|ios|android|qa|tester)\b/i],
  ['Data & Analytics', /\b(data|analytics|analyst|bi\b|business intelligence|machine learning|ml\b|ai\b|scientist)\b/i],
  ['Finance', /\b(finance|financial|accountant|accounting|audit(or)?|tax|treasury|controller|payroll|credit|risk|actuar)/i],
  ['Sales & Business Development', /\b(sales|business development|account (manager|executive)|key account|relationship manager|bdm)\b/i],
  ['Marketing & Communications', /\b(marketing|brand|communications?|pr\b|public relations|content|social media|seo|digital marketing)\b/i],
  ['Human Resources', /\b(hr|human resources|talent|recruit(er|ment)|people (partner|operations)|learning (and|&) development)\b/i],
  ['Engineering & Construction', /\b(civil|mechanical|electrical|structural|mep|construction|site engineer|quantity surveyor|project engineer|architect(ure)?|hse|planner)\b/i],
  ['Energy & Utilities', /\b(oil|gas|petroleum|drilling|reservoir|refinery|energy|utilities|power plant|renewable)\b/i],
  ['Healthcare', /\b(nurse|nursing|doctor|physician|pharmac|clinical|medical|dentist|radiolog|therap(ist|y)|consultant (surgeon|physician))\b/i],
  ['Hospitality & Tourism', /\b(hotel|hospitality|chef|cook|f&b|food (and|&) beverage|front office|housekeeping|guest|concierge|tourism|restaurant)\b/i],
  ['Operations & Supply Chain', /\b(operations|logistics|supply chain|procurement|purchasing|warehouse|inventory|fleet|shipping)\b/i],
  ['Legal & Compliance', /\b(legal|lawyer|counsel|paralegal|compliance|aml|kyc|governance)\b/i],
  ['Education', /\b(teacher|lecturer|professor|tutor|education|curriculum|principal \(school\))\b/i],
  ['Customer Service', /\b(customer (service|support|care|success)|call cent(er|re)|contact cent(er|re))\b/i],
  ['Design & Creative', /\b(designer|ux|ui\b|graphic|creative|art director|video)\b/i],
  ['Administration', /\b(admin(istrat(ive|or))?|secretary|receptionist|office manager|executive assistant|personal assistant|coordinator)\b/i],
  ['Government & Public Sector', /\b(government|ministry|public sector|municipality)\b/i],
];

/** Display title without requisition numbers or a trailing location. */
export function cleanTitle(t: string): string {
  return t
    .replace(/\s*[\(\[][^)\]]*\b(req|ref|job id|id|r-?\d)[^)\]]*[\)\]]/gi, '')
    .replace(/\s*[\(\[]\s*#?\d[\w-]*\s*[\)\]]/g, '')
    .replace(/\s+[-–|]\s+(dubai|abu dhabi|sharjah|riyadh|jeddah|dammam|doha|kuwait|manama|muscat|uae|ksa|saudi arabia|qatar|oman|bahrain)(,.*)?$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferFunction(title: string, department = ''): string {
  for (const [name, re] of FUNCTIONS) if (re.test(title)) return name;
  for (const [name, re] of FUNCTIONS) if (re.test(department)) return name;
  return 'Other';
}

// ---------- Employment type ----------
export function inferEmploymentType(...texts: (string | undefined)[]): Job['employmentType'] {
  const t = texts.filter(Boolean).join(' ').toLowerCase();
  if (/intern/.test(t)) return 'internship';
  if (/part[- _]?time/.test(t)) return 'part-time';
  if (/contract|contractor|fixed[- ]term|freelance/.test(t)) return 'contract';
  if (/temporary|temp\b|seasonal/.test(t)) return 'temporary';
  return 'full-time';
}

// ---------- Salary ----------
const CURRENCY = /\b(AED|SAR|QAR|KWD|BHD|OMR|USD|EUR|GBP|INR)\b|\$|dhs?\.?|dirhams?|riyals?|درهم|ريال/i;
const CURRENCY_MAP: Record<string, string> = {
  $: 'USD', dh: 'AED', dhs: 'AED', 'dhs.': 'AED', dirham: 'AED', dirhams: 'AED', درهم: 'AED', riyal: 'SAR', riyals: 'SAR', ريال: 'SAR',
};

/** Monthly salary in the posting's own currency (we never convert currencies silently). */
export function toMonthly(amount: number, period = 'month'): number {
  const p = period.toLowerCase();
  if (/year|annum|annual|yr/.test(p)) return Math.round(amount / 12);
  if (/week/.test(p)) return Math.round((amount * 52) / 12);
  if (/day|daily/.test(p)) return Math.round(amount * 22);
  if (/hour/.test(p)) return Math.round(amount * 176);
  return Math.round(amount);
}

export function parseSalaryText(text: string | undefined, defaultCurrency?: string) {
  if (!text) return null;
  const re = /(?:(AED|SAR|QAR|KWD|BHD|OMR|USD|\$|dhs?\.?)\s*)?(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)\s*(k)?\s*(?:(?:-|–|to)\s*(?:(AED|SAR|QAR|KWD|BHD|OMR|USD|\$|dhs?\.?)\s*)?(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)\s*(k)?)?\s*(AED|SAR|QAR|KWD|BHD|OMR|USD|dhs?\.?|dirhams?|riyals?)?\s*(?:\/|per|a|an)?\s*(month|monthly|year|yearly|annum|annual|week|day|hour|pm|pa)?/i;
  // Only look near salary words, so "5 years" or "500 employees" are not read as pay.
  const near = text.match(/(salary|pay|compensation|package|remuneration|ctc|راتب)[^\n]{0,120}/i)?.[0] ?? (CURRENCY.test(text) ? text : '');
  const m = near.match(re);
  if (!m || !(m[1] || m[4] || m[7] || /salary|pay|package|راتب/i.test(near))) return null;
  const num = (v?: string, k?: string) => (v ? Number(v.replace(/[,\s]/g, '')) * (k ? 1000 : 1) : undefined);
  const min = num(m[2], m[3]);
  const max = num(m[5], m[6]) ?? min;
  if (!min || min < 100) return null; // too small to be a real salary
  const curRaw = (m[1] || m[4] || m[7] || near.match(CURRENCY)?.[0] || defaultCurrency || '').toLowerCase();
  const currency = CURRENCY_MAP[curRaw] ?? (curRaw ? curRaw.toUpperCase() : null);
  let period = m[8] ?? 'month';
  if (/^pa$/i.test(period)) period = 'year';
  if (!m[8] && min > 100_000 && currency !== 'KWD') period = 'year'; // big number with no period is usually annual
  return { min: toMonthly(min, period), max: toMonthly(max!, period), currency };
}

export const LOCAL_CURRENCY: Record<string, string> = { AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR' };
