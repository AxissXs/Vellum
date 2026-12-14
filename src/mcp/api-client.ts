export type VellumQuery = Record<string, string | number | undefined>;

export interface VellumApiClient {
  get<T = unknown>(path: string, query?: VellumQuery): Promise<T>;
  post<T = unknown>(path: string, body: unknown): Promise<T>;
  patch<T = unknown>(path: string, body: unknown): Promise<T>;
}

export interface VellumApiClientOptions {
  baseUrl: string;
  apiToken: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const TOKEN_PATTERN = /^vellum_[0-9a-f]{16}$/;

export class VellumApiError extends Error {
  constructor(readonly status: number) {
    super(getSafeStatusMessage(status));
    this.name = "VellumApiError";
  }
}

export function createVellumApiClient({
  baseUrl,
  apiToken,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: VellumApiClientOptions): VellumApiClient {
  const normalizedBaseUrl = validateBaseUrl(baseUrl);

  if (!TOKEN_PATTERN.test(apiToken)) {
    throw new Error("VELLUM_API_TOKEN must be a Vellum token in the form vellum_ followed by 16 hexadecimal characters.");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error("The Vellum API timeout must be a positive integer number of milliseconds.");
  }

  return {
    get: <T>(path: string, query?: VellumQuery) =>
      request<T>("GET", path, normalizedBaseUrl, apiToken, fetchImpl, timeoutMs, undefined, query),
    post: <T>(path: string, body: unknown) =>
      request<T>("POST", path, normalizedBaseUrl, apiToken, fetchImpl, timeoutMs, body),
    patch: <T>(path: string, body: unknown) =>
      request<T>("PATCH", path, normalizedBaseUrl, apiToken, fetchImpl, timeoutMs, body),
  };
}

function validateBaseUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("VELLUM_BASE_URL must be a valid absolute URL.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("VELLUM_BASE_URL must use HTTPS (HTTP is allowed only for localhost).");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("VELLUM_BASE_URL must not contain credentials, a query string, or a fragment.");
  }
  if (parsed.pathname !== "/") {
    throw new Error("VELLUM_BASE_URL must be the Vellum instance origin without an /api path.");
  }

  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (parsed.protocol === "http:" && !localHosts.has(parsed.hostname.toLowerCase())) {
    throw new Error("VELLUM_BASE_URL must use HTTPS except for localhost.");
  }

  return `${parsed.origin}/`;
}

async function request<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  baseUrl: string,
  apiToken: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  body?: unknown,
  query?: VellumQuery
): Promise<T> {
  const url = new URL(path.replace(/^\/+/, ""), baseUrl);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${apiToken}`,
  };
  const init: RequestInit = {
    method,
    headers,
    signal: controller.signal,
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetchImpl(url, init);
  } catch {
    if (controller.signal.aborted) {
      throw new Error("The Vellum API request timed out.");
    }
    throw new Error("Unable to reach the Vellum API. Check VELLUM_BASE_URL and network connectivity.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) throw new VellumApiError(response.status);

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("Vellum returned an invalid JSON response.");
  }
}

function getSafeStatusMessage(status: number): string {
  switch (status) {
    case 400:
      return "Vellum rejected the request (HTTP 400). Check the supplied fields or filters.";
    case 401:
      return "Vellum rejected the API token. Check that it is valid and has not expired.";
    case 403:
      return "The token's Vellum user is not permitted to perform this action.";
    case 404:
      return "The resource was not found or is not visible to the token's Vellum user.";
    case 429:
      return "Vellum rejected the request due to an upstream request limit (HTTP 429).";
    default:
      return `Vellum API request failed (HTTP ${status}).`;
  }
}
