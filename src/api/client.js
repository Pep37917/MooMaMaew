/**
 * ─────────────────────────────────────────────────────────────────────────────
 * API client — the only place that talks to the backend (backend/README.md).
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *   api.get("/words", { q: "fridge" })    → parsed JSON
 *   api.post("/answers", body)            → parsed JSON
 *
 * - Base URL from VITE_API_BASE_URL (see .env.example), e.g. http://localhost:8000
 * - Sends `Authorization: Bearer <access>` when signed in.
 * - On 401 `token_expired` it refreshes once (single-flight) and retries.
 * - If the session can't be refreshed it clears tokens and fires
 *   `onSessionExpired` (AuthContext opens the sign-in modal — doc 2.2).
 * - Every failure throws ApiError with the backend envelope's status/code/message.
 */

const BASE = `${(import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, "")}/api`;
const TOKENS_KEY = "mmm_tokens";

export class ApiError extends Error {
  constructor({ status = 0, code = "network_error", message = "Can't reach the server. Check your connection.", details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// ── token storage ────────────────────────────────────────────────────────────
// NOTE: localStorage is readable by any script on the page (XSS). The backend
// can move the refresh token to an HttpOnly cookie later; only this block changes.
export const tokens = {
  get() {
    try { return JSON.parse(localStorage.getItem(TOKENS_KEY)) || null; } catch { return null; }
  },
  set(pair) {
    try { localStorage.setItem(TOKENS_KEY, JSON.stringify({ access: pair.access, refresh: pair.refresh })); } catch { /* private mode */ }
  },
  clear() {
    try { localStorage.removeItem(TOKENS_KEY); } catch { /* private mode */ }
  },
};

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

// ── core request ─────────────────────────────────────────────────────────────
async function send(method, path, { body, query, auth = true } = {}) {
  const url = new URL(BASE + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    }
  }
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const access = auth ? tokens.get()?.access : null;
  if (access) headers.Authorization = `Bearer ${access}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError();
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? { status: res.status, code: "error", message: `Request failed (${res.status})` });
  return data;
}

let refreshing = null;
function refreshTokens() {
  // Single-flight: concurrent 401s share one refresh call.
  refreshing ??= (async () => {
    const refresh = tokens.get()?.refresh;
    if (!refresh) throw new ApiError({ status: 401, code: "not_authenticated", message: "Sign in to continue." });
    const pair = await send("POST", "/auth/refresh", { body: { refresh }, auth: false });
    tokens.set(pair);
    return pair;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

async function request(method, path, opts = {}) {
  try {
    return await send(method, path, opts);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401 || opts.auth === false) throw err;
    if (err.code === "token_expired") {
      try {
        await refreshTokens();
      } catch (refreshErr) {
        // Only a refused token ends the session. A dropped connection, a busy
        // server or a rate limit is temporary: keep the tokens and try again later.
        if (refreshErr.status === 401) {
          tokens.clear();
          onSessionExpired();
        }
        throw refreshErr;
      }
      return send(method, path, opts);
    }
    tokens.clear();
    onSessionExpired();
    throw err;
  }
}

export const api = {
  get: (path, query) => request("GET", path, { query }),
  post: (path, body) => request("POST", path, { body }),
  put: (path, body) => request("PUT", path, { body }),
  del: (path, query) => request("DELETE", path, { query }),
  // auth endpoints never carry (or refresh) an access token
  public: {
    get: (path) => send("GET", path, { auth: false }),
    post: (path, body) => send("POST", path, { body, auth: false }),
  },
};

/** Random id for answer submissions — the backend rejects a resent id with 409. */
export const submissionId = () =>
  globalThis.crypto?.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (c ^ (Math.random() * 16) >> (c / 4)).toString(16));
