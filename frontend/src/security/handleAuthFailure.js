import { fail } from "../redux/WebTostar";
import { navigateTo } from "../components/navigationService";
import { clearAdminSession, clearSuperAdminSession } from "./sessionUtils";

let lastAdminRedirectAt = 0;
let lastSuperAdminRedirectAt = 0;

export function handleAdminAuthFailure(message) {
  const now = Date.now();
  if (now - lastAdminRedirectAt < 1500) {
    return;
  }
  lastAdminRedirectAt = now;

  clearAdminSession();
  fail(message || "Session expired. Please login again.");
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    navigateTo("/login", { replace: true });
  }
}

export function handleSuperAdminAuthFailure(message) {
  const now = Date.now();
  if (now - lastSuperAdminRedirectAt < 1500) {
    return;
  }
  lastSuperAdminRedirectAt = now;

  clearSuperAdminSession();
  fail(message || "Session expired. Please login again.");
  if (typeof window !== "undefined" && window.location.pathname !== "/superadmin/login") {
    try {
      navigateTo("/superadmin/login", { replace: true });
    } catch {
      window.location.replace("/superadmin/login");
    }
  }
}
