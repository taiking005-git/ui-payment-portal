import { buildApiUrl, isBackendEnabled } from "./config";

export const AUTH_TOKEN_KEY = "ui_admin_token";

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

export function unwrapApiData(payload) {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  if (Object.prototype.hasOwnProperty.call(payload, "success") && Object.prototype.hasOwnProperty.call(payload, "data")) {
    return payload.data;
  }

  return payload;
}

export async function apiRequest(path, options = {}) {
  if (!isBackendEnabled) {
    return { ok: false, disabled: true, status: 0, data: null };
  }

  try {
    const token = getAuthToken();
    const response = await fetch(buildApiUrl(path), {
      ...options,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await response.json();
    }

    return {
      ok: response.ok,
      disabled: false,
      status: response.status,
      data,
    };
  } catch {
    return { ok: false, disabled: false, status: 0, data: null };
  }
}
