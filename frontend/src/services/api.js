/**
 * STAFF API Client
 * Wraps all backend endpoints with Basic Auth credentials and robust error handling
 */

let activeCredentials = localStorage.getItem("staff_auth_credentials") || "admin:admin";

export function setApiCredentials(username, password) {
  if (!username) {
    activeCredentials = "";
    localStorage.removeItem("staff_auth_credentials");
  } else {
    activeCredentials = `${username}:${password}`;
    localStorage.setItem("staff_auth_credentials", activeCredentials);
  }
}

export function getApiCredentials() {
  return activeCredentials;
}

const LOOKUP_CACHE_TTL_MS = 30_000;
const LOOKUP_PATHS = new Set(["/api/departments", "/api/job-titles", "/api/skills"]);
const lookupCache = new Map();

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") {
    lookupCache.clear();
  } else if (LOOKUP_PATHS.has(path)) {
    const cached = lookupCache.get(path);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
  }

  const headers = { Accept: "application/json", ...(options.headers || {}) };

  if (activeCredentials && !headers["Authorization"]) {
    headers["Authorization"] = `Basic ${btoa(activeCredentials)}`;
  }

  const init = {
    method: options.method || "GET",
    credentials: "include",
    headers,
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }

  let response;
  const attempts = init.method === "GET" ? 3 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      response = await fetch(path, init);
      break;
    } catch {
      if (attempt + 1 < attempts) {
        await new Promise((resolve) => window.setTimeout(resolve, 300 * (attempt + 1)));
        continue;
      }
      const error = new Error(`STAFF connection was interrupted. Check that the server is running, then refresh and retry.`);
      error.name = "StaffConnectionError";
      throw error;
    }
  }

  const raw = response.status === 204 ? "" : await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === "object"
        ? data.message || data.error || data.detail || `Request failed (${response.status})`
        : String(data || "").trim() || `Request failed (${response.status})`;
    throw new Error(
      response.status === 401
        ? "Sign in to STAFF to continue."
        : response.status === 403
        ? "Your current role does not have access to this action."
        : message
    );
  }

  return data;
}

export function asList(val) {
  return Array.isArray(val) ? val : [];
}

export async function safeList(path) {
  try {
    return asList(await api(path));
  } catch {
    return [];
  }
}

export function employeeName(person) {
  if (!person) return "Unnamed employee";
  return `${person.firstName || ""} ${person.lastName || ""}`.trim() || "Unnamed employee";
}

export function initials(person) {
  if (!person) return "?";
  const first = String(person.firstName || "").trim()[0] || "";
  const last = String(person.lastName || "").trim()[0] || "";
  return `${first}${last}`.toUpperCase() || "?";
}

export function formatDate(value) {
  if (!value) return "—";
  return String(value);
}

export const dateToday = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
