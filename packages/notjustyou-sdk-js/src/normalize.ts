import type { SignalSymptom } from "./types.js";
import type { SupportedServiceId } from "./types.js";

const NETWORK_ERROR_NAMES = new Set([
  "AbortError",
  "TimeoutError",
  "APIConnectionError",
  "APIConnectionTimeoutError",
]);
const NETWORK_ERROR_CODES = new Set([
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
]);
const MAX_CAUSE_DEPTH = 5;
// Matches codes such as insufficient_quota, credit_balance_exhausted,
// project_spend_limit_exceeded, and billing_error.
const BILLING_CODE_PATTERN =
  /billing|credit|payment_required|insufficient_quota|spend_limit|usage_limit_exceeded/i;

export interface NormalizedErrorSignal {
  symptom: SignalSymptom;
  statusCode?: number;
  errorCode?: string;
}

export function normalizeOpenAiError(error: unknown): NormalizedErrorSignal {
  return normalizeByProvider("openai-api", error);
}

// Returns null for billing failures: they concern one account, not the service.
export function normalizeProviderError(
  serviceId: SupportedServiceId,
  error: unknown,
): NormalizedErrorSignal | null {
  if (isBillingError(error)) return null;

  return normalizeByProvider(serviceId, error);
}

function normalizeByProvider(
  serviceId: SupportedServiceId,
  error: unknown,
): NormalizedErrorSignal {
  const statusCode = readStatusCode(error);
  const errorCode = readErrorCode(error, serviceId);

  const networkErrorCode = readNetworkErrorCode(error, statusCode);
  if (networkErrorCode) {
    return { symptom: "network_error", errorCode: errorCode ?? networkErrorCode };
  }

  if (serviceId === "google-gemini-api" && isGeminiModelUnavailable(statusCode, errorCode)) {
    return {
      symptom: "model_unavailable",
      ...(statusCode ? { statusCode } : {}),
      ...(errorCode ? { errorCode } : {}),
    };
  }

  if (statusCode === 429 || isRateLimitedCode(errorCode)) {
    return {
      symptom: "rate_limited",
      ...(statusCode ? { statusCode } : {}),
      ...(errorCode ? { errorCode } : {}),
    };
  }

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    (serviceId === "anthropic-claude-api" && isAnthropicAuthCode(errorCode))
  ) {
    return {
      symptom: "auth_error",
      ...(statusCode ? { statusCode } : {}),
      ...(errorCode ? { errorCode } : {}),
    };
  }

  if (statusCode && statusCode >= 500) {
    return { symptom: "error", statusCode, ...(errorCode ? { errorCode } : {}) };
  }

  return {
    symptom: statusCode ? "error" : "unknown",
    ...(statusCode ? { statusCode } : {}),
    ...(errorCode ? { errorCode } : {}),
  };
}

function isBillingError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const statusCode = readStatusCode(error);
  if (statusCode === 402) return true;
  // A provider outage stays reportable even if its code mentions billing.
  if (statusCode && statusCode >= 500) return false;

  const record = error as Record<string, unknown>;
  const nested = readNestedValue(record.error, "error");
  // Check every field: OpenAI pairs a specific code with a broad type, and
  // Anthropic reports a spend cap as rate_limit_error with a separate code.
  return [
    record.code,
    record.type,
    record.errorCode,
    readNestedValue(record.error, "code"),
    readNestedValue(record.error, "type"),
    readNestedValue(nested, "code"),
    readNestedValue(nested, "type"),
    readNestedValue(readNestedValue(nested, "details"), "error_code"),
  ].some((value) => typeof value === "string" && BILLING_CODE_PATTERN.test(value));
}

function readStatusCode(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const record = error as Record<string, unknown>;
  const value = record.statusCode ?? record.status ?? readNestedNumber(record.error, "code");

  return typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 599
    ? value
    : undefined;
}

