import { cookies } from 'next/headers';

const API = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
export class ApiError extends Error { constructor(public status: number, public code: string, public body?: unknown) { super(code); } }

/** Server-side call to the API, forwarding the visitor's session cookie. Never cached: responses are per user. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const jar = await cookies();
  const res = await fetch(API + path, { ...init, cache: 'no-store', headers: { ...(init.headers ?? {}), cookie: jar.toString(), accept: 'application/json' } });
  const text = await res.text();
  const body = text ? safeJson(text) : undefined;
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string })?.error ?? `http_${res.status}`, body);
  return body as T;
}
function safeJson(t: string) { try { return JSON.parse(t); } catch { return t; } }

/** Public, cacheable reads (job search, job pages, plans). */
export async function publicApi<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(API + path, { next: { revalidate } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

export interface Me { id: string; email: string; role: 'seeker' | 'staff' | 'admin' | 'employer'; locale: 'en' | 'ar'; fullName: string | null; emailVerified: boolean }
export async function getMe(): Promise<Me | null> {
  const jar = await cookies();
  if (!jar.get('kc_session')) return null;
  try { return await api<Me>('/auth/me'); } catch { return null; }
}
