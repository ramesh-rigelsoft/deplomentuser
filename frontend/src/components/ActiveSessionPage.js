import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FiMonitor,
  FiSmartphone,
  FiTablet,
  FiGlobe,
  FiClock,
  FiMapPin,
  FiMail,
  FiShield,
  FiKey,
  FiLogOut,
  FiArrowLeft,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiAlertTriangle,
  FiWifi,
} from "react-icons/fi";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import { encryptLoginField } from "../security/credentialCrypto";
import QunicLogo from "./QunicLogo";

const STORAGE_KEY = "active_session_conflict";

const formatLoginTime = (isoString, millis) => {
  try {
    const dt = millis ? new Date(Number(millis)) : isoString ? new Date(isoString) : null;
    if (!dt || Number.isNaN(dt.getTime())) return "Just now";
    return dt.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return isoString || "Active now";
  }
};

const getDeviceIcon = (deviceType) => {
  const lower = String(deviceType || "").toLowerCase();
  if (lower.includes("mobile")) return FiSmartphone;
  if (lower.includes("tablet")) return FiTablet;
  return FiMonitor;
};

const ActiveSessionPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isForgotRoute = location.pathname === "/forgot-password";

  const persisted = useMemo(() => {
    if (location.state && (location.state.sessionInfo || location.state.scope || location.state.account)) {
      return location.state;
    }
    if (isForgotRoute) return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [location.state, isForgotRoute]);

  const scope = String(persisted?.scope || persisted?.sessionInfo?.scope || "ADMIN").toUpperCase();
  const loginPath = persisted?.loginPath || (scope === "SUPERADMIN" ? "/superadmin/login" : "/login");
  const sessionInfo = isForgotRoute ? null : (persisted?.sessionInfo || null);
  const hasActionToken = Boolean(sessionInfo?.sessionActionToken);

  const [identifier, setIdentifier] = useState(
    hasActionToken ? "" : (persisted?.account || "")
  );
  const [maskedEmail, setMaskedEmail] = useState(sessionInfo?.maskedEmail || "");
  const displayMaskedAccount = maskedEmail || sessionInfo?.maskedEmail || sessionInfo?.account || "***";
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);

  const [activeTab, setActiveTab] = useState(isForgotRoute ? "reset" : "logout");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logoutAllLoading, setLogoutAllLoading] = useState(false);
  const redirectedRef = useRef(false);

  const isConflictMissingOrExpired =
    !isForgotRoute &&
    (!sessionInfo ||
      !sessionInfo.sessionActionToken ||
      (sessionInfo.expiresAtMillis && Date.now() >= Number(sessionInfo.expiresAtMillis)));

  const clearConflictStorage = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const redirectToLogin = (toastFn, msg) => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    clearConflictStorage();
    if (toastFn && msg) {
      toastFn(msg);
    }
    navigate(loginPath, { replace: true });
  };

  const isSessionExpiredError = (err) => {
    if (isForgotRoute) return false;
    if (err?.response?.status === 401) return true;
    const msg = String(err?.response?.data?.message || "");
    return /expired or invalid|please login again/i.test(msg);
  };

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  // Auto-redirect /active-session to login when conflict is missing, expired, or ended elsewhere
  useEffect(() => {
    if (isForgotRoute) return undefined;

    if (
      !sessionInfo ||
      !sessionInfo.sessionActionToken ||
      (sessionInfo.expiresAtMillis && Date.now() >= Number(sessionInfo.expiresAtMillis))
    ) {
      clearConflictStorage();
      navigate(loginPath, { replace: true });
      return undefined;
    }

    let cancelled = false;
    let expiryTimer = null;

    if (sessionInfo.expiresAtMillis) {
      const remaining = Math.max(0, Number(sessionInfo.expiresAtMillis) - Date.now());
      const delay = Math.min(remaining, 2_147_483_647);
      expiryTimer = setTimeout(() => {
        if (!cancelled) {
          redirectToLogin(fail, "Session expired. Please login again.");
        }
      }, delay);
    }

    const checkConflictStatus = async () => {
      if (cancelled || redirectedRef.current) return;
      try {
        const res = await axios.post(
          ENDPOINT.SESSION_CONFLICT_STATUS,
          { sessionActionToken: sessionInfo.sessionActionToken },
          { timeout: 8000 }
        );
        if (cancelled || redirectedRef.current) return;
        const statusData = res?.data?.data;
        if (statusData && statusData.active === false) {
          if (statusData.reason === "SESSION_ENDED") {
            redirectToLogin(success, "Active session ended. You can login now.");
          } else {
            redirectToLogin(fail, "Session expired. Please login again.");
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    checkConflictStatus();
    const pollTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        checkConflictStatus();
      }
    }, 10_000);

    const handleFocus = () => checkConflictStatus();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkConflictStatus();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      if (expiryTimer) clearTimeout(expiryTimer);
      clearInterval(pollTimer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isForgotRoute, sessionInfo, loginPath, navigate]);

  const DeviceIcon = getDeviceIcon(sessionInfo?.deviceType);

  const buildAccountPayload = () =>
    hasActionToken
      ? { sessionActionToken: sessionInfo.sessionActionToken, scope }
      : { email: identifier.trim(), scope };

  const handleDirectLogoutAllDevices = async () => {
    const actionToken = sessionInfo?.sessionActionToken;
    if (!actionToken) {
      fail("Please verify Email OTP on the right to logout all devices.");
      return;
    }
    setLogoutAllLoading(true);
    try {
      const res = await axios.post(ENDPOINT.SESSION_LOGOUT_ALL, {
        scope,
        sessionActionToken: actionToken,
      });
      clearConflictStorage();
      success(res?.data?.message || "All active device sessions have been logged out. You can now login.");
      navigate(loginPath, { replace: true });
    } catch (err) {
      if (isSessionExpiredError(err)) {
        redirectToLogin(fail, err?.response?.data?.message || "Session expired. Please login again.");
        return;
      }
      fail(err?.response?.data?.message || "Could not logout all devices. Please verify Email OTP to continue.");
    } finally {
      setLogoutAllLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!hasActionToken && !identifier.trim()) {
      fail(scope === "SUPERADMIN" ? "Please enter your Super Admin email or username." : "Please enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINT.EMAIL_OTP_SEND, buildAccountPayload());
      const data = res?.data?.data || {};
      if (data.maskedEmail) setMaskedEmail(data.maskedEmail);
      setOtpSent(true);
      setOtp("");
      setResendSeconds(60);
      success(res?.data?.message || "OTP sent to your registered email.");
    } catch (err) {
      if (isSessionExpiredError(err)) {
        redirectToLogin(fail, err?.response?.data?.message || "Session expired. Please login again.");
        return;
      }
      fail(err?.response?.data?.message || "Failed to send OTP email.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      fail("Please enter a valid 6-digit OTP.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINT.EMAIL_OTP_VERIFY, {
        ...buildAccountPayload(),
        otp: otp.trim(),
      });
      const data = res?.data?.data || {};
      if (data.verified && data.verificationToken) {
        setVerificationToken(data.verificationToken);
        setOtpVerified(true);
        if (data.maskedEmail) setMaskedEmail(data.maskedEmail);
        success("Email OTP verified! Choose your next action below.");
      } else {
        fail("OTP verification failed.");
      }
    } catch (err) {
      if (isSessionExpiredError(err)) {
        redirectToLogin(fail, err?.response?.data?.message || "Session expired. Please login again.");
        return;
      }
      fail(err?.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleForceLogout = async () => {
    if (!verificationToken) {
      fail("Please verify Email OTP first.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINT.SESSION_LOGOUT_ALL, {
        ...buildAccountPayload(),
        verificationToken,
      });
      clearConflictStorage();
      success(res?.data?.message || "All active device sessions logged out. Please login now.");
      navigate(loginPath, { replace: true });
    } catch (err) {
      if (isSessionExpiredError(err)) {
        redirectToLogin(fail, err?.response?.data?.message || "Session expired. Please login again.");
        return;
      }
      fail(err?.response?.data?.message || "Could not logout existing session.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!verificationToken) {
      fail("Please verify Email OTP first.");
      return;
    }
    if (!newPassword || newPassword.trim().length < 6) {
      fail("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      fail("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINT.FORGOT_PASSWORD_RESET, {
        ...buildAccountPayload(),
        verificationToken,
        newPassword: encryptLoginField(newPassword.trim()),
      });
      clearConflictStorage();
      success(res?.data?.message || "Password reset successfully! Please login with your new password.");
      navigate(loginPath, { replace: true });
    } catch (err) {
      if (isSessionExpiredError(err)) {
        redirectToLogin(fail, err?.response?.data?.message || "Session expired. Please login again.");
        return;
      }
      fail(err?.response?.data?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  if (isConflictMissingOrExpired) {
    return null;
  }

  return (
    <div
      className="min-vh-100 d-flex flex-column"
      style={{
        background:
          scope === "SUPERADMIN"
            ? "radial-gradient(circle at 50% 15%, #1e293b 0%, #0f172a 100%)"
            : "linear-gradient(135deg, #f1f5f9 0%, #e0e7ff 100%)",
      }}
    >
      {/* Top Bar */}
      <nav className="navbar navbar-dark bg-dark px-3 px-sm-4 shadow-sm flex-wrap gap-2">
        <Link to="/" className="navbar-brand fw-bold mb-0 d-inline-flex align-items-center gap-2 text-decoration-none">
          <QunicLogo size={30} />
          <span>QunicApp</span>
        </Link>
        <Link to={loginPath} className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-2">
          <FiArrowLeft size={14} />
          <span>Back to Login</span>
        </Link>
      </nav>

      {/* Main Content */}
      <div className="container py-4 py-md-5 flex-grow-1 d-flex align-items-center justify-content-center">
        <div className="row g-4 justify-content-center align-items-stretch w-100" style={{ maxWidth: sessionInfo ? "980px" : "480px" }}>
          {/* LEFT: ACTIVE LOGIN DETAILS CARD */}
          {sessionInfo && (
            <div className="col-12 col-lg-6">
              <div className="card border-0 shadow-lg rounded-4 h-100 overflow-hidden d-flex flex-column">
                <div
                  className="p-3 p-sm-4 text-white"
                  style={{
                    background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
                  }}
                >
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 48, height: 48, background: "rgba(255,255,255,0.18)" }}
                    >
                      <FiAlertTriangle size={24} />
                    </div>
                    <div>
                      <h5 className="mb-1 fw-bold">Already Logged In</h5>
                      <small className="opacity-75">
                        {scope === "SUPERADMIN" ? "Super Admin" : "Admin"} account is active on another device
                      </small>
                    </div>
                  </div>
                </div>

                <div className="card-body p-3 p-sm-4 d-flex flex-column gap-3">
                  {/* Device Header Box */}
                  <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-light border">
                    <div
                      className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 46, height: 46 }}
                    >
                      <DeviceIcon size={22} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="fw-bold text-dark">
                        {sessionInfo.deviceLabel || "Active Web Session"}
                      </div>
                      <small className="text-muted">
                        Device Type: <span className="fw-semibold text-dark">{sessionInfo.deviceType || "Desktop"}</span>
                      </small>
                    </div>
                  </div>

                  {/* Detail Rows (NOT using .list-group to avoid global absolute-position CSS conflict) */}
                  <div className="d-flex flex-column small border rounded-3 px-3 bg-white">
                    <div className="py-2 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-1 gap-sm-3">
                      <span className="text-muted d-inline-flex align-items-center gap-2 flex-shrink-0">
                        <FiGlobe size={15} className="text-primary" /> Browser / OS
                      </span>
                      <span className="fw-semibold text-dark text-break ms-auto text-end">
                        {sessionInfo.browser || "Unknown"} • {sessionInfo.os || "Unknown"}
                      </span>
                    </div>

                    <div className="py-2 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-1 gap-sm-3">
                      <span className="text-muted d-inline-flex align-items-center gap-2 flex-shrink-0">
                        <FiMapPin size={15} className="text-danger" /> Location
                      </span>
                      <span className="fw-semibold text-dark text-break ms-auto text-end">
                        {sessionInfo.location || "Unknown Location"}
                      </span>
                    </div>

                    <div className="py-2 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-1 gap-sm-3">
                      <span className="text-muted d-inline-flex align-items-center gap-2 flex-shrink-0">
                        <FiWifi size={15} className="text-info" /> IP Address
                      </span>
                      <span className="fw-semibold text-dark text-break ms-auto text-end">
                        {sessionInfo.ipAddress || "Unknown"}
                      </span>
                    </div>

                    <div className="py-2 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-1 gap-sm-3">
                      <span className="text-muted d-inline-flex align-items-center gap-2 flex-shrink-0">
                        <FiClock size={15} className="text-warning" /> Logged In At
                      </span>
                      <span className="fw-semibold text-dark text-break ms-auto text-end">
                        {formatLoginTime(sessionInfo.loginAt, sessionInfo.loginAtMillis)}
                      </span>
                    </div>

                    <div className="py-2 d-flex flex-wrap justify-content-between align-items-center gap-1 gap-sm-3">
                      <span className="text-muted d-inline-flex align-items-center gap-2 flex-shrink-0">
                        <FiMail size={15} className="text-success" /> Account
                      </span>
                      <span className="fw-semibold text-dark text-break ms-auto text-end">
                        {displayMaskedAccount}
                      </span>
                    </div>
                  </div>

                  {/* Direct Logout All Devices Action */}
                  {sessionInfo.sessionActionToken && (
                    <button
                      type="button"
                      className="btn btn-danger w-100 py-2 fw-semibold rounded-3 d-inline-flex align-items-center justify-content-center gap-2"
                      disabled={logoutAllLoading}
                      onClick={handleDirectLogoutAllDevices}
                    >
                      <FiLogOut size={16} />
                      <span>{logoutAllLoading ? "Logging out all devices..." : "Logout All Devices"}</span>
                    </button>
                  )}

                  <div
                    className="p-3 rounded-3 small mt-auto"
                    style={{ backgroundColor: "#fff8db", color: "#664d03", border: "1px solid #ffe69c" }}
                  >
                    For security, only <strong>1 active device</strong> is allowed at a time. Click{" "}
                    <strong>Logout All Devices</strong> to sign out everywhere, or verify your registered email with OTP on the right to{" "}
                    <strong>reset your password</strong>.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT: EMAIL OTP -> FORGOT PASSWORD / LOGOUT ALL */}
          <div className={sessionInfo ? "col-12 col-lg-6" : "col-12"}>
            <div className="card border-0 shadow-lg rounded-4 h-100 overflow-hidden d-flex flex-column">
              <div
                className="p-3 p-sm-4 text-white"
                style={{
                  background: "linear-gradient(135deg, #1d4ed8 0%, #4f46e5 100%)",
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 48, height: 48, background: "rgba(255,255,255,0.18)" }}
                  >
                    {otpVerified ? <FiCheckCircle size={24} /> : <FiShield size={24} />}
                  </div>
                  <div>
                    <h5 className="mb-1 fw-bold">
                      {otpVerified
                        ? "Email Verified"
                        : isForgotRoute
                          ? "Forgot Password"
                          : "Verify Email OTP"}
                    </h5>
                    <small className="opacity-75">
                      {otpVerified
                        ? "Reset your password or logout all devices"
                        : "Verify your registered email to reset password or manage session"}
                    </small>
                  </div>
                </div>
              </div>

              <div className="card-body p-3 p-sm-4 d-flex flex-column">
                {!otpVerified ? (
                  <>
                    {/* Step 1: Send OTP */}
                    <form onSubmit={handleSendOtp}>
                      <label className="form-label small fw-semibold text-dark">
                        {scope === "SUPERADMIN" ? "Super Admin Email / Username" : "Registered Email Address"}
                      </label>
                      <div className="input-group mb-3">
                        <span className="input-group-text bg-light">
                          <FiMail size={16} className="text-muted" />
                        </span>
                        {hasActionToken ? (
                          <input
                            type="text"
                            className="form-control bg-light text-muted fw-semibold"
                            value={displayMaskedAccount}
                            readOnly
                            disabled
                            aria-label="Masked registered email address"
                          />
                        ) : (
                          <input
                            type="text"
                            className="form-control"
                            placeholder={scope === "SUPERADMIN" ? "superadmin or email" : "Enter registered email"}
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            disabled={otpSent}
                            required
                          />
                        )}
                        {!hasActionToken && otpSent && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => {
                              setOtpSent(false);
                              setOtp("");
                              setResendSeconds(0);
                            }}
                          >
                            Change
                          </button>
                        )}
                      </div>

                      {!otpSent && (
                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2 fw-semibold rounded-3"
                          disabled={loading}
                        >
                          {loading ? "Sending OTP..." : "Send Email OTP"}
                        </button>
                      )}
                    </form>

                    {/* Step 2: Verify OTP */}
                    {otpSent && (
                      <form onSubmit={handleVerifyOtp} className="mt-3">
                        <div className="alert alert-info border-0 rounded-3 small py-2 mb-3">
                          A 6-digit OTP has been sent to <strong>{hasActionToken ? displayMaskedAccount : (maskedEmail || identifier)}</strong>. Valid for 10 minutes.
                        </div>
                        <label className="form-label small fw-semibold text-dark">Enter 6-Digit Email OTP</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          className="form-control form-control-lg text-center fw-bold mb-3"
                          style={{ letterSpacing: "8px" }}
                          placeholder="------"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          required
                        />
                        <button
                          type="submit"
                          className="btn btn-success w-100 py-2 fw-semibold rounded-3 mb-2"
                          disabled={loading}
                        >
                          {loading ? "Verifying..." : "Verify Email OTP"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-link w-100 btn-sm text-decoration-none"
                          disabled={loading || resendSeconds > 0}
                          onClick={handleSendOtp}
                        >
                          {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : "Resend Email OTP"}
                        </button>
                      </form>
                    )}
                  </>
                ) : (
                  <>
                    <div className="alert alert-success border-0 rounded-3 small d-flex align-items-center gap-2 py-2 mb-3">
                      <FiCheckCircle size={16} />
                      <span>
                        Verified email: <strong>{hasActionToken ? displayMaskedAccount : (maskedEmail || identifier)}</strong>
                      </span>
                    </div>

                    {!isForgotRoute && (
                      <div className="d-flex flex-column flex-sm-row gap-2 w-100 mb-3" role="group">
                        <button
                          type="button"
                          className={`btn btn-sm fw-semibold flex-fill ${activeTab === "logout" ? "btn-danger" : "btn-outline-danger"}`}
                          onClick={() => setActiveTab("logout")}
                        >
                          <FiLogOut className="me-1" size={14} /> Logout All Devices
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm fw-semibold flex-fill ${activeTab === "reset" ? "btn-primary" : "btn-outline-primary"}`}
                          onClick={() => setActiveTab("reset")}
                        >
                          <FiKey className="me-1" size={14} /> Forgot Password
                        </button>
                      </div>
                    )}

                    {!isForgotRoute && activeTab === "logout" && (
                      <div className="p-3 rounded-3 bg-light border">
                        <h6 className="fw-bold text-dark mb-2">Logout All Active Devices</h6>
                        <p className="small text-muted mb-3">
                          This will immediately invalidate the token on{" "}
                          <strong>{sessionInfo?.deviceLabel || "all active devices"}</strong> so you can login cleanly from this device.
                        </p>
                        <button
                          type="button"
                          className="btn btn-danger w-100 py-2 fw-semibold rounded-3"
                          disabled={loading}
                          onClick={handleForceLogout}
                        >
                          {loading ? "Logging out all devices..." : "Logout All Devices & Continue"}
                        </button>
                      </div>
                    )}

                    {(isForgotRoute || activeTab === "reset") && (
                      <form onSubmit={handleResetPassword}>
                        <label className="form-label small fw-semibold text-dark">New Password</label>
                        <div className="input-group mb-3">
                          <input
                            type={showPassword ? "text" : "password"}
                            className="form-control"
                            placeholder="Minimum 6 characters"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                          />
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => setShowPassword((v) => !v)}
                          >
                            {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                          </button>
                        </div>

                        <label className="form-label small fw-semibold text-dark">Confirm New Password</label>
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control mb-3"
                          placeholder="Re-enter new password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />

                        <button
                          type="submit"
                          className="btn btn-primary w-100 py-2 fw-semibold rounded-3"
                          disabled={loading}
                        >
                          {loading ? "Updating Password..." : "Reset Password & Clear Session"}
                        </button>
                      </form>
                    )}
                  </>
                )}

                <div className="text-center mt-auto pt-3 border-top">
                  <Link to={loginPath} className="small text-decoration-none fw-semibold">
                    <FiArrowLeft className="me-1" size={13} />
                    Return to {scope === "SUPERADMIN" ? "Super Admin" : "Admin"} Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActiveSessionPage;
