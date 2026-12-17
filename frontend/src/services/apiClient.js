const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

const browserApiBaseUrl = typeof window === "undefined"
  ? "http://localhost:5000"
  : `${window.location.protocol}//${window.location.hostname}:5000`;

export const API_BASE_URL = (configuredBaseUrl || browserApiBaseUrl).replace(/\/+$/, "");

export function getAccessToken() {
  return localStorage.getItem("userToken") || sessionStorage.getItem("uip_access_token");
}

export async function apiRequest(path, options = {}) {
  const send = async (requestOptions, retry = false) => {
    const headers = new Headers(requestOptions.headers || {});
    if (requestOptions.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const token = getAccessToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      credentials: "include",
      headers,
    });

    if (
      response.status === 401 &&
      !retry &&
      !path.startsWith("/api/auth/")
    ) {
      const refresh = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "X-Client-Type": "browser" },
      });
      if (refresh.ok) return send(requestOptions, true);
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
