import { setTimeout as wait } from "node:timers/promises";

export type ProviderRole = "system" | "user" | "assistant" | "tool";

export type ProviderToolCall = {
  id: string;
  type: "function";
  extra_content?: {
    google?: {
      thought_signature?: string;
    };
  };
  function: {
    name: string;
    arguments: string;
  };
};

export type ProviderMessage = {
  role: ProviderRole;
  content: string | null;
  name?: string;
  tool_call_id?: string;
  tool_calls?: ProviderToolCall[];
};

export type ProviderToolDefinition = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type ProviderSuccess = {
  status: "ok";
  message: ProviderMessage;
  model: string;
};

export type ProviderFailure = {
  status: "failed";
  model?: string;
  code:
    | "PROVIDER_NOT_CONFIGURED"
    | "PROVIDER_UNAUTHORIZED"
    | "PROVIDER_RATE_LIMITED"
    | "PROVIDER_BAD_REQUEST"
    | "PROVIDER_UNAVAILABLE"
    | "PROVIDER_ATTEMPT_TIMEOUT"
    | "PROVIDER_INVALID_RESPONSE";
  httpStatus?: number;
  safeMessage?: string;
};

export type ProviderResult = ProviderSuccess | ProviderFailure;

export type ProviderName = "gemini" | "groq" | "custom";

export type StartResearchTiming = (
  phase: "article_lookup" | "law_prefetch" | "law_search" | "workspace_read" | "provider" | "provider_retry",
  attempt?: number,
  provider?: ProviderName,
  model?: string,
) => (httpStatus?: number, timedOut?: boolean) => void;

const MAX_PROVIDER_ATTEMPTS = 2;
const PROVIDER_ATTEMPT_TIMEOUT_MS = 10_000;
const CASE_PROVIDER_ATTEMPT_TIMEOUT_MS = 25_000;
const MAX_RETRY_WAIT_MS = 1_500;
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";
const RETRYABLE_STATUS_CODES = new Set([500, 502, 503, 504]);
const GEMINI_MODEL_FAILOVER_CHAIN = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
] as const;

function providerRetryDelay(httpStatus: number, retryAfter: string | null) {
  const value = retryAfter?.trim();
  const serverDelay = value && /^\d+$/.test(value)
    ? Number(value) * 1000
    : value && /^[a-z]{3}, /i.test(value)
      ? Date.parse(value) - Date.now()
      : Number.NaN;
  const indicated = Number.isFinite(serverDelay) ? Math.max(0, serverDelay) : null;

  if (indicated !== null && indicated > MAX_RETRY_WAIT_MS) return null;
  if (httpStatus === 429) return indicated;
  return RETRYABLE_STATUS_CODES.has(httpStatus) ? indicated ?? 750 : null;
}

function normalizeOpenAIBaseUrl(configuredUrl: string) {
  let base = configuredUrl.trim().replace(/\/+$/, "");

  if (base.endsWith("/chat/completions")) {
    base = base.slice(0, -"/chat/completions".length);
  }

  if (base.endsWith("/v1beta/openai")) {
    return base;
  }

  if (base.endsWith("/v1beta")) {
    return `${base}/openai`;
  }

  if (base === "https://generativelanguage.googleapis.com") {
    return `${base}/v1beta/openai`;
  }

  return base;
}

function mapProviderFailure(
  model: string,
  httpStatus: number,
  safeMessage?: string,
): ProviderFailure {
  if (httpStatus === 401 || httpStatus === 403) {
    return { status: "failed", model, code: "PROVIDER_UNAUTHORIZED", httpStatus, safeMessage };
  }

  if (httpStatus === 429) {
    return { status: "failed", model, code: "PROVIDER_RATE_LIMITED", httpStatus, safeMessage };
  }

  if (httpStatus >= 400 && httpStatus < 500) {
    return { status: "failed", model, code: "PROVIDER_BAD_REQUEST", httpStatus, safeMessage };
  }

  return { status: "failed", model, code: "PROVIDER_UNAVAILABLE", httpStatus, safeMessage };
}

function readSafeProviderMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") return undefined;

  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== "object") return undefined;

  const message = (error as { message?: unknown }).message;
  return typeof message === "string" ? message.slice(0, 240) : undefined;
}

function isToolCall(value: unknown): value is ProviderToolCall {
  if (!value || typeof value !== "object") return false;

  const candidate = value as {
    id?: unknown;
    type?: unknown;
    function?: { name?: unknown; arguments?: unknown };
  };

  return (
    typeof candidate.id === "string" &&
    candidate.type === "function" &&
    typeof candidate.function?.name === "string" &&
    typeof candidate.function?.arguments === "string"
  );
}

export function getProviderModelCandidates() {
  const baseUrl = process.env.RAJIH_AI_BASE_URL?.trim();
  const primaryModel = process.env.RAJIH_AI_MODEL?.trim();

  if (!primaryModel) return [];

  const isGeminiOpenAICompatible = Boolean(
    baseUrl?.includes("generativelanguage.googleapis.com"),
  );

  if (!isGeminiOpenAICompatible) return [primaryModel];

  // Google routes this retired ID to 3.8 Flash, so the two IDs are one candidate.
  const canonicalModel = primaryModel === "gemini-3.7-flash" ? "gemini-3.8-flash" : primaryModel;
  const primaryIndex = GEMINI_MODEL_FAILOVER_CHAIN.indexOf(
    canonicalModel as (typeof GEMINI_MODEL_FAILOVER_CHAIN)[number],
  );

  if (primaryIndex < 0) return [primaryModel];

  return [...GEMINI_MODEL_FAILOVER_CHAIN.slice(primaryIndex)];
}

export function isProviderFailoverEligible(failure: ProviderFailure) {
  return (
    failure.code === "PROVIDER_UNAVAILABLE" ||
    failure.code === "PROVIDER_ATTEMPT_TIMEOUT" ||
    failure.code === "PROVIDER_RATE_LIMITED"
  );
}

function getGroqKey() {
  const environment = process.env.VERCEL_ENV;
  return environment === "preview" || environment === "production"
    ? process.env.RAJIH_FALLBACK_API_KEY?.trim()
    : undefined;
}

export function getGroqFallbackModel() {
  return getGroqKey() ? process.env.RAJIH_FALLBACK_MODEL?.trim() || GROQ_DEFAULT_MODEL : undefined;
}

