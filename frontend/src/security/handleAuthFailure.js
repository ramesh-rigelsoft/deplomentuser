import Cookies from "js-cookie";
import { fail } from "../redux/WebTostar";
import { navigateTo } from "../components/navigationService";

let lastRedirectAt = 0;

export function handleAdminAuthFailure(message) {
  const now = Date.now();
  if (now - lastRedirectAt < 1500) {
    return;
  }
  lastRedirectAt = now;

  Cookies.remove("tab");
  Cookies.remove("name");
  Cookies.remove("role");
  Cookies.remove("companyName");
  Cookies.remove("username");
  Cookies.remove("secretCode");
  Cookies.remove("secret");
  Cookies.remove("fileName");
  Cookies.remove("token");
  Cookies.remove("language");
  Cookies.remove("branchCode");
  Cookies.remove("multipleBranch");
  Cookies.remove("allowLowStockAlert");
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (e) {
    // Ignore storage errors
  }

  fail(message || "Session expired. Please login again.");
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    navigateTo("/login");
  }
}
