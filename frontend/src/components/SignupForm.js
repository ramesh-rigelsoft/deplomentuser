import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import {
  FiUser,
  FiPhone,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiShield,
  FiLayers,
  FiBarChart2,
  FiSmartphone,
  FiArrowRight,
  FiHome,
} from "react-icons/fi";

const FEATURE_HIGHLIGHTS = [
  {
    icon: FiSmartphone,
    title: "IMEI, Serial & Barcode Inventory",
    desc: "Track mobile, laptop & appliance stock unit-by-unit.",
  },
  {
    icon: FiLayers,
    title: "Multi-Branch & Staff Control",
    desc: "Manage office locations, sub-users and role permissions.",
  },
  {
    icon: FiBarChart2,
    title: "GST Billing & Live Analytics",
    desc: "Create invoices and monitor daily sales, profit & expenses.",
  },
  {
    icon: FiShield,
    title: "Secure Cloud Workspace",
    desc: "Token-protected business data with instant reports.",
  },
];

export default function Signup() {
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    name: "",
    mobile_no: "",
    email_id: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isHuman, setIsHuman] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    } else if (formData.name.trim().length < 3) {
      newErrors.name = "Name must be at least 3 characters";
    }

    if (!formData.mobile_no.trim()) {
      newErrors.mobile_no = "Mobile number is required";
    } else if (!/^[6-9]\d{9}$/.test(formData.mobile_no)) {
      newErrors.mobile_no = "Enter a valid 10 digit mobile number";
    }

    if (!formData.email_id.trim()) {
      newErrors.email_id = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email_id)) {
      newErrors.email_id = "Enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(formData.password)) {
      newErrors.password =
        "Password must be 12+ characters with uppercase, lowercase and special character";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!isHuman) {
      newErrors.human = "Please confirm that you are human";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      data.append(key, formData[key]);
    });

    try {
      const res = await API.signupAccount(dispatch, data);
      if (String(res?.code || res?.payload?.code) === "200") {
        success(res?.message || res?.payload?.message || "Your account has been created successfully.");
      } else {
        fail(res?.message || res?.payload?.message || "Signup failed.");
      }
    } catch (err) {
      console.log("Signup Error:", err);
      const message =
        err?.message ||
        err?.response?.data?.message ||
        err?.data?.message ||
        "Server Down";
      fail(message);
    } finally {
      setLoading(false);
    }
  };

  const hasMinLen = formData.password.length >= 12;
  const hasCaseMix = /[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password);
  const hasSpecial = /[\W_]/.test(formData.password);
  const isStrongPassword = hasMinLen && hasCaseMix && hasSpecial;

  return (
    <div
      className="min-vh-100 d-flex flex-column page-scroll"
      style={{
        background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)",
      }}
    >
      {/* TOP BAR */}
      <nav className="navbar bg-white border-bottom shadow-sm sticky-top px-3 px-sm-4 py-2">
        <div className="container-fluid px-0 d-flex align-items-center justify-content-between gap-2">
          <Link to="/" className="text-decoration-none d-flex align-items-center gap-2">
            <span
              className="rounded-3 bg-primary text-white fw-bold d-inline-flex align-items-center justify-content-center shadow-sm"
              style={{ width: 36, height: 36, fontSize: "1.05rem" }}
            >
              Q
            </span>
            <div>
              <div className="fw-bold text-dark lh-sm" style={{ fontSize: "1rem" }}>
                Qunic App
              </div>
              <div className="text-muted d-none d-sm-block" style={{ fontSize: "11px" }}>
                Inventory &amp; Billing Platform
              </div>
            </div>
          </Link>

          <div className="d-flex align-items-center gap-2">
            <Link
              to="/"
              className="btn btn-light border btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1 fw-semibold text-secondary"
            >
              <FiHome size={14} />
              <span className="d-none d-sm-inline">Home</span>
            </Link>
            <Link
              to="/login"
              className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold"
            >
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="flex-grow-1 d-flex align-items-center py-3 py-md-4 py-lg-5">
        <div className="container px-2 px-sm-3 px-md-4">
          <div className="row g-3 g-lg-4 align-items-stretch justify-content-center">
            {/* LEFT BRAND SHOWCASE (on mobile stacks cleanly below form) */}
            <div className="col-12 col-lg-5 order-2 order-lg-1">
              <div
                className="h-100 rounded-4 p-4 p-md-5 text-white d-flex flex-column justify-content-between shadow-sm"
                style={{
                  background: "linear-gradient(145deg, #0f172a 0%, #1e3a8a 58%, #2563eb 100%)",
                }}
              >
                <div>
                  <span
                    className="badge rounded-pill px-3 py-2 mb-3 fw-semibold"
                    style={{
                      background: "rgba(255, 255, 255, 0.14)",
                      color: "#bfdbfe",
                      letterSpacing: "0.04em",
                      fontSize: "11px",
                    }}
                  >
                    QUNIC APP WORKSPACE
                  </span>

                  <h1 className="fw-bold mb-3" style={{ fontSize: "clamp(1.45rem, 2.5vw, 2.05rem)", lineHeight: 1.25 }}>
                    Start Managing Your Shop Without Registers
                  </h1>

                  <p className="mb-4" style={{ color: "#cbd5e1", fontSize: "0.95rem", lineHeight: 1.6 }}>
                    One secure SaaS platform for mobile, laptop, and home appliance stores to control stock, GST billing, branches, and staff.
                  </p>

                  <div className="d-flex flex-column gap-3">
                    {FEATURE_HIGHLIGHTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          className="d-flex align-items-start gap-3 p-2 rounded-3"
                          style={{ background: "rgba(255, 255, 255, 0.07)" }}
                        >
                          <span
                            className="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: 36,
                              height: 36,
                              background: "rgba(96, 165, 250, 0.22)",
                              color: "#93c5fd",
                            }}
                          >
                            <Icon size={17} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-white small">{item.title}</div>
                            <div style={{ color: "#cbd5e1", fontSize: "12px" }}>{item.desc}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-top border-white border-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span className="small" style={{ color: "#cbd5e1" }}>
                    Already registered?
                  </span>
                  <Link
                    to="/login"
                    className="btn btn-sm btn-light rounded-pill px-3 fw-semibold text-primary d-inline-flex align-items-center gap-1"
                  >
                    <span>Login to Dashboard</span>
                    <FiArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            {/* RIGHT SIGNUP FORM CARD */}
            <div className="col-12 col-lg-7 col-xl-6 order-1 order-lg-2">
              <form
                className="card border-0 shadow rounded-4 p-3 p-sm-4 p-md-5 h-100 justify-content-center bg-white"
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="mb-4">
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 mb-2 fw-semibold">
                    Free Account Setup
                  </span>
                  <h2 className="fw-bold text-dark mb-1" style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)" }}>
                    Create Account
                  </h2>
                  <p className="text-muted small mb-0">
                    Enter your owner details to set up your Qunic App workspace.
                  </p>
                </div>

                <div className="row g-3">
                  {/* Name */}
                  <div className="col-12 col-sm-6">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      Name <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted border-end-0 rounded-start-3">
                        <FiUser size={15} />
                      </span>
                      <input
                        type="text"
                        className={`form-control border-start-0 rounded-end-3 ${errors.name ? "is-invalid" : ""}`}
                        name="name"
                        placeholder="Enter your name"
                        value={formData.name}
                        onChange={handleChange}
                        style={{ minHeight: 42 }}
                      />
                    </div>
                    {errors.name && <div className="text-danger small mt-1">{errors.name}</div>}
                  </div>

                  {/* Mobile */}
                  <div className="col-12 col-sm-6">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      Mobile Number <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted border-end-0 rounded-start-3">
                        <FiPhone size={15} />
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        className={`form-control border-start-0 rounded-end-3 ${errors.mobile_no ? "is-invalid" : ""}`}
                        name="mobile_no"
                        placeholder="10 digit mobile number"
                        value={formData.mobile_no}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (/^\d*$/.test(value) && value.length <= 10) {
                            handleChange(e);
                          }
                        }}
                        style={{ minHeight: 42 }}
                      />
                    </div>
                    {errors.mobile_no && <div className="text-danger small mt-1">{errors.mobile_no}</div>}
                  </div>

                  {/* Email */}
                  <div className="col-12">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      Email <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted border-end-0 rounded-start-3">
                        <FiMail size={15} />
                      </span>
                      <input
                        type="email"
                        className={`form-control border-start-0 rounded-end-3 ${errors.email_id ? "is-invalid" : ""}`}
                        name="email_id"
                        placeholder="owner@business.com"
                        value={formData.email_id}
                        onChange={handleChange}
                        style={{ minHeight: 42 }}
                      />
                    </div>
                    {errors.email_id && <div className="text-danger small mt-1">{errors.email_id}</div>}
                  </div>

                  {/* Password */}
                  <div className="col-12 col-sm-6">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      Password <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted border-end-0 rounded-start-3">
                        <FiLock size={15} />
                      </span>
                      <input
                        type={showPassword ? "text" : "password"}
                        className={`form-control border-start-0 border-end-0 ${errors.password ? "is-invalid" : ""}`}
                        name="password"
                        placeholder="Enter password"
                        value={formData.password}
                        onChange={handleChange}
                        style={{ minHeight: 42 }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary border-start-0 bg-light text-muted rounded-end-3 d-inline-flex align-items-center"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                      </button>
                    </div>
                    {errors.password ? (
                      <div className="text-danger small mt-1">{errors.password}</div>
                    ) : isStrongPassword ? (
                      <div className="text-success small mt-1 fw-medium">Strong password ✓</div>
                    ) : null}
                  </div>

                  {/* Confirm Password */}
                  <div className="col-12 col-sm-6">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      Confirm Password <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted border-end-0 rounded-start-3">
                        <FiLock size={15} />
                      </span>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        className={`form-control border-start-0 border-end-0 ${errors.confirmPassword ? "is-invalid" : ""}`}
                        name="confirmPassword"
                        placeholder="Confirm your password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        style={{ minHeight: 42 }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary border-start-0 bg-light text-muted rounded-end-3 d-inline-flex align-items-center"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      >
                        {showConfirmPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <div className="text-danger small mt-1">{errors.confirmPassword}</div>
                    )}
                    {!errors.confirmPassword &&
                      formData.confirmPassword &&
                      formData.password === formData.confirmPassword && (
                        <div className="text-success small mt-1 fw-medium">Passwords match ✓</div>
                      )}
                  </div>
                </div>

                {/* Password Criteria Pills */}
                <div className="d-flex flex-wrap gap-2 mt-2 mb-3">
                  {[
                    { ok: hasMinLen, text: "12+ chars" },
                    { ok: hasCaseMix, text: "Upper & lowercase" },
                    { ok: hasSpecial, text: "Special symbol" },
                  ].map((rule) => (
                    <span
                      key={rule.text}
                      className={`badge rounded-pill fw-normal d-inline-flex align-items-center gap-1 ${
                        rule.ok
                          ? "bg-success-subtle text-success border border-success-subtle"
                          : "bg-light text-muted border"
                      }`}
                      style={{ fontSize: "11px" }}
                    >
                      <FiCheckCircle size={11} />
                      <span>{rule.text}</span>
                    </span>
                  ))}
                </div>

                {/* Human Verification */}
                <div className="mb-3">
                  <label
                    htmlFor="humanCheck"
                    className={`border rounded-3 p-3 d-flex align-items-center justify-content-between gap-2 w-100 mb-0 ${
                      errors.human ? "border-danger bg-danger bg-opacity-10" : "bg-light"
                    }`}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <input
                        type="checkbox"
                        className="form-check-input mt-0 flex-shrink-0"
                        id="humanCheck"
                        checked={isHuman}
                        onChange={(e) => {
                          setIsHuman(e.target.checked);
                          setErrors((prev) => ({
                            ...prev,
                            human: "",
                          }));
                        }}
                        style={{ width: 20, height: 20, cursor: "pointer" }}
                      />
                      <span className="fw-medium text-dark small">I'm not a robot</span>
                    </div>

                    <span className="badge bg-white text-secondary border rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1 flex-shrink-0">
                      <FiShield size={12} className="text-primary" />
                      <span style={{ fontSize: "11px" }}>Human Check</span>
                    </span>
                  </label>
                  {errors.human && <div className="text-danger small mt-1">{errors.human}</div>}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  className="btn btn-primary w-100 rounded-3 py-2 fw-semibold shadow-sm d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={loading}
                  style={{ minHeight: 44 }}
                >
                  <span>{loading ? "Creating Account..." : "Create Account"}</span>
                  {!loading && <FiArrowRight size={16} />}
                </button>

                <p className="text-center text-muted small mt-3 mb-0">
                  Already have an account?{" "}
                  <Link to="/login" className="fw-semibold text-primary text-decoration-none">
                    Login
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
