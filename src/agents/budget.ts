export const DEFAULT_MAX_USD = 1;

export class BudgetExceededError extends Error {
  constructor(
    readonly spentUsd: number,
    readonly maxUsd: number,
    detail?: string,
  ) {
    super(
      `API spend cap reached ($${spentUsd.toFixed(4)} / $${maxUsd.toFixed(2)}).${detail ? ` ${detail}` : ""}`,
    );
    this.name = "BudgetExceededError";
  }
}

export type TokenUsage = {
  in: number;
  out: number;
  cacheRead?: number;
  cacheWrite?: number;
  reasoning?: number;
};

export type Rates = { in: number; out: number; cacheRead?: number; cacheWrite?: number };

export type ParsedModelResponse = {
  model?: string;
  serviceTier?: string;
  usage?: TokenUsage;
};

// USD per 1M tokens. Unknown models and tiers return undefined (no silent fallback).
// Cache hits on OpenAI/Gemini models conservatively ignore discounts.
const RATES: [RegExp, Rates][] = [
  [/claude-opus/i, { in: 15, out: 75, cacheRead: 1.5, cacheWrite: 18.75 }],
  [/claude-sonnet/i, { in: 3, out: 15, cacheRead: 0.3, cacheWrite: 3.75 }],
  [/claude-haiku/i, { in: 1, out: 5, cacheRead: 0.1, cacheWrite: 1.25 }],
  [/gpt-6\.3-astra/i, { in: 8, out: 40, cacheRead: 8 }],
  [/gpt-6-luna|gpt-5-nano|gpt-4o-mini|gpt-4\.1-mini|gpt-4\.1-nano/i, { in: 0.4, out: 1.6, cacheRead: 0.4 }],
  [/gpt-5|gpt-4|o1|o3|o4/i, { in: 5, out: 15, cacheRead: 5 }],
  [/gemini.*flash-lite/i, { in: 0.1, out: 0.4, cacheRead: 0.1 }],
  [/gemini.*flash/i, { in: 0.3, out: 2.5, cacheRead: 0.3 }],
  [/gemini.*pro/i, { in: 2.5, out: 10, cacheRead: 2.5 }],
  [/jev/i, { in: 0.05, out: 0.05, cacheRead: 0.05 }],
];

// Framing, tool/schema grammar, and special-token overhead for conservative reservations.
const INPUT_OVERHEAD_TOKENS = 512;
const UTF8 = new TextEncoder();

export function isLocalUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

export function ratesFor(model = "", serviceTier?: string): Rates | undefined {
  let scale = 1;
  const tier = serviceTier?.trim();
  if (tier) {
    if (/^(?:fast|priority)$/i.test(tier)) scale = 2;
    else if (!/^(?:default|auto|standard|flex)$/i.test(tier)) return undefined;
  }
  for (const [pattern, rates] of RATES) {
    if (!pattern.test(model)) continue;
    if (scale === 1) return rates;
    return {
      in: rates.in * scale,
      out: rates.out * scale,
      ...(rates.cacheRead !== undefined ? { cacheRead: rates.cacheRead * scale } : {}),
      ...(rates.cacheWrite !== undefined ? { cacheWrite: rates.cacheWrite * scale } : {}),
    };
  }
  return undefined;
}

export function parseUsage(body: unknown): TokenUsage | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, any>;
  const target = b.usage || b.usageMetadata ? b : (b.response ?? b.message);
  if (!target || typeof target !== "object") return undefined;
  const u = (target as Record<string, any>).usage ?? (target as Record<string, any>).usageMetadata;
  if (!u || typeof u !== "object") return undefined;
  if (typeof u.prompt_tokens === "number" || typeof u.completion_tokens === "number") {
    const cached = u.prompt_tokens_details?.cached_tokens ?? 0;
    const reasoning = u.completion_tokens_details?.reasoning_tokens ?? 0;
    return {
      in: Math.max(0, (u.prompt_tokens ?? 0) - cached),
      out: Math.max(u.completion_tokens ?? 0, reasoning),
      cacheRead: cached,
      ...(reasoning ? { reasoning } : {}),
    };
  }
  if (typeof u.input_tokens === "number" || typeof u.output_tokens === "number") {
    const openaiCached = u.input_tokens_details?.cached_tokens ?? 0;
    const anthropicCached = u.cache_read_input_tokens ?? 0;
    const reasoning = u.output_tokens_details?.reasoning_tokens ?? 0;
    return {
      in: openaiCached ? Math.max(0, (u.input_tokens ?? 0) - openaiCached) : (u.input_tokens ?? 0),
      out: Math.max(u.output_tokens ?? 0, reasoning),
      cacheRead: openaiCached || anthropicCached,
      cacheWrite: u.cache_creation_input_tokens ?? 0,
      ...(reasoning ? { reasoning } : {}),
    };
  }
  if (typeof u.promptTokenCount === "number" || typeof u.candidatesTokenCount === "number") {
    const cached = u.cachedContentTokenCount ?? 0;
    const reasoning = u.thoughtsTokenCount ?? 0;
    return {
      in: Math.max(0, (u.promptTokenCount ?? 0) - cached),
      out: (u.candidatesTokenCount ?? 0) + reasoning,
      cacheRead: cached,
      ...(reasoning ? { reasoning } : {}),
    };
  }
  return undefined;
}

