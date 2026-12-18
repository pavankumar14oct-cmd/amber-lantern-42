import AR_DESIGN from '../messages/ar-design.json';
import { AR_APP } from '../messages/ar-app';
import { AR_DASH } from '../messages/ar-dash';

/**
 * UI strings are written in English and looked up in the Arabic dictionary (first draft from the approved design,
 * plus strings for the new screens). Missing strings fall back to English. A native speaker should review before launch.
 */
const AR: Record<string, string> = { ...(AR_DESIGN as Record<string, string>), ...AR_DASH, ...AR_APP };
type Rule = [RegExp, (m: RegExpMatchArray) => string];
const RX: Rule[] = [
  [/^(\d+) min ago$/, (m) => `قبل ${m[1]} دقيقة`],
  [/^(\d+) days ago$/, (m) => `قبل ${m[1]} أيام`],
  [/^(\d+) min read$/, (m) => `قراءة ${m[1]} دقائق`],
  [/^(\d+) open roles?$/, (m) => `${m[1]} وظائف شاغرة`],
  [/^Career solution (\d) of 5$/, (m) => `الخدمة ${m[1]} من 5`],
  [/^(\d+) of (\d+)$/, (m) => `${m[1]} من ${m[2]}`],
  [/^Welcome back, (.+)$/, (m) => `مرحباً بعودتك، ${m[1]}`],
  [/^Good (morning|afternoon|evening), (.+)$/, (m) => `${m[1] === 'morning' ? 'صباح الخير' : 'مساء الخير'}، ${m[2]}`],
  [/^Show all (\d+)$/, (m) => `عرض الكل (${m[1]})`],
  [/^New matches to swipe: (\d+)$/, (m) => `وظائف جديدة بانتظارك: ${m[1]}`],
  [/^Save (.+)$/, (m) => `حفظ ${m[1]}`],
  [/^View (.+)$/, (m) => `عرض ${tr(m[1])}`],
  [/^Browse (.+) roles$/, (m) => `تصفح وظائف ${tr(m[1])}`],
  [/^\((\d+) of (\d+)\)$/, (m) => `(${m[1]} من ${m[2]})`],
  [/^(\d+) matched, (\d+) applied$/, (m) => `${m[1]} مطابقة، ${m[2]} طلبات مقدّمة`],
  [/^Send your CV to (\d+) agencies\? This can only be done once per service\.$/, (m) => `إرسال سيرتك الذاتية إلى ${m[1]} وكالة؟ لا يمكن ذلك إلا مرة واحدة لكل خدمة.`],
  [/^Send to (\d+) agencies$/, (m) => `أرسل إلى ${m[1]} وكالة`],
  [/^You are applying for (.+)\.$/, (m) => `أنت تتقدم لوظيفة ${m[1]}.`],
  [/^(\d+) credits? left\.$/, (m) => `الرصيد المتبقي: ${m[1]}.`],
  [/^One-time · (.+)$/, (m) => `دفعة واحدة · ${tr(m[1])}`],
  [/^Matches your field: (.+)$/, (m) => `يناسب مجالك: ${m[1]}`],
  [/^In (.+), where you want to work$/, (m) => `في ${m[1]}، حيث تريد العمل`],
  [/^You like jobs in (.+)$/, (m) => `تفضّل الوظائف في ${m[1]}`],
  [/^You like (.+) roles$/, (m) => `تفضّل وظائف ${m[1]}`],
  [/^Applying to (.+)$/, (m) => `جارٍ التقديم على ${m[1]}`],
  [/^Passed on (.+)$/, (m) => `تم تخطي ${m[1]}`],
  [/^([\d,]+) roles live across the GCC$/, (m) => `${m[1]} وظيفة متاحة الآن في الخليج`],
  [/^(\d+) applied$/, (m) => `الطلبات المقدّمة: ${m[1]}`],
  [/^(\d+) tailored CVs$/, (m) => `سير ذاتية مخصصة: ${m[1]}`],
  [/^Valid for (\d+) days$/, (m) => `صالح لمدة ${m[1]} يوماً`],
  [/^Active for (\d+) days$/, (m) => `فعّال لمدة ${m[1]} يوماً`],
  [/^(\d+) at interview stage$/, (m) => `${m[1]} في مرحلة المقابلة`],
];
function tr(s: string): string { return AR[s] ?? s; }

export function translate(locale: string, s: string): string {
  if (locale !== 'ar') return s;
  if (AR[s] !== undefined) return AR[s];
  for (const [r, f] of RX) { const m = s.match(r); if (m) return f(m); }
  return s;
}
export const makeT = (locale: string) => (s: string) => translate(locale, s);
export type T = ReturnType<typeof makeT>;
