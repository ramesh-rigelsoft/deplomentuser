import React, { useEffect, useState } from "react";
import axios from "axios";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";

const generateUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "demo_" + Date.now() + "_" + Math.random().toString(36).substring(2, 10);
};

const TIME_SLOTS = [
  "10:00 AM - 11:00 AM",
  "11:00 AM - 12:00 PM",
  "12:00 PM - 01:00 PM",
  "02:00 PM - 03:00 PM",
  "03:00 PM - 04:00 PM",
  "04:00 PM - 05:00 PM",
  "05:00 PM - 06:00 PM",
  "06:00 PM - 07:00 PM",
];

const INITIAL_FORM = {
  name: "",
  companyName: "",
  mobile: "",
  whatsapp: "",
  email: "",
  address: "",
  city: "",
  state: "",
  preferredDate: "",
  preferredTime: "",
  demoMode: "Online",
  message: "",
};

const DemoBookingModal = ({ open, onClose, asPage = false }) => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(generateUuid);
  const [submittedResult, setSubmittedResult] = useState(null);

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (open) {
      setSubmittedResult(null);
      setErrors({});
      setIdempotencyKey(generateUuid());
    }
  }, [open]);

  if (!open && !asPage) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    let nextVal = value;
    if (name === "mobile" || name === "whatsapp") {
      nextVal = value.replace(/\D/g, "").slice(0, 10);
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: nextVal };
      if (name === "mobile" && sameAsMobile) {
        updated.whatsapp = nextVal;
      }
      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSameToggle = (checked) => {
    setSameAsMobile(checked);
    if (checked) {
      setFormData((prev) => ({ ...prev, whatsapp: prev.mobile }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Full Name is required";
    }
    if (!formData.mobile.trim()) {
      nextErrors.mobile = "Mobile Number is required";
    } else if (!/^[6-9]\d{9}$/.test(formData.mobile.trim())) {
      nextErrors.mobile = "Enter a valid 10-digit mobile number";
    }
    if (formData.whatsapp && !/^[6-9]\d{9}$/.test(formData.whatsapp.trim())) {
      nextErrors.whatsapp = "Enter a valid 10-digit WhatsApp number";
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }
    if (formData.demoMode === "Offline") {
      if (!formData.address.trim()) {
        nextErrors.address = "Address is required for offline demo";
      }
      if (!formData.city.trim()) {
        nextErrors.city = "City is required for offline demo";
      }
      if (!formData.state.trim()) {
        nextErrors.state = "State is required for offline demo";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        whatsapp: sameAsMobile ? formData.mobile : formData.whatsapp,
        idempotencyKey,
      };
      const res = await axios.post(ENDPOINT.DEMO_REQUESTS, payload);
      const data = res?.data?.data;
      setSubmittedResult(data);
      success(res?.data?.message || "Your free demo request has been submitted successfully.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Unable to submit demo request. Please try again.";
      fail(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetNew = () => {
    setFormData(INITIAL_FORM);
    setSameAsMobile(true);
    setSubmittedResult(null);
    setErrors({});
    setIdempotencyKey(generateUuid());
  };

  const formContent = (
    <div
      style={{
        backgroundColor: "#ffffff",
        borderRadius: "18px",
        overflow: "hidden",
        boxShadow: asPage ? "0 10px 35px rgba(15,23,42,0.08)" : "0 25px 60px rgba(15,23,42,0.35)",
        width: "100%",
        maxWidth: "740px",
        margin: asPage ? "2rem auto" : "0",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 55%, #0b2545 100%)",
          padding: "20px 24px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1.4px",
              textTransform: "uppercase",
              color: "#93c5fd",
              display: "block",
            }}
          >
            QunicApp Live Walkthrough
          </span>
          <h4 className="mb-0 fw-bold mt-1" style={{ fontSize: "clamp(1.1rem, 2.5vw, 1.35rem)" }}>
            Book Online Free Demo
          </h4>
        </div>
        {!asPage && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "rgba(255,255,255,0.16)",
              border: "none",
              color: "#ffffff",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              fontSize: "20px",
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            &times;
          </button>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "clamp(16px, 3vw, 28px)", maxHeight: asPage ? "none" : "78vh", overflowY: "auto" }}>
        {submittedResult ? (
          <div className="text-center py-3">
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "50%",
                backgroundColor: "#dcfce7",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                fontSize: "30px",
              }}
            >
              ✓
            </div>
            <h5 className="fw-bold text-dark mb-2">
              Your free demo request has been submitted successfully.
            </h5>
            <div
              className="d-inline-block px-4 py-2 rounded-3 my-2"
              style={{ backgroundColor: "#eff6ff", border: "1px solid #bfdbfe" }}
            >
              <span className="text-muted small d-block">Demo Request ID</span>
              <strong className="text-primary fs-5" style={{ letterSpacing: "0.8px" }}>
                {submittedResult.requestNumber}
              </strong>
            </div>
            <p className="text-muted small mt-2 mb-3">
              Demo Mode: <strong>{submittedResult.demoMode || "Online"}</strong>. Our team will contact you on{" "}
              <strong>{submittedResult.mobile}</strong>
              {submittedResult.preferredDate ? ` for your demo on ${submittedResult.preferredDate}` : ""}.
            </p>
            {submittedResult.email && (
              <p className="small text-success mb-4">
                <i className="fa fa-envelope me-1" />
                Confirmation email sent to <strong>{submittedResult.email}</strong> (please also check Spam/Promotions if not in Inbox).
              </p>
            )}
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="btn btn-outline-primary btn-sm px-3" onClick={handleResetNew}>
                Book Another Demo
              </button>
              {!asPage && (
                <button type="button" className="btn btn-primary btn-sm px-4" onClick={onClose}>
                  Done
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-3">
              {/* Full Name */}
              <div className="col-12 col-md-6">
                <label className="form-label small fw-bold mb-1">
                  Full Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  maxLength={120}
                  className={`form-control form-control-sm ${errors.name ? "is-invalid" : ""}`}
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>

              {/* Company / Shop Name */}
              <div className="col-12 col-md-6">
                <label className="form-label small fw-bold mb-1">Company / Shop Name</label>
                <input
                  type="text"
                  name="companyName"
                  maxLength={160}
                  className="form-control form-control-sm"
                  placeholder="Enter shop or business name"
                  value={formData.companyName}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
              </div>

              {/* Mobile Number */}
              <div className="col-12 col-md-6">
                <label className="form-label small fw-bold mb-1">
                  Mobile Number <span className="text-danger">*</span>
                </label>
                <input
                  type="tel"
                  name="mobile"
                  inputMode="numeric"
                  maxLength={10}
                  className={`form-control form-control-sm ${errors.mobile ? "is-invalid" : ""}`}
                  placeholder="10-digit mobile number"
                  value={formData.mobile}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
              </div>

              {/* WhatsApp Number */}
              <div className="col-12 col-md-6">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-bold mb-0">WhatsApp Number</label>
                  <label className="small text-muted d-flex align-items-center gap-1" style={{ cursor: "pointer", fontSize: "11px" }}>
                    <input
                      type="checkbox"
                      checked={sameAsMobile}
                      onChange={(e) => handleSameToggle(e.target.checked)}
                    />
                    Same as Mobile
                  </label>
                </div>
                <input
                  type="tel"
                  name="whatsapp"
                  inputMode="numeric"
                  maxLength={10}
                  disabled={sameAsMobile}
                  className={`form-control form-control-sm ${errors.whatsapp ? "is-invalid" : ""}`}
                  placeholder="10-digit WhatsApp number"
                  value={formData.whatsapp}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.whatsapp && <div className="invalid-feedback">{errors.whatsapp}</div>}
              </div>

              {/* Email */}
              <div className="col-12 col-md-6">
                <label className="form-label small fw-bold mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  maxLength={140}
                  className={`form-control form-control-sm ${errors.email ? "is-invalid" : ""}`}
                  placeholder="you@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.email && <div className="invalid-feedback">{errors.email}</div>}
              </div>

              {/* Demo Mode (Online / Offline) */}
              <div className="col-12 col-md-6">
                <label className="form-label small fw-bold mb-1">
                  Demo Mode <span className="text-danger">*</span>
                </label>
                <div className="d-flex gap-2">
                  {[
                    { value: "Online", label: "Online", hint: "Video Call" },
                    { value: "Offline", label: "Offline", hint: "In-Person Visit" },
                  ].map((opt) => {
                    const selected = formData.demoMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, demoMode: opt.value }));
                          if (opt.value === "Online") {
                            setErrors((prev) => ({ ...prev, address: "", city: "", state: "" }));
                          }
                        }}
                        className={`btn btn-sm flex-fill d-flex flex-column align-items-center justify-content-center py-1 ${
                          selected ? "btn-primary" : "btn-outline-secondary"
                        }`}
                        style={{ minHeight: "38px", lineHeight: 1.15 }}
                      >
                        <span className="fw-bold" style={{ fontSize: "13px" }}>{opt.label}</span>
                        <span style={{ fontSize: "10px", opacity: selected ? 0.9 : 0.75 }}>{opt.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Address */}
              <div className="col-12">
                <label className="form-label small fw-bold mb-1">
                  Address {formData.demoMode === "Offline" && <span className="text-danger">*</span>}
                </label>
                <input
                  type="text"
                  name="address"
                  maxLength={500}
                  className={`form-control form-control-sm ${errors.address ? "is-invalid" : ""}`}
                  placeholder="Shop / Office address, landmark"
                  value={formData.address}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.address && <div className="invalid-feedback">{errors.address}</div>}
              </div>

              {/* City */}
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small fw-bold mb-1">
                  City {formData.demoMode === "Offline" && <span className="text-danger">*</span>}
                </label>
                <input
                  type="text"
                  name="city"
                  maxLength={80}
                  className={`form-control form-control-sm ${errors.city ? "is-invalid" : ""}`}
                  placeholder="City"
                  value={formData.city}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.city && <div className="invalid-feedback">{errors.city}</div>}
              </div>

              {/* State */}
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small fw-bold mb-1">
                  State {formData.demoMode === "Offline" && <span className="text-danger">*</span>}
                </label>
                <input
                  type="text"
                  name="state"
                  maxLength={80}
                  className={`form-control form-control-sm ${errors.state ? "is-invalid" : ""}`}
                  placeholder="State"
                  value={formData.state}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
                {errors.state && <div className="invalid-feedback">{errors.state}</div>}
              </div>

              {/* Preferred Demo Date */}
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Preferred Demo Date</label>
                <input
                  type="date"
                  name="preferredDate"
                  min={todayStr}
                  className="form-control form-control-sm"
                  value={formData.preferredDate}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                />
              </div>

              {/* Preferred Demo Time */}
              <div className="col-12 col-sm-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Preferred Demo Time</label>
                <select
                  name="preferredTime"
                  className="form-select form-select-sm"
                  value={formData.preferredTime}
                  onChange={handleChange}
                  style={{ minHeight: "38px" }}
                >
                  <option value="">Select Slot</option>
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message / Requirement */}
              <div className="col-12">
                <label className="form-label small fw-bold mb-1">Message / Requirement</label>
                <textarea
                  name="message"
                  rows={3}
                  maxLength={1000}
                  className="form-control form-control-sm"
                  placeholder="Tell us about your shop, branches, or billing/hardware requirements..."
                  value={formData.message}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4 flex-wrap">
              {!asPage && (
                <button
                  type="button"
                  className="btn btn-light border px-4"
                  onClick={onClose}
                  disabled={submitting}
                  style={{ minHeight: "42px" }}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary px-4 fw-semibold"
                disabled={submitting}
                style={{ minHeight: "42px", minWidth: "200px" }}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Submitting...
                  </>
                ) : (
                  "Submit Demo Request"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (asPage) {
    return (
      <div className="container py-4 px-3" style={{ minHeight: "100vh", background: "#f5f9ff" }}>
        {formContent}
      </div>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1050,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "12px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      {formContent}
    </div>
  );
};

export default DemoBookingModal;
