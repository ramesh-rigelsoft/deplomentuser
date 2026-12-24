import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import Cookies from "js-cookie";
import { BASE_URL, ENDPOINT } from "../redux/config";
import { SOLUTION_PAGES } from "../seo/seoHelpers";
import {
  AUTH_LOGOUT_STORAGE_KEY,
  isTokenValidAndUnexpired,
  parseJwtExpMillis,
} from "./sessionUtils";
import {
  handleAdminAuthFailure,
  handleSuperAdminAuthFailure,
} from "./handleAuthFailure";

const SOLUTION_SLUGS = new Set(SOLUTION_PAGES.map((p) => p.slug));

const PUBLIC_EXACT_PATHS = new Set([
  "/",
  "/login",
  "/signup",
  "/active-session",
  "/forgot-password",
  "/book-order",
  "/book-demo",
  "/about",
  "/contact",
  "/blog",
  "/superadmin/login",
]);

const POLL_INTERVAL_MS = 15_000;
const MIN_PING_GAP_MS = 3_000;
const MAX_TIMEOUT_MS = 2_147_483_647;

export function isSuperAdminProtectedPath(pathname) {
  return Boolean(pathname) && pathname.startsWith("/superadmin") && pathname !== "/superadmin/login";
}

export function isPublicPath(pathname) {
  if (!pathname) return true;
  if (PUBLIC_EXACT_PATHS.has(pathname) || SOLUTION_SLUGS.has(pathname)) return true;
  if (pathname.startsWith("/blog/")) return true;
  return false;
}

export function isAdminProtectedPath(pathname) {
  if (!pathname) return false;
  if (pathname.startsWith("/superadmin")) return false;
  return !isPublicPath(pathname);
}

function isExcludedAuthUrl(url) {
  if (!url || typeof url !== "string") return false;
  const lower = url.toLowerCase();
  return (
    lower.includes("/user/adminlogin") ||
    lower.includes("/user/login") ||
    lower.includes("/user/auth/") ||
    lower.includes("/superadmin/auth/login") ||
    lower.includes("/user/logout") ||
    lower.includes("/superadmin/auth/logout")
  );
}

function readTokenForScope(scope) {
  if (scope === "SUPERADMIN") {
    return Cookies.get("superadmin_token") || localStorage.getItem("superadmin_token") || "";
  }
  return Cookies.get("token") || "";
}

export default function SessionMonitor() {
  const { pathname } = useLocation();
  const lastPingAtRef = useRef(0);

  // Global axios 401 interceptor for direct Admin API calls
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error?.response?.status === 401) {
          const reqUrl = String(error?.config?.url || "");
          const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
          const targetsBackend = reqUrl.startsWith(BASE_URL);
          if (targetsBackend && !isExcludedAuthUrl(reqUrl) && isAdminProtectedPath(currentPath)) {
            handleAdminAuthFailure(error?.response?.data?.message);
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, []);

  // Active session watcher for every protected Admin / SuperAdmin route
  useEffect(() => {
    const isSuperAdmin = isSuperAdminProtectedPath(pathname);
    const isAdmin = isAdminProtectedPath(pathname);
    if (!isSuperAdmin && !isAdmin) {
      return undefined;
    }

    const scope = isSuperAdmin ? "SUPERADMIN" : "ADMIN";
    const onExpired = isSuperAdmin ? handleSuperAdminAuthFailure : handleAdminAuthFailure;

    let cancelled = false;
    let expiryTimer = null;
    let pollTimer = null;

    const initialToken = readTokenForScope(scope);
    if (!isTokenValidAndUnexpired(initialToken)) {
      onExpired("Session expired. Please login again.");
      return undefined;
    }

    const expMillis = parseJwtExpMillis(initialToken);
    if (expMillis !== null) {
      const remaining = Math.max(0, expMillis - Date.now());
      const delay = Math.min(remaining, MAX_TIMEOUT_MS);
      expiryTimer = setTimeout(() => {
        if (!cancelled) {
          onExpired("Session expired. Please login again.");
        }
      }, delay);
    }

    const checkServerSession = async (force = false) => {
      if (cancelled) return;
      const currentToken = readTokenForScope(scope);
      if (!currentToken) {
        onExpired("You have been logged out. Please login again.");
        return;
      }
      if (!isTokenValidAndUnexpired(currentToken)) {
        onExpired("Session expired. Please login again.");
        return;
      }
      const now = Date.now();
      if (!force && now - lastPingAtRef.current < MIN_PING_GAP_MS) {
        return;
      }
      lastPingAtRef.current = now;

      try {
        await axios.get(ENDPOINT.SESSION_STATUS, {
          headers: { Authorization: `Bearer ${currentToken}` },
          timeout: 8000,
        });
      } catch (err) {
        if (cancelled) return;
        // Ignore transient network errors so brief drops do not falsely logout users
        if (err?.response?.status === 401) {
          onExpired(
            err?.response?.data?.message || "Session expired or logged out. Please login again."
          );
        }
      }
    };

    // Immediate check on route entry
    checkServerSession(false);

    pollTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        checkServerSession(true);
      }
    }, POLL_INTERVAL_MS);

    const handleFocus = () => {
      checkServerSession(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkServerSession(false);
      }
    };

    const handleStorage = (e) => {
      if (cancelled) return;
      if (e.key === AUTH_LOGOUT_STORAGE_KEY && e.newValue) {
        try {
          const payload = JSON.parse(e.newValue);
          if (payload?.scope === scope) {
            onExpired("You have been logged out. Please login again.");
          }
        } catch {
          // Ignore malformed payloads
        }
      } else if (scope === "SUPERADMIN" && e.key === "superadmin_token" && !e.newValue) {
        onExpired("You have been logged out. Please login again.");
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      cancelled = true;
      if (expiryTimer) clearTimeout(expiryTimer);
      if (pollTimer) clearInterval(pollTimer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [pathname]);

  return null;
}