export function isCaseProviderAllowed() {
  try {
    const url = new URL(process.env.RAJIH_AI_BASE_URL?.trim() ?? "");
    return url.origin === "https://generativelanguage.googleapis.com" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function getPrimaryProvider(): ProviderName {
  return process.env.RAJIH_AI_BASE_URL?.includes("generativelanguage.googleapis.com") ? "gemini" : "custom";
}

export function getProviderConfigSummary() {
  const baseUrl = process.env.RAJIH_AI_BASE_URL?.trim();
  const modelCandidates = getProviderModelCandidates();
  const primaryModel = modelCandidates[0];
  const apiKeyPresent = Boolean(process.env.RAJIH_AI_API_KEY?.trim());

  return {
    configured: Boolean(baseUrl && primaryModel && apiKeyPresent),
    model: primaryModel || undefined,
    fallbackModels: modelCandidates.slice(1),
    groqFallbackModel: getGroqFallbackModel(),
    baseUrlKind: baseUrl
      ? baseUrl.includes("generativelanguage.googleapis.com")
        ? "gemini-openai-compatible"
        : "custom-openai-compatible"
      : undefined,
  };
}

export async function callRajihProvider(input: {
  messages: ProviderMessage[];
  tools?: ProviderToolDefinition[];
  model?: string;
  useGroq?: boolean;
  privateCase?: boolean;
  signal?: AbortSignal;
  startTiming?: StartResearchTiming;
}): Promise<ProviderResult> {
  const provider = input.useGroq ? "groq" : getPrimaryProvider();
  const configuredUrl = input.useGroq ? GROQ_BASE_URL : process.env.RAJIH_AI_BASE_URL?.trim();
  const apiKey = input.useGroq ? getGroqKey() : process.env.RAJIH_AI_API_KEY?.trim();
  const configuredModel = input.useGroq ? getGroqFallbackModel() : process.env.RAJIH_AI_MODEL?.trim();
  const model = input.model?.trim() || configuredModel;

  if (!configuredUrl || !apiKey || !model || (input.privateCase && (input.useGroq || !isCaseProviderAllowed()))) {
    return { status: "failed", model, code: "PROVIDER_NOT_CONFIGURED" };
  }

  const baseUrl = normalizeOpenAIBaseUrl(configuredUrl);
  const endpoint = `${baseUrl}/chat/completions`;

  // Private case synthesis has a single bounded attempt. Do not resend case prose
  // automatically after rate limits, network errors or a timeout.
  const maxAttempts = input.privateCase ? 1 : MAX_PROVIDER_ATTEMPTS;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    input.signal?.throwIfAborted();
    const timeout = AbortSignal.timeout(input.privateCase ? CASE_PROVIDER_ATTEMPT_TIMEOUT_MS : PROVIDER_ATTEMPT_TIMEOUT_MS);
    const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
    const endAttempt = input.startTiming?.("provider", attempt, provider, model);
    let httpStatus: number | undefined;
    let retryDelay: number | null;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          ...(input.useGroq && model === GROQ_DEFAULT_MODEL ? { reasoning_effort: "low" } : {}),
          ...(input.useGroq && !input.tools?.length ? { response_format: { type: "json_object" } } : {}),
          messages: input.messages,
          ...(input.tools?.length
            ? {
                tools: input.tools,
                tool_choice: "auto",
              }
            : {}),
        }),
        cache: "no-store",
        ...(input.privateCase ? { redirect: "error" as const } : {}),
        signal,
      });
      httpStatus = response.status;

      const payload = (await response.json().catch(() => null)) as
        | {
            choices?: Array<{
              message?: {
                role?: unknown;
                content?: unknown;
                tool_calls?: unknown;
              };
            }>;
          }
        | null;
      signal.throwIfAborted();

      if (!response.ok) {
        retryDelay = providerRetryDelay(response.status, response.headers.get("retry-after"));
        if (retryDelay === null || attempt === maxAttempts) {
          return mapProviderFailure(model, response.status, readSafeProviderMessage(payload));
        }
      } else {
        const rawMessage = payload?.choices?.[0]?.message;
        if (!rawMessage) {
          return { status: "failed", model, code: "PROVIDER_INVALID_RESPONSE" };
        }

        const toolCalls = Array.isArray(rawMessage.tool_calls)
          ? rawMessage.tool_calls.filter(isToolCall)
          : undefined;

        const content =
          typeof rawMessage.content === "string"
            ? rawMessage.content
            : rawMessage.content == null
              ? null
              : String(rawMessage.content);

        if (!content && !toolCalls?.length) {
          return { status: "failed", model, code: "PROVIDER_INVALID_RESPONSE" };
        }

        return {
          status: "ok",
          model,
          message: {
            role: "assistant",
            content,
            ...(toolCalls?.length ? { tool_calls: toolCalls } : {}),
          },
        };
      }
    } catch {
      input.signal?.throwIfAborted();
      if (timeout.aborted) return { status: "failed", model, code: "PROVIDER_ATTEMPT_TIMEOUT", httpStatus };
      if (attempt === maxAttempts) return { status: "failed", model, code: "PROVIDER_UNAVAILABLE" };
      retryDelay = 750;
    } finally {
      endAttempt?.(httpStatus, timeout.aborted || input.signal?.reason?.name === "TimeoutError");
    }

    const endRetry = input.startTiming?.("provider_retry", attempt, provider, model);
    try {
      await wait(retryDelay, undefined, { signal: input.signal });
    } finally {
      endRetry?.();
    }
  }

  return { status: "failed", model, code: "PROVIDER_UNAVAILABLE" };
}
