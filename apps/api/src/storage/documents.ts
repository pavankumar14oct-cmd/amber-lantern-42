// Upload validation and text extraction for CVs (HLD s04: "CV upload and validation; extract supported document text").
import { createConnection } from 'node:net';

export const MAX_CV_BYTES = 10 * 1024 * 1024;
export type DocKind = 'pdf' | 'docx';

/** Trust the bytes, not the filename or the browser's content-type. */
export function sniff(buf: Buffer): DocKind | null {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf.includes(Buffer.from('word/'))) return 'docx';
  return null;
}
export const MIME: Record<DocKind, string> = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };

export async function extractText(buf: Buffer, kind: DocKind): Promise<string> {
  if (kind === 'pdf') {
    const { extractText: ex, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await ex(pdf, { mergePages: true });
    return clean(text as string);
  }
  const mammoth = (await import('mammoth')).default;
  const { value } = await mammoth.extractRawText({ buffer: buf });
  return clean(value);
}
const clean = (s: string) => s.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 60_000);

/**
 * Malware scan (HLD s10, proposed). Uses clamd over TCP (INSTREAM) when CLAMAV_HOST is set.
 * Without a scanner the file is marked 'clean' only outside production; in production it stays 'pending'.
 */
export async function scan(buf: Buffer): Promise<'clean' | 'infected' | 'error' | 'pending'> {
  const host = process.env.CLAMAV_HOST;
  if (!host) return process.env.NODE_ENV === 'production' ? 'pending' : 'clean';
  return new Promise((resolve) => {
    const sock = createConnection({ host, port: Number(process.env.CLAMAV_PORT ?? 3310) });
    let out = '';
    sock.setTimeout(30_000, () => { sock.destroy(); resolve('error'); });
    sock.on('error', () => resolve('error'));
    sock.on('data', (d) => { out += d.toString(); });
    sock.on('end', () => resolve(/OK\0?$/.test(out.trim()) ? 'clean' : /FOUND/.test(out) ? 'infected' : 'error'));
    sock.write('zINSTREAM\0');
    for (let i = 0; i < buf.length; i += 64 * 1024) {
      const chunk = buf.subarray(i, i + 64 * 1024);
      const len = Buffer.alloc(4); len.writeUInt32BE(chunk.length);
      sock.write(len); sock.write(chunk);
    }
    sock.end(Buffer.alloc(4));
  });
}
