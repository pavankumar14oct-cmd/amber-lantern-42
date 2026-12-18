import nodemailer from 'nodemailer';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { config } from '../config.js';

export interface OutboundEmail { to: string; subject: string; text: string; headers?: Record<string, string>; tags?: Record<string, string> }
export interface EmailProvider { name: string; send(m: OutboundEmail): Promise<{ messageId: string }> }

/** Test/dev provider: keeps messages in memory so tests can read OTP codes. */
export class MemoryEmail implements EmailProvider {
  name = 'memory';
  static sent: OutboundEmail[] = [];
  async send(m: OutboundEmail) { MemoryEmail.sent.push(m); return { messageId: `mem-${MemoryEmail.sent.length}` }; }
}

class SmtpEmail implements EmailProvider {
  name = 'smtp';
  private t = nodemailer.createTransport(config().SMTP_URL);
  async send(m: OutboundEmail) {
    const r = await this.t.sendMail({ from: config().EMAIL_FROM, to: m.to, subject: m.subject, text: m.text, headers: m.headers });
    return { messageId: r.messageId };
  }
}

/** Amazon SES (preferred, HLD s03). Bounces/complaints arrive via SNS -> /webhooks/ses. */
class SesEmail implements EmailProvider {
  name = 'ses';
  private c = new SESv2Client({ region: config().S3_REGION });
  async send(m: OutboundEmail) {
    const r = await this.c.send(new SendEmailCommand({
      FromEmailAddress: config().EMAIL_FROM,
      Destination: { ToAddresses: [m.to] },
      Content: { Simple: { Subject: { Data: m.subject, Charset: 'UTF-8' }, Body: { Text: { Data: m.text, Charset: 'UTF-8' } }, Headers: Object.entries(m.headers ?? {}).map(([Name, Value]) => ({ Name, Value })) } },
      EmailTags: Object.entries(m.tags ?? {}).map(([Name, Value]) => ({ Name, Value })),
    }));
    return { messageId: r.MessageId ?? '' };
  }
}

/** Resend (alternative, HLD s03). */
class ResendEmail implements EmailProvider {
  name = 'resend';
  async send(m: OutboundEmail) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config().RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config().EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, headers: m.headers, tags: Object.entries(m.tags ?? {}).map(([name, value]) => ({ name, value })) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return { messageId: ((await res.json()) as { id: string }).id };
  }
}

/** Local development without Mailpit: prints messages (including codes) to the API log. Refused in production. */
class LogEmail implements EmailProvider {
  name = 'log';
  async send(m: OutboundEmail) {
    if (config().NODE_ENV === 'production') throw new Error('EMAIL_PROVIDER=log is not allowed in production');
    console.log(`[email] to=${m.to} subject=${JSON.stringify(m.subject)}\n${m.text}\n[/email]`);
    return { messageId: `log-${Date.now()}` };
  }
}

export function makeEmailProvider(): EmailProvider {
  switch (config().EMAIL_PROVIDER) {
    case 'log': return new LogEmail();
    case 'ses': return new SesEmail();
    case 'resend': return new ResendEmail();
    case 'memory': return new MemoryEmail();
    default: return new SmtpEmail();
  }
}