function readErrorCode(error: unknown, serviceId: SupportedServiceId) {
  if (!error || typeof error !== "object") return undefined;
  const record = error as Record<string, unknown>;

  if (serviceId === "google-gemini-api") {
    const geminiValue =
      readNestedString(record.error, "status") ??
      readNestedString(record.error, "type") ??
      readNestedString(record.error, "code") ??
      readString(record.code) ??
      readString(record.type) ??
      readString(record.status);

    if (geminiValue) {
      return normalizeErrorCodeValue(geminiValue);
    }

    return undefined;
  }

  const value =
    readString(record.code) ??
    readString(record.type) ??
    // Anthropic SDKs before 0.90 keep the API type only inside the response body.
    readNestedString(readNestedValue(record.error, "error"), "type") ??
    readNestedString(record.error, "status") ??
    readNestedString(record.error, "type") ??
    readNestedString(record.error, "code") ??
    readString(record.name);

  // The generic class name says nothing about the failure.
  if (!value || value === "Error") return undefined;
  return normalizeErrorCodeValue(value);
}

function normalizeErrorCodeValue(value: string) {
  if (!/^[a-zA-Z][a-zA-Z0-9_.:-]{0,119}$/.test(value)) return undefined;

  return (
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value) ||
    /(?:^|[\s'"])(?:\/Users\/|\/home\/|~\/|[A-Za-z]:\\Users\\)/.test(value) ||
    /\b(?:Bearer\s+\S+|sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{20,}|njy_[A-Za-z0-9_-]+|api[_-]?key\s*[:=]|token\s*[:=]|cookie\s*[:=])/i.test(value)
  )
    ? undefined
    : value;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function readNestedValue(input: unknown, key: string) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  return (input as Record<string, unknown>)[key];
}

function readNestedString(input: unknown, key: string) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  return readString((input as Record<string, unknown>)[key]);
}

function readNestedNumber(input: unknown, key: string) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  const value = (input as Record<string, unknown>)[key];
  return typeof value === "number" ? value : undefined;
}

function readNetworkErrorCode(error: unknown, statusCode: number | undefined) {
  if (!error || typeof error !== "object") return undefined;
  const record = error as Record<string, unknown>;

  const code = readString(record.code);
  if (code && NETWORK_ERROR_CODES.has(code)) return code;

  // The OpenAI SDK leaves `name` as "Error", so the class name is needed too.
  const name = [readString(record.name), readString(record.constructor?.name)].find(
    (value) => value !== undefined && NETWORK_ERROR_NAMES.has(value),
  );

  // Provider SDKs and fetch keep the transport code on a nested cause.
  return (statusCode ? undefined : readNetworkCauseCode(record.cause)) ?? name;
}

function readNetworkCauseCode(cause: unknown) {
  let current = cause;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth += 1) {
    if (!current || typeof current !== "object") return undefined;
    const record = current as Record<string, unknown>;
    const code = readString(record.code);
    if (code && NETWORK_ERROR_CODES.has(code)) return code;
    current = record.cause;
  }
  return undefined;
}

function isRateLimitedCode(errorCode: string | undefined) {
  if (!errorCode) return false;
  const normalized = errorCode.toLowerCase();
  return (
    normalized.includes("rate_limit") ||
    normalized.includes("ratelimit") ||
    normalized.includes("quota") ||
    normalized === "resource_exhausted"
  );
}

function isAnthropicAuthCode(errorCode: string | undefined) {
  if (!errorCode) return false;
  const normalized = errorCode.toLowerCase();
  return normalized.includes("auth") || normalized.includes("permission");
}

function isGeminiModelUnavailable(statusCode: number | undefined, errorCode: string | undefined) {
  if (statusCode === 404 && !errorCode) return true;
  if (!errorCode) return false;
  const normalized = errorCode.toLowerCase();

  return (
    normalized.includes("model_unavailable") ||
    normalized.includes("model_not_found") ||
    (statusCode === 404 && normalized.includes("not_found"))
  );
}
