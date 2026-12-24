import Cookies from "js-cookie";

export const AUTH_LOGOUT_STORAGE_KEY = "qunic_auth_logout_event";

const ADMIN_COOKIE_NAMES = [
  "tab",
  "name",
  "role",
  "companyName",
  "username",
  "secretCode",
  "secret",
  "fileName",
  "token",
  "language",
  "branchCode",
  "multipleBranch",
  "allowLowStockAlert",
];

/**
 * Safely parses the JWT exp claim and returns expiration time in epoch milliseconds,
 * or null if the token is missing/malformed or has no numeric exp claim.
 */
export function parseJwtExpMillis(token) {
  if (!token || typeof token !== "string") {
    return null;
  }
  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    return null;
  }
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonStr = atob(padded);
    const payload = JSON.parse(jsonStr);
    if (payload && typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

export function isTokenValidAndUnexpired(token) {
  if (!token || typeof token !== "string") {
    return false;
  }
  const trimmed = token.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") {
    return false;
  }
  const expMillis = parseJwtExpMillis(trimmed);
  if (expMillis !== null && expMillis <= Date.now()) {
    return false;
  }
  return true;
}

export function broadcastLogout(scope) {
  try {
    localStorage.setItem(
      AUTH_LOGOUT_STORAGE_KEY,
      JSON.stringify({ scope, at: Date.now() })
    );
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function clearAdminSession() {
  ADMIN_COOKIE_NAMES.forEach((name) => Cookies.remove(name));
  try {
    localStorage.clear();
  } catch {
    // Ignore storage errors
  }
  try {
    sessionStorage.clear();
  } catch {
    // Ignore storage errors
  }
  broadcastLogout("ADMIN");
}

export function clearSuperAdminSession() {
  Cookies.remove("superadmin_token");
  try {
    localStorage.removeItem("superadmin_token");
    localStorage.removeItem("superadmin_user");
  } catch {
    // Ignore storage errors
  }
  try {
    sessionStorage.removeItem("active_session_conflict");
  } catch {
    // Ignore storage errors
  }
  broadcastLogout("SUPERADMIN");
}
