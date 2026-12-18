import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { config } from '../config.js';

export interface AiCall<T> { model: string; system: string; user: string; schema: z.ZodType<T>; quality: boolean }
export interface AiResult<T> { output: T; model: string; inputTokens: number; outputTokens: number }
export interface AiProvider { name: string; run<T>(c: AiCall<T>): Promise<AiResult<T>> }

/** USD per million tokens (input, output). Update with the provider's price list. */
export const PRICES: Record<string, [number, number]> = {
  'claude-opus-5-5': [4, 20],
  'claude-haiku-5-5': [0.1, 0.5],
  stub: [0, 0],
};
export const costMicroUsd = (model: string, inTok: number, outTok: number) => {
  const [i, o] = PRICES[model] ?? [4, 20];
  return Math.round(inTok * i + outTok * o); // tokens x $/MTok = micro-dollars
};

export class AiRefusal extends Error {}
export class AiInvalidOutput extends Error {}

/** Anthropic Claude via the official SDK, structured outputs validated against the zod schema. */
class AnthropicProvider implements AiProvider {
  name = 'anthropic';
  // The SDK retries 429/5xx itself (2 retries); the queue adds bounded retries on top.
  private client = new Anthropic({ apiKey: config().ANTHROPIC_API_KEY, timeout: 120_000 });
  async run<T>(c: AiCall<T>): Promise<AiResult<T>> {
    const res = await this.client.beta.messages.parse({
      model: c.model,
      max_tokens: 16000,
      system: c.system,
      messages: [{ role: 'user', content: c.user }],
      output_config: { effort: c.quality ? 'high' : 'low', format: betaZodOutputFormat(c.schema) },
      // Opus-tier: on a policy decline, re-run on the fallback chain instead of failing the paid request.
      ...(c.quality ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    });
    if (res.stop_reason === 'refusal') throw new AiRefusal(res.stop_details?.category ?? 'refusal');
    if (res.stop_reason === 'max_tokens') throw new AiInvalidOutput('output truncated');
    if (!res.parsed_output) throw new AiInvalidOutput('output did not match schema');
    return { output: res.parsed_output as T, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
  }
}

/** Deterministic offline provider for development and tests: echoes facts from the CV, never calls a network. */
export class StubProvider implements AiProvider {
  name = 'stub';
  static invent = false; // tests flip this to check the factual guard
  async run<T>(c: AiCall<T>): Promise<AiResult<T>> {
    const job = c.user.match(/Original ad:\n([\s\S]*?)\n<\/job>/)?.[1];
    if (job !== undefined) {
      // Job rewrite: reorders the employer's own sentences (no new facts), so the checks pass offline.
      const lines = job.split('\n').map((l) => l.trim()).filter(Boolean);
      const en = ['Overview', ...lines.reverse()].join('\n') + (StubProvider.invent ? '\nSalary up to 99999 AED with 45 days leave.' : '');
      return { output: c.schema.parse({ en, ar: `نظرة عامة\n${lines.join('\n')}` }), model: 'stub', inputTokens: Math.ceil(c.user.length / 4), outputTokens: Math.ceil(en.length / 4) };
    }
    const cv = c.user.match(/<cv>\n([\s\S]*?)\n<\/cv>/)?.[1] ?? '';
    const first = cv.split(/\n|\. /)[0].slice(0, 120);
    const company = StubProvider.invent ? 'Imaginary Global Corp' : (cv.match(/(?:at|,)\s+([A-Z][\w&]+(?:\s[A-Z][\w&]+)*)/)?.[1] ?? first);
    const out: Record<string, unknown> = {
      headline: first, summary: `Summary based on: ${first}`, skills: ['IFRS', 'FP&A'],
      experience: [{ title: 'Role from CV', company, location: 'Dubai', dates: 'n/a', bullets: [first] }],
      education: [], certifications: [], gaps: [], subject: `Application: ${first}`, body: `Dear hiring team, ${first}`,
    };
    const parsed = c.schema.parse(out);
    return { output: parsed, model: 'stub', inputTokens: Math.ceil(c.user.length / 4), outputTokens: 200 };
  }
}

export function makeAiProvider(): AiProvider {
  if (config().AI_PROVIDER === 'anthropic') return new AnthropicProvider();
  if (config().AI_PROVIDER === 'openai') throw new Error('openai adapter not built; HLD leaves the model choice open');
  return new StubProvider();
}
export const models = () => ({
  quality: config().AI_PROVIDER === 'stub' ? 'stub' : (config().AI_QUALITY_MODEL || 'claude-opus-5-5'),
  economy: config().AI_PROVIDER === 'stub' ? 'stub' : (config().AI_ECONOMY_MODEL || 'claude-haiku-5-5'),
});
