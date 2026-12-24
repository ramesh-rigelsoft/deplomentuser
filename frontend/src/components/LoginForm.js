import React, { useState } from "react";
import bg from "../asset/keyvisual-risk-based-management.jpg";
import { Link, useNavigate } from "react-router-dom";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import { navigateTo } from "../components/navigationService";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../i18n";
import axios from "axios";
import { BASE_URL, ENDPOINT } from "../redux/config";
import QunicLogo from "./QunicLogo";
import LoginCaptcha from "./LoginCaptcha";
import { encryptLoginField } from "../security/credentialCrypto";


const HomePage = () => {

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { syncLoginLanguage, t } = useTranslation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [captchaText, setCaptchaText] = useState("");
  const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshCaptcha = () => {
    setCaptchaId("");
    setCaptchaText("");
    setCaptchaRefreshKey((prev) => prev + 1);
  };

  const loginAccount = async () => {
    try {
      const trimmedUser = username.trim();
      const lowerUser = trimmedUser.toLowerCase();
      const trimmedCaptcha = captchaText.trim();

      if (lowerUser === "superadmin" || lowerUser === "superadmin@qunicapp.com" || lowerUser === "superadmin@qunic.com" || lowerUser === "superadmin@rigelsoft.com") {
        fail("Super Admin account cannot login from this page.");
        return;
      }

      if (!captchaId || !trimmedCaptcha) {
        fail("Please verify that you are not a robot.");
        return;
      }

      setLoading(true);
      const res = await API.loginAccount(dispatch, {
        username: encryptLoginField(trimmedUser),
        password: encryptLoginField(password),
        captchaId,
        captchaText: trimmedCaptcha,
      });
      const data = res?.payload?.data;

      if (data?.user?.role && ["SUPER_ADMIN", "SUPERADMIN"].includes(String(data.user.role).toUpperCase())) {
        fail("Super Admin account cannot login from this page.");
        refreshCaptcha();
        return;
      }

      if (
        String(res?.payload?.code) === "409" ||
        res?.payload?.codeType === "ALREADY_LOGGED_IN"
      ) {
        const conflictPayload = {
          sessionInfo: res?.payload?.data || {},
          scope: "ADMIN",
          loginPath: "/login",
        };
        try {
          sessionStorage.setItem("active_session_conflict", JSON.stringify(conflictPayload));
        } catch (e) {}
        navigate("/active-session", { state: conflictPayload });
        return;
      }

      if (!data || !data.access_token) {
        fail(res?.payload?.message || "Wrong password");
        refreshCaptcha();
        return;
      }
      if (res.payload.code === "200") {
        // alert(JSON.stringify(data));
        
        const cookieOpts = {
          expires: 1,
          sameSite: "Lax",
          secure: typeof window !== "undefined" && window.location.protocol === "https:",
        };
        Cookies.set("tab", "dashboard", cookieOpts);
        Cookies.set("name", data.user.name, cookieOpts);
        Cookies.set("role", data.user.role, cookieOpts);
        Cookies.set("username", data.user.email_id, cookieOpts);
        Cookies.set("secretCode", data.user.ownerId, cookieOpts);
        Cookies.set("secret", JSON.stringify(data.secret), cookieOpts);
        Cookies.set("token", data.access_token, cookieOpts);
        Cookies.set(
          "multipleBranch",
          String(Boolean(data?.subscription_plan?.multipleBranch ?? data?.subscription_plan?.isMultipleBranch ?? false)),
          cookieOpts
        );
        Cookies.set(
          "allowLowStockAlert",
          String(Boolean(data?.subscription_plan?.allowLowStockAlert ?? data?.subscription_plan?.isAllowLowStockAlert ?? false)),
          cookieOpts
        );

        let userLang = (data.branch && data.branch.language) || "en";
        if (data.access_token) {
          try {
            const lRes = await axios.get(`${BASE_URL}/user/language/current`, {
              headers: { Authorization: `Bearer ${data.access_token}` },
            });
            const fetched = lRes?.data?.data?.defaultLanguage || lRes?.data?.data?.language;
            if (fetched) userLang = fetched;
          } catch (e) {}
        }
        Cookies.set("language", userLang, { expires: 30 });
        localStorage.setItem("app_language", userLang);
        syncLoginLanguage(userLang);
        
        success(res.payload.message);
        navigateTo("/dashboard");
      }else{
        fail(res.payload.message);
        refreshCaptcha();
      }
    } catch (err) {
      console.log(err);
      fail(err?.response?.data?.message || "Invalid credentials or server unreachable.");
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    loginAccount();
  };

  return (
    <>
      {/* NAVBAR */}
      <nav className="navbar navbar-dark bg-dark px-3 px-sm-4 shadow-sm flex-wrap gap-2">
        <Link to="/" className="navbar-brand fw-bold mb-0 d-inline-flex align-items-center gap-2 text-decoration-none">
          <QunicLogo size={32} />
          <span>QunicApp</span>
        </Link>

        <div className="d-flex gap-2">
          <Link to="/login" className="btn btn-outline-light btn-sm px-3">
            Login
          </Link>
          <Link to="/signup" className="btn btn-primary btn-sm px-3">
            Get Started
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section
        style={{
          backgroundImage: `url(${bg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          minHeight: "calc(100vh - 110px)",
          position: "relative",
          display: "flex",
          alignItems: "center",
          padding: "clamp(1.5rem, 4vw, 3.5rem) 0",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.65)" }} />

        <div className="container position-relative px-3 px-sm-4">
          <div className="row align-items-center g-4">

            {/* LEFT */}
            <div className="col-12 col-md-7 text-white text-center text-md-start">
              <h1 className="fw-bold" style={{ fontSize: "clamp(1.75rem, 3.5vw, 3rem)" }}>
                Smart Billing & Invoice System
              </h1>

              <p className="lead mt-3" style={{ fontSize: "clamp(0.95rem, 1.5vw, 1.25rem)" }}>
                Manage invoices, GST reports, payments and analytics in one dashboard.
              </p>

              <button className="btn btn-primary px-4 py-2 mt-2">
                Start Free Trial
              </button>
            </div>

            {/* RIGHT LOGIN */}
            <div className="col-12 col-md-5 d-flex justify-content-center">
              <form
                onSubmit={handleSubmit}
                style={{
                  width: "100%",
                  maxWidth: "380px",
                  backdropFilter: "blur(15px)",
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "12px",
                  padding: "clamp(20px, 4vw, 30px)",
                  color: "white",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                }}
              >
                <h4 className="text-center mb-4 fw-bold">Login</h4>

                <label className="form-label small fw-semibold text-white mb-1">
                  Email <span style={{ color: "#ff4d4f", fontWeight: "bold" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  className="form-control mb-3"
                  placeholder="Enter your email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{ minHeight: "42px" }}
                />

                <label className="form-label small fw-semibold text-white mb-1">
                  Password <span style={{ color: "#ff4d4f", fontWeight: "bold" }}>*</span>
                </label>
                <input
                  type="password"
                  required
                  className="form-control mb-3"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ minHeight: "42px" }}
                />

                <LoginCaptcha
                  captchaUrl={ENDPOINT.CAPTCHA_CHECKBOX}
                  mode="checkbox"
                  value={captchaText}
                  onChange={setCaptchaText}
                  onCaptchaIdChange={setCaptchaId}
                  refreshKey={captchaRefreshKey}
                  theme="dark"
                />

                <button
                  className="btn btn-primary w-100 py-2 fw-semibold"
                  disabled={loading}
                  style={{ minHeight: "42px" }}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 small">
                  <Link
                    to="/forgot-password"
                    state={{ scope: "ADMIN", loginPath: "/login" }}
                    style={{ color: "#93c5fd", textDecoration: "none" }}
                  >
                    Forgot Password?
                  </Link>
                  <Link to="/signup" style={{ color: "#fff", textDecoration: "underline" }}>
                    Create Account
                  </Link>
                </div>
              </form>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-dark text-white text-center py-3">
        <small>© 2026 QunicApp. All rights reserved.</small>
      </footer>
    </>
  );
};

export default HomePage;