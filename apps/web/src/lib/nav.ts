/** Only same-site relative paths are allowed as post-login destinations (no open redirects). */
export const safeNext = (n: string | null | undefined, fallback: string) => (n && n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') ? n : fallback);
