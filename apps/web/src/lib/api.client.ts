'use client';
export interface ApiResult<T> { ok: boolean; status: number; data: T; error?: string; retryAfterSec?: number }

/** Browser call through the same-origin /api proxy, so the httpOnly session cookie is sent automatically. */
export async function call<T = any>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method, credentials: 'same-origin',
      headers: body !== undefined && !isForm ? { 'content-type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch { return { ok: false, status: 0, data: undefined as T, error: 'network_error' }; }
  const text = await res.text();
  let data: any; try { data = text ? JSON.parse(text) : undefined; } catch { data = text; }
  return { ok: res.ok, status: res.status, data, error: res.ok ? undefined : data?.error ?? `http_${res.status}`, retryAfterSec: data?.retryAfterSec };
}
export const get = <T = any>(p: string) => call<T>('GET', p);
export const post = <T = any>(p: string, b: unknown = {}) => call<T>('POST', p, b);
export const patch = <T = any>(p: string, b: unknown = {}) => call<T>('PATCH', p, b);
export const put = <T = any>(p: string, b: unknown = {}) => call<T>('PUT', p, b);
export const del = <T = any>(p: string) => call<T>('DELETE', p);
