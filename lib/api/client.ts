import {
  API_BASE_URL,
  API_DEBUG,
  API_TIMEOUT_MS,
  TOKEN_STORAGE_KEY,
} from "@/lib/config";
import { readStorageValue, setStoredValue } from "@/lib/storage";
import type { ApiEnvelope, ApiSuccessResponse, LoginResponse } from "@/lib/types";

const MAX_AUTH_RETRIES = 1;

export class ApiError extends Error {
  public code?: string;
  public aiDetails?: string;
  public suggestions?: import("@/lib/types").Suggestion[];
  public docsUrl?: string;
  public supportUrl?: string;

  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isApiSuccess<T>(body: ApiEnvelope<T>): body is ApiSuccessResponse<T> {
  return body.status === "success";
}

async function parseApiEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  try {
    return (await response.json()) as ApiEnvelope<T>;
  } catch {
    return {
      status: "error",
      message: response.statusText || "Invalid API response",
    };
  }
}

function toApiError<T>(response: Response, body: ApiEnvelope<T>) {
  if (response.status === 429) {
    const err = new ApiError(429, "Too many requests. Please try again later.", {
      retryAfter: response.headers.get("Retry-After"),
      ...(isApiSuccess(body) ? {} : { errors: body.errors }),
    });
    if (!isApiSuccess(body)) {
      err.code = body.code;
      err.aiDetails = body.details;
      err.suggestions = body.suggestions;
      err.docsUrl = body.docs_url;
      err.supportUrl = body.support_url;
    }
    return err;
  }

  if (isApiSuccess(body)) {
    return new ApiError(response.status, body.message || `HTTP ${response.status}`);
  }

  const err = new ApiError(response.status, body.message || `HTTP ${response.status}`, body.errors);
  err.code = body.code;
  err.aiDetails = body.details;
  err.suggestions = body.suggestions;
  err.docsUrl = body.docs_url;
  err.supportUrl = body.support_url;
  return err;
}

async function fetchWithTimeout(path: string, init: RequestInit, timeoutMs?: number) {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs ?? API_TIMEOUT_MS);

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(0, "Request timeout");
    }
    throw error;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

export async function request<T>(
  path: string,
  init?: RequestInit,
  token?: string,
  canRetry = true,
  retryCount = 0,
  timeoutMs?: number,
): Promise<ApiSuccessResponse<T>> {
  const authToken = token || (typeof window !== "undefined" ? readStorageValue(TOKEN_STORAGE_KEY, "") : "");
  const headers = new Headers(init?.headers || {});
  if (!(init?.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }
  if (!headers.has("X-Tenant-ID") && typeof window !== "undefined") {
    const activeTenantId = readStorageValue("webjoz_active_tenant_id", "") || readStorageValue("giwangan_active_tenant_id", "");
    if (activeTenantId) {
      headers.set("X-Tenant-ID", activeTenantId);
    }
  }

  const method = init?.method || "GET";
  if (API_DEBUG) {
    console.warn(`[API] ${method} ${path}`);
  }

  const response = await fetchWithTimeout(path, {
    ...init,
    headers,
    cache: "no-store",
    credentials: "include",
  }, timeoutMs);

  if (API_DEBUG) {
    console.warn(`[API] ${method} ${path} -> ${response.status}`);
  }

  // 401 from credential endpoints means bad credentials/OTP/link, not an expired session.
  // Don't refresh+redirect here or the login UI loses the error (and waits for refresh timeout).
  const isCredentialAuthPath =
    path === "/auth/login" ||
    path === "/auth/verify-otp" ||
    path === "/auth/magic-link/verify";

  if (
    response.status === 401 &&
    canRetry &&
    retryCount < MAX_AUTH_RETRIES &&
    path !== "/auth/refresh" &&
    !isCredentialAuthPath
  ) {
    try {
      const body = await refreshAccessToken();
      if (body.data.access_token) {
        return request<T>(path, init, body.data.access_token, false, retryCount + 1, timeoutMs);
      }
    } catch (err) {
      console.error("Token refresh failed:", err);
    }

    setStoredValue(TOKEN_STORAGE_KEY, "");
    if (typeof window !== "undefined") {
      window.location.href = "/login?expired=true";
    }
  }

  const body = await parseApiEnvelope<T>(response);
  if (!response.ok || !isApiSuccess(body)) {
    throw toApiError(response, body);
  }
  return body;
}

const REFRESH_STATE_KEY = "__webjoz_refresh_state__";
const REFRESH_COALESCE_MS = 1000;
const REFRESH_FAIL_COOLDOWN_MS = 10_000;

interface RefreshState {
  inFlight: Promise<ApiSuccessResponse<LoginResponse>> | null;
  lastAt: number;
  lastPromise: Promise<ApiSuccessResponse<LoginResponse>> | null;
  failCooldownUntil: number;
}

function refreshState(): RefreshState {
  const g = globalThis as unknown as Record<string, unknown>;
  let s = g[REFRESH_STATE_KEY] as RefreshState | undefined;
  if (!s) {
    s = { inFlight: null, lastAt: 0, lastPromise: null, failCooldownUntil: 0 };
    g[REFRESH_STATE_KEY] = s;
  }
  return s;
}

export function refreshAccessToken(): Promise<ApiSuccessResponse<LoginResponse>> {
  const state = refreshState();
  const now = Date.now();

  if (state.inFlight) {
    return state.inFlight;
  }

  if (state.lastPromise && now - state.lastAt < REFRESH_COALESCE_MS) {
    return state.lastPromise;
  }

  if (state.failCooldownUntil > now && state.lastPromise) {
    return state.lastPromise;
  }

  const attempt = doRefreshAccessToken().finally(() => {
    if (state.inFlight === attempt) {
      state.inFlight = null;
    }
  });

  state.inFlight = attempt;
  state.lastAt = now;
  state.lastPromise = attempt;
  attempt.catch(() => {
    state.failCooldownUntil = Date.now() + REFRESH_FAIL_COOLDOWN_MS;
  });

  return attempt;
}

async function doRefreshAccessToken() {
  const refreshResponse = await fetchWithTimeout("/auth/refresh", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    cache: "no-store",
  });

  const body = await parseApiEnvelope<LoginResponse>(refreshResponse);
  if (!refreshResponse.ok || !isApiSuccess(body)) {
    throw toApiError(refreshResponse, body);
  }

  if (body.data.access_token) {
    setStoredValue(TOKEN_STORAGE_KEY, body.data.access_token);
  }

  return body;
}
