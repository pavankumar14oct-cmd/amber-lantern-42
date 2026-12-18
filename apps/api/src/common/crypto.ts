import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const hmac = (key: string, s: string) => createHmac('sha256', key).update(s).digest('hex');
export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, 'hex'), bb = Buffer.from(b, 'hex');
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
export function numericCode(len: number) {
  let s = '';
  for (let i = 0; i < len; i++) s += randomInt(0, 10).toString();
  return s;
}
export const normEmail = (e: string) => e.trim().toLowerCase();
export const normPhone = (p?: string | null) => (p ? p.replace(/[^\d+]/g, '').replace(/^00/, '+') : null);
