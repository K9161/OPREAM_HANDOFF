const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

// Local dev: the API runs on port 5000 of the same host.
// Production build: set VITE_API_BASE_URL (e.g. the Railway URL); otherwise same-origin is used.
const browserApiBaseUrl = typeof window === "undefined"
  ? "http://localhost:5000"
  : import.meta.env.DEV
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : "";

export const API_BASE_URL = (configuredBaseUrl || browserApiBaseUrl).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 25000;

export function getAccessToken() {
  return localStorage.getItem("userToken") || sessionStorage.getItem("uip_access_token");
}

// Public auth endpoints: a 401 here means "wrong credentials / bad token", never "session expired",
// so they must not trigger a silent refresh. Every other path (including /api/auth/me and
// /api/auth/admin-invitations) refreshes the session once on 401 and retries.
const NO_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/activate",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-verification",
  "/api/auth/options",
];

function shouldRefreshOn401(path) {
  const clean = String(path).split("?")[0];
  return !NO_REFRESH_PATHS.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

// One refresh at a time: parallel requests that all get 401 share the same refresh call
// (refresh tokens rotate, so a second parallel refresh would invalidate the first).
let refreshInFlight = null;

function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "X-Client-Type": "browser" },
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function apiRequest(path, options = {}) {
  const send = async (requestOptions, retry = false) => {
    const headers = new Headers(requestOptions.headers || {});
    // The backend's browser-compat layer (cookie sessions + { data } responses) only
    // activates with this header, so every browser request must carry it.
    if (!headers.has("X-Client-Type")) headers.set("X-Client-Type", "browser");
    if (requestOptions.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const token = getAccessToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    // Never let a stuck server keep the UI waiting forever.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...requestOptions,
        credentials: "include",
        headers,
        signal: requestOptions.signal || controller.signal,
      });
    } catch (networkError) {
      if (networkError?.name === "AbortError") {
        const timeoutError = new Error("The server took too long to respond. Please try again.");
        timeoutError.status = 408;
        throw timeoutError;
      }
      throw networkError;
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 401 && !retry && shouldRefreshOn401(path)) {
      if (await refreshSession()) return send(requestOptions, true);
    }

    return response;
  };

  const response = await send(options);

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text();

  if (!response.ok) {
    const error = new Error(
      typeof data === "string"
        ? data
        : data?.message || data?.error || `Request failed (${response.status})`,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function loginRequest(account, password, rememberMe = false) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    headers: { "X-Client-Type": "browser" },
    body: JSON.stringify({ account, password, rememberMe }),
  });
}