export function costForUsage(model: string, usage: TokenUsage, url = "", serviceTier?: string): number {
  if (url && isLocalUrl(url)) return 0;
  const r = ratesFor(model, serviceTier);
  if (!r) return Infinity;
  const counts = [usage.in, usage.out, usage.cacheRead ?? 0, usage.cacheWrite ?? 0];
  if (counts.some((n) => !Number.isFinite(n) || n < 0)) return Infinity;
  return (
    (usage.in * r.in +
      usage.out * r.out +
      (usage.cacheRead ?? 0) * (r.cacheRead ?? r.in) +
      (usage.cacheWrite ?? 0) * (r.cacheWrite ?? r.in * 1.25)) /
    1_000_000
  );
}

function modelFromUrl(url: string): string {
  return /\/models\/([^/:?]+)/.exec(url)?.[1] ?? "";
}

export function requestMeta(body: string | undefined, url: string, defaultModel = "") {
  let model = "";
  let serviceTier: string | undefined;
  let stream = false;
  if (body) {
    try {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        if (typeof parsed.model === "string") model = parsed.model.trim();
        if (typeof parsed.service_tier === "string") serviceTier = parsed.service_tier.trim();
        stream = parsed.stream === true;
      }
    } catch {
      // Ignore non-JSON bodies here; reserveCost rejects them.
    }
  }
  return { model: model || modelFromUrl(url) || defaultModel, serviceTier, stream };
}

/** Conservative upper-bound USD reservation before dispatching an API request.
 * Returns 0 for localhost endpoints and Infinity for unknown models/tiers or uncapped requests. */
export function reserveCost(body: string, url: string, defaultModel = ""): number {
  if (url && isLocalUrl(url)) return 0;
  if (typeof body !== "string" || !body.trim()) return Infinity;
  let parsed: Record<string, unknown>;
  try {
    const raw = JSON.parse(body);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return Infinity;
    parsed = raw as Record<string, unknown>;
  } catch {
    return Infinity;
  }
  const model =
    typeof parsed.model === "string" && parsed.model.trim()
      ? parsed.model.trim()
      : modelFromUrl(url) || defaultModel;
  if (!model) return Infinity;
  let serviceTier: string | undefined;
  if (parsed.service_tier !== undefined && parsed.service_tier !== null) {
    if (typeof parsed.service_tier !== "string") return Infinity;
    serviceTier = parsed.service_tier.trim();
  }
  const rates = ratesFor(model, serviceTier);
  if (!rates) return Infinity;

  const genConfig = parsed.generationConfig as Record<string, unknown> | undefined;
  const rawCaps = [
    parsed.max_output_tokens,
    parsed.max_completion_tokens,
    parsed.max_tokens,
    genConfig?.maxOutputTokens,
  ].filter((v) => v !== undefined);
  let maxOut = 0;
  if (rawCaps.length) {
    for (const cap of rawCaps) {
      if (typeof cap !== "number" || !Number.isFinite(cap) || cap <= 0) return Infinity;
      maxOut = Math.max(maxOut, Math.ceil(cap));
    }
    const thinkingBudget = (genConfig?.thinkingConfig as Record<string, unknown> | undefined)?.thinkingBudget;
    if (typeof thinkingBudget === "number" && Number.isFinite(thinkingBudget) && thinkingBudget > 0)
      maxOut += Math.ceil(thinkingBudget);
    const anthropicBudget = (parsed.thinking as Record<string, unknown> | undefined)?.budget_tokens;
    if (typeof anthropicBudget === "number" && Number.isFinite(anthropicBudget) && anthropicBudget > maxOut)
      maxOut = Math.ceil(anthropicBudget);
  } else if (/jev/i.test(model) && parsed.questions && typeof parsed.questions === "object") {
    maxOut = Math.max(256, Object.keys(parsed.questions as Record<string, unknown>).length * 256);
  } else {
    return Infinity;
  }

  let choices = 1;
  if (parsed.n !== undefined && parsed.n !== null) {
    if (typeof parsed.n !== "number" || !Number.isInteger(parsed.n) || parsed.n <= 0) return Infinity;
    choices = parsed.n;
  }

  const estInput = UTF8.encode(body).byteLength + INPUT_OVERHEAD_TOKENS;
  return (estInput * rates.in + maxOut * choices * rates.out) / 1_000_000;
}

function mergeParsedObject(event: Record<string, any>, out: ParsedModelResponse) {
  const obj = event.response ?? event.message ?? event;
  if (obj && typeof obj === "object") {
    if (typeof obj.model === "string" && obj.model) out.model = obj.model;
    if (typeof obj.service_tier === "string" && obj.service_tier) out.serviceTier = obj.service_tier;
  }
  const usage = parseUsage(obj) ?? parseUsage(event);
  if (!usage) return;
  if (event.type === "message_delta" && out.usage) {
    out.usage = { ...out.usage, out: usage.out || out.usage.out };
  } else {
    out.usage = usage;
  }
}

