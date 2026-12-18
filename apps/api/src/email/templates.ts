// Transactional email templates, English and Arabic. Keep OTP values out of logs.
export type Locale = 'en' | 'ar';
type Vars = Record<string, string | number>;
interface Tpl { subject: (v: Vars) => string; text: (v: Vars) => string }

const brand = { en: 'Khaleej Careers', ar: 'خليج كارييرز' };
const footer = {
  en: '\n\nKhaleej Careers never charges candidates for job offers.',
  ar: '\n\nلا تتقاضى خليج كارييرز أي رسوم من المرشحين مقابل عروض العمل.',
};
const otpPurpose: Record<string, { en: string; ar: string }> = {
  verify_email: { en: 'verify your email', ar: 'تأكيد بريدك الإلكتروني' },
  login: { en: 'sign in', ar: 'تسجيل الدخول' },
  staff_login: { en: 'sign in to the staff dashboard', ar: 'تسجيل الدخول إلى لوحة الموظفين' },
  password_reset: { en: 'reset your password', ar: 'إعادة تعيين كلمة المرور' },
};

export const TEMPLATES: Record<string, Record<Locale, Tpl>> = {
  otp: {
    en: { subject: (v) => `${v.code} is your ${brand.en} code`, text: (v) => `Use ${v.code} to ${otpPurpose[v.purpose as string]?.en ?? 'continue'}. It expires in 5 minutes.\n\nIf you did not ask for this code, you can ignore this email. We will never ask you for it by phone.${footer.en}` },
    ar: { subject: (v) => `رمزك في ${brand.ar}: ${v.code}`, text: (v) => `استخدم الرمز ${v.code} من أجل ${otpPurpose[v.purpose as string]?.ar ?? 'المتابعة'}. تنتهي صلاحيته خلال 5 دقائق.\n\nإذا لم تطلب هذا الرمز يمكنك تجاهل هذه الرسالة.${footer.ar}` },
  },
  application_received: {
    en: { subject: (v) => `Application received: ${v.title}`, text: (v) => `We received your application for ${v.title} (${v.employer}). A Khaleej Careers consultant reviews it within 48 hours.${footer.en}` },
    ar: { subject: (v) => `تم استلام طلبك: ${v.title}`, text: (v) => `استلمنا طلبك لوظيفة ${v.title} (${v.employer}). سيراجعه مستشار من خليج كارييرز خلال 48 ساعة.${footer.ar}` },
  },
  agent_applied: {
    en: { subject: (v) => `Career Navigator applied to ${v.count} new role(s)`, text: (v) => `Your job agent "${v.agent}" applied to:\n${v.list}\n\nYou can pause or delete the agent at any time from your dashboard.${footer.en}` },
    ar: { subject: (v) => `قدّم المرشد المهني على ${v.count} وظيفة جديدة`, text: (v) => `قدّم وكيل الوظائف "${v.agent}" على:\n${v.list}\n\nيمكنك إيقاف الوكيل أو حذفه في أي وقت من لوحتك.${footer.ar}` },
  },
  order_paid: {
    en: { subject: (v) => `Payment received: order ${v.order}`, text: (v) => `Thank you. We received ${v.amount} for ${v.items}.\n\nNext step: ${v.next}\n\nYour invoice will follow in a separate email.${footer.en}` },
    ar: { subject: (v) => `تم استلام الدفع: الطلب ${v.order}`, text: (v) => `شكراً لك. استلمنا ${v.amount} مقابل ${v.items}.\n\nالخطوة التالية: ${v.next}\n\nستصلك الفاتورة في رسالة منفصلة.${footer.ar}` },
  },
  invoice_issued: {
    en: { subject: (v) => `Invoice ${v.number}`, text: (v) => `Your invoice ${v.number} is ready: ${v.url}${footer.en}` },
    ar: { subject: (v) => `الفاتورة ${v.number}`, text: (v) => `فاتورتك ${v.number} جاهزة: ${v.url}${footer.ar}` },
  },
  payment_failed: {
    en: { subject: () => 'Your payment did not go through', text: (v) => `Your payment for order ${v.order} was not completed. You can try again from your cart: ${v.url}${footer.en}` },
    ar: { subject: () => 'لم تكتمل عملية الدفع', text: (v) => `لم تكتمل عملية الدفع للطلب ${v.order}. يمكنك المحاولة مجدداً من سلة المشتريات: ${v.url}${footer.ar}` },
  },
  ai_ready: {
    en: { subject: (v) => `Your ${v.kind} is ready`, text: (v) => `Your ${v.kind} is ready to preview in your dashboard: ${v.url}${footer.en}` },
    ar: { subject: () => 'المستند جاهز', text: (v) => `المستند جاهز للمعاينة في لوحتك: ${v.url}${footer.ar}` },
  },
};

/** Agency submission email: sent from the client domain on the seeker's behalf, always with unsubscribe. */
export function agencySubmissionEmail(v: { seekerName: string; headline: string; years: string; locations: string; cvUrl: string; unsubscribeUrl: string; agency: string }) {
  return {
    subject: `Candidate introduction: ${v.seekerName}, ${v.headline}`,
    text: `Dear ${v.agency} team,\n\nKhaleej Careers is introducing ${v.seekerName}, ${v.headline} with ${v.years} years of experience, open to roles in ${v.locations}. The candidate has consented to this introduction.\n\nCV (link valid for 7 days): ${v.cvUrl}\n\nTo stop receiving candidate introductions from Khaleej Careers: ${v.unsubscribeUrl}\n\nKhaleej Careers`,
  };
}

export function render(name: string, locale: Locale, vars: Vars) {
  const t = TEMPLATES[name]?.[locale] ?? TEMPLATES[name]?.en;
  if (!t) throw new Error(`unknown email template ${name}`);
  return { subject: t.subject(vars), text: t.text(vars) };
}