function consumeStreamChunk(buffer: string, out: ParsedModelResponse, flush: boolean): string {
  const lines = buffer.split(/\r?\n/);
  const rest = flush ? "" : (lines.pop() ?? "");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("event:") || line.startsWith(":")) continue;
    const payload = line.startsWith("data:") ? line.slice(5).trim() : line;
    if (!payload || payload === "[DONE]" || !payload.startsWith("{")) continue;
    try {
      const event = JSON.parse(payload);
      if (event && typeof event === "object") mergeParsedObject(event as Record<string, any>, out);
    } catch {
      // Ignore malformed lines inside streams.
    }
  }
  return rest;
}

export function parseModelResponse(raw: string): ParsedModelResponse {
  const out: ParsedModelResponse = {};
  const trimmed = raw.trim();
  if (!trimmed) return out;
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        mergeParsedObject(parsed as Record<string, any>, out);
        return out;
      }
    } catch {
      // Fall through to line-by-line SSE / NDJSON parsing.
    }
  }
  consumeStreamChunk(trimmed, out, true);
  return out;
}

export class SpendBudget {
  spentUsd = 0;
  reservedUsd = 0;
  calls = 0;
  tokens = { in: 0, out: 0 };

  constructor(readonly maxUsd = DEFAULT_MAX_USD) {
    if (!Number.isFinite(maxUsd) || maxUsd < 0)
      throw Error(`Invalid USD budget: ${maxUsd}`);
  }

  remainingUsd() {
    return Math.max(0, this.maxUsd - this.spentUsd - this.reservedUsd);
  }

  wrap(send: typeof fetch, defaultModel = ""): typeof fetch {
    return async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (isLocalUrl(url)) return send(input, init);
      const bodyText =
        typeof init?.body === "string" ? init.body
        : init?.body instanceof Uint8Array ? new TextDecoder().decode(init.body)
        : input instanceof Request && init?.body === undefined ? await input.clone().text()
        : undefined;
      const meta = requestMeta(bodyText, url, defaultModel);
      const reserve = bodyText === undefined ? Infinity : reserveCost(bodyText, url, defaultModel);
      if (!Number.isFinite(reserve)) {
        throw new BudgetExceededError(
          this.spentUsd + this.reservedUsd,
          this.maxUsd,
          `Refused unpriced or uncapped request to ${meta.model || url}.`,
        );
      }
      if (this.spentUsd + this.reservedUsd >= this.maxUsd || this.spentUsd + this.reservedUsd + reserve > this.maxUsd) {
        throw new BudgetExceededError(
          this.spentUsd + this.reservedUsd,
          this.maxUsd,
          `Refused request to ${meta.model || url} (reserved +$${reserve.toFixed(4)}).`,
        );
      }
      this.reservedUsd += reserve;
      let settled = false;
      const release = (chargeUsd: number, usage?: TokenUsage) => {
        if (settled) return;
        settled = true;
        this.reservedUsd = Math.max(0, this.reservedUsd - reserve);
        if (usage) {
          this.tokens.in += usage.in + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0);
          this.tokens.out += usage.out;
        }
        this.spentUsd += chargeUsd;
      };
      const settleParsed = (parsed: ParsedModelResponse) => {
        if (!parsed.usage) {
          release(reserve);
          return;
        }
        const resModel = parsed.model || meta.model;
        const resTier = parsed.serviceTier ?? meta.serviceTier;
        const actual = costForUsage(resModel, parsed.usage, url, resTier);
        release(Number.isFinite(actual) ? actual : reserve, parsed.usage);
      };

      let response: Response;
      try {
        response = await send(input, init);
      } catch (error) {
        release(error instanceof BudgetExceededError ? 0 : reserve);
        throw error;
      }
      this.calls++;
      if (!response.ok) {
        const refused = [401, 402, 403, 429].includes(response.status);
        release(refused ? 0 : reserve);
        return response;
      }

      const ct = response.headers.get("content-type") ?? "";
      const streaming =
        !!response.body &&
        (/text\/event-stream|application\/x-ndjson/i.test(ct) || (meta.stream && !/application\/json/i.test(ct)));
      if (!streaming) {
        let raw = "";
        try {
          raw = await response.clone().text();
        } catch {
          release(reserve);
          return response;
        }
        settleParsed(parseModelResponse(raw));
        return response;
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      const state: ParsedModelResponse = {};
      let buffer = "";
      const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
          try {
            const { done, value } = await reader.read();
            if (done) {
              buffer += decoder.decode();
              consumeStreamChunk(buffer, state, true);
              settleParsed(state);
              controller.close();
              return;
            }
            buffer = consumeStreamChunk(buffer + decoder.decode(value, { stream: true }), state, false);
            controller.enqueue(value);
          } catch (error) {
            release(reserve);
            controller.error(error);
          }
        },
        async cancel(reason) {
          release(reserve);
          await reader.cancel(reason).catch(() => {});
        },
      });
      return new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    };
  }
}
