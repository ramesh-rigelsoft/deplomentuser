import React, { useEffect, useState } from "react";
import Header from "./Header";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import { useDispatch } from "react-redux";
import { useTranslation } from "../i18n";
import {
  FiUser,
  FiPhone,
  FiMail,
  FiLock,
  FiGlobe,
  FiEdit2,
  FiCheck,
  FiRotateCcw,
  FiEye,
  FiEyeOff,
  FiX,
  FiInfo,
  FiShield,
} from "react-icons/fi";

export default function ViewProfile() {
  const ownerId = parseInt(Cookies.get("secretCode"), 10);
  const dispatch = useDispatch();

  const {
    currentLanguage,
    currentMeta,
    updatePersonalLanguage,
    resetPersonalLanguage,
    availableLanguages,
    t,
  } = useTranslation();

  const [selectedLang, setSelectedLang] = useState(currentLanguage);
  const [langLoading, setLangLoading] = useState(false);
  const userRole = (Cookies.get("role") || "").toLowerCase();
  const isOwner = userRole === "admin";

  useEffect(() => {
    setSelectedLang(currentLanguage);
  }, [currentLanguage]);

  const handleSaveLanguage = async () => {
    setLangLoading(true);
    const res = await updatePersonalLanguage(selectedLang);
    setLangLoading(false);
    if (res.success) {
      success(t("language_updated_success", "Language updated successfully"));
    } else {
      fail(res.message || "Failed to update language");
    }
  };

  const handleResetLanguage = async () => {
    setLangLoading(true);
    const res = await resetPersonalLanguage();
    setLangLoading(false);
    if (res.success) {
      success(t("language_reset_success", "Language reset to account default"));
    } else {
      fail(res.message || "Failed to reset language");
    }
  };

  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    id: 0,
    name: "",
    mobile_no: "",
    email_id: "",
    password: "",
    confirmPassword: "",
    ownerId: ownerId,
  });

  const getProfile = () => {
    if (!ownerId) return;

    API.viewAccount(dispatch, { userId: ownerId })
      .then((res) => {
        const data = res?.payload?.data?.user;
        if (!data) return;

        setFormData({
          id: data.id,
          name: data.name || "",
          mobile_no: data.mobile_no || "",
          email_id: data.email_id || "",
          password: "",
          confirmPassword: "",
          ownerId: ownerId,
        });
      })
      .catch((err) => {
        console.error(err);
        fail("Unable to load profile");
      });
  };

  useEffect(() => {
    getProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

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

    if (formData.password) {
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(formData.password)) {
        newErrors.password =
          "Password must be 12+ characters with uppercase, lowercase and special character";
      }
    }

    if (formData.password || formData.confirmPassword) {
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEdit = () => {
    setErrors({});
    setEditMode(true);
  };

  const handleCancel = () => {
    setErrors({});
    setEditMode(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    getProfile();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const updateData = {
        id: formData.id,
        name: formData.name,
        mobile_no: formData.mobile_no,
        email_id: formData.email_id,
        password: formData.password,
        ownerId: formData.ownerId,
      };

      const res = await API.signupAccount(dispatch, updateData);
      if (String(res?.code || res?.payload?.code) === "200") {
        success(res?.payload?.message || res?.message || "Account updated successfully");
        setEditMode(false);
        setShowPassword(false);
        setShowConfirmPassword(false);
        setFormData((prev) => ({
          ...prev,
          password: "",
          confirmPassword: "",
        }));
        getProfile();
      } else {
        fail(res?.payload?.message || res?.message || "Failed to update account");
      }
    } catch (error) {
      console.error(error);
      fail("Server Down");
    } finally {
      setLoading(false);
    }
  };

  const avatarInitial = formData.name ? formData.name.trim().charAt(0).toUpperCase() : "U";
  const displayRole = userRole ? userRole.charAt(0).toUpperCase() + userRole.slice(1) : "User";

  return (
    <div className="bg-light min-vh-100 page-scroll">
      <div className="container-fluid px-2 px-sm-3 px-md-4 py-3">
        <Header
          title="User Management"
          subTitle="Manage everything in one place"
          dashboard="1"
        />

        <div className="row g-3 g-lg-4 align-items-start">
          {/* LEFT PROFILE SUMMARY CARD */}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div
                style={{
                  height: 92,
                  background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 60%, #0f172a 100%)",
                }}
              />
              <div className="card-body px-3 px-md-4 pb-4 pt-0 text-center">
                <div
                  className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center mx-auto fw-bold shadow border border-4 border-white"
                  style={{
                    width: 84,
                    height: 84,
                    fontSize: "2rem",
                    marginTop: -42,
                  }}
                >
                  {avatarInitial}
                </div>

                <h5 className="fw-bold text-dark mt-3 mb-1 text-break">
                  {formData.name || "NA"}
                </h5>
                <div className="text-muted small text-break mb-3">
                  {formData.email_id || "NA"}
                </div>

                <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1">
                    <FiShield size={12} />
                    <span>{displayRole}</span>
                  </span>
                  <span className="badge bg-light text-dark border rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1">
                    <FiGlobe size={12} />
                    <span>{currentMeta.name}</span>
                  </span>
                </div>

                <div className="border-top pt-3 text-start small">
                  <div className="d-flex align-items-center justify-content-between py-2 border-bottom gap-2">
                    <span className="text-muted d-inline-flex align-items-center gap-2">
                      <FiPhone size={14} />
                      <span>{t("mobile", "Mobile")}</span>
                    </span>
                    <span className="fw-semibold text-dark text-nowrap">
                      {formData.mobile_no || "NA"}
                    </span>
                  </div>
                  <div className="d-flex align-items-center justify-content-between py-2 gap-2">
                    <span className="text-muted d-inline-flex align-items-center gap-2">
                      <FiMail size={14} />
                      <span>{t("email_id", "Email")}</span>
                    </span>
                    <span className="fw-semibold text-dark text-truncate" style={{ maxWidth: "60%" }}>
                      {formData.email_id || "NA"}
                    </span>
                  </div>
                </div>

                {!editMode && (
                  <button
                    type="button"
                    className="btn btn-primary w-100 rounded-3 py-2 mt-3 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                    onClick={handleEdit}
                  >
                    <FiEdit2 size={15} />
                    <span>{t("Edit Profile", "Edit Profile")}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SETTINGS COLUMN */}
          <div className="col-12 col-lg-8">
            {/* ACCOUNT PROFILE CARD */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-3 mb-md-4">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="rounded-3 bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <FiUser size={18} />
                  </span>
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">My Profile</h6>
                    <small className="text-muted">
                      {editMode ? "Update your personal details & password" : "Account identity and contact information"}
                    </small>
                  </div>
                </div>

                {editMode ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    <FiX size={14} />
                    <span>Cancel</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                    onClick={handleEdit}
                  >
                    <FiEdit2 size={13} />
                    <span>{t("Edit Profile", "Edit Profile")}</span>
                  </button>
                )}
              </div>

              <div className="card-body p-3 p-md-4">
                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    {/* NAME */}
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        Name {editMode && <span className="text-danger">*</span>}
                      </label>
                      {editMode ? (
                        <>
                          <input
                            type="text"
                            name="name"
                            className={`form-control rounded-3 ${errors.name ? "is-invalid" : ""}`}
                            placeholder="Enter your name"
                            value={formData.name}
                            onChange={handleChange}
                          />
                          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                        </>
                      ) : (
                        <div className="p-2 px-3 rounded-3 bg-light border d-flex align-items-center gap-2 text-dark fw-medium text-break">
                          <FiUser size={15} className="text-muted flex-shrink-0" />
                          <span>{formData.name || "NA"}</span>
                        </div>
                      )}
                    </div>

                    {/* MOBILE */}
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        Mobile Number {editMode && <span className="text-danger">*</span>}
                      </label>
                      {editMode ? (
                        <>
                          <input
                            type="text"
                            name="mobile_no"
                            inputMode="numeric"
                            className={`form-control rounded-3 ${errors.mobile_no ? "is-invalid" : ""}`}
                            placeholder="Enter 10 digit mobile number"
                            value={formData.mobile_no}
                            maxLength={10}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^\d*$/.test(value)) {
                                handleChange(e);
                              }
                            }}
                          />
                          {errors.mobile_no && <div className="invalid-feedback">{errors.mobile_no}</div>}
                        </>
                      ) : (
                        <div className="p-2 px-3 rounded-3 bg-light border d-flex align-items-center gap-2 text-dark fw-medium">
                          <FiPhone size={15} className="text-muted flex-shrink-0" />
                          <span>{formData.mobile_no || "NA"}</span>
                        </div>
                      )}
                    </div>

                    {/* EMAIL */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        Email {editMode && <span className="text-danger">*</span>}
                      </label>
                      {editMode ? (
                        <>
                          <input
                            type="email"
                            name="email_id"
                            className={`form-control rounded-3 ${errors.email_id ? "is-invalid" : ""}`}
                            placeholder="Enter email"
                            value={formData.email_id}
                            onChange={handleChange}
                          />
                          {errors.email_id && <div className="invalid-feedback">{errors.email_id}</div>}
                        </>
                      ) : (
                        <div className="p-2 px-3 rounded-3 bg-light border d-flex align-items-center gap-2 text-dark fw-medium text-break">
                          <FiMail size={15} className="text-muted flex-shrink-0" />
                          <span>{formData.email_id || "NA"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* PASSWORD SECTION IN EDIT MODE */}
                  {editMode && (
                    <div className="mt-4 pt-3 border-top">
                      <div className="bg-light border rounded-4 p-3">
                        <div className="d-flex align-items-center gap-2 mb-3">
                          <FiLock size={16} className="text-primary" />
                          <h6 className="mb-0 fw-bold text-dark">
                            Change Password{" "}
                            <span className="text-muted fw-normal small">(Optional)</span>
                          </h6>
                        </div>

                        <div className="row g-3">
                          <div className="col-12 col-md-6">
                            <label className="form-label small fw-semibold text-dark mb-1">
                              New Password
                            </label>
                            <div className="input-group">
                              <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                className={`form-control rounded-start-3 ${errors.password ? "is-invalid" : ""}`}
                                placeholder="Enter new password"
                                value={formData.password}
                                onChange={handleChange}
                              />
                              <button
                                type="button"
                                className="btn btn-outline-secondary rounded-end-3 d-inline-flex align-items-center"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                              >
                                {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                              </button>
                            </div>
                            {errors.password ? (
                              <div className="text-danger small mt-1">{errors.password}</div>
                            ) : (
                              <small className="text-muted d-block mt-1" style={{ fontSize: "11.5px" }}>
                                Leave blank if you don't want to change password (12+ chars, uppercase, lowercase & symbol).
                              </small>
                            )}
                          </div>

                          <div className="col-12 col-md-6">
                            <label className="form-label small fw-semibold text-dark mb-1">
                              Confirm New Password
                            </label>
                            <div className="input-group">
                              <input
                                type={showConfirmPassword ? "text" : "password"}
                                name="confirmPassword"
                                className={`form-control rounded-start-3 ${errors.confirmPassword ? "is-invalid" : ""}`}
                                placeholder="Confirm new password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                              />
                              <button
                                type="button"
                                className="btn btn-outline-secondary rounded-end-3 d-inline-flex align-items-center"
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                              >
                                {showConfirmPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                              </button>
                            </div>
                            {errors.confirmPassword && (
                              <div className="text-danger small mt-1">{errors.confirmPassword}</div>
                            )}
                            {!errors.confirmPassword &&
                              formData.confirmPassword &&
                              formData.password === formData.confirmPassword && (
                                <div className="text-success small mt-1 fw-medium">
                                  Passwords match ✓
                                </div>
                              )}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex flex-column flex-sm-row gap-2 mt-4">
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-3 py-2 flex-fill fw-semibold"
                          onClick={handleCancel}
                          disabled={loading}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary rounded-3 py-2 flex-fill fw-semibold"
                          disabled={loading}
                        >
                          {loading ? "Updating..." : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </div>

            {/* LANGUAGE SETTINGS CARD */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="rounded-3 bg-info bg-opacity-10 text-info d-inline-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <FiGlobe size={18} />
                  </span>
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("language_settings", "Language Settings")}
                    </h6>
                    <small className="text-muted">Choose your preferred dashboard language</small>
                  </div>
                </div>
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2">
                  {currentMeta.name} ({currentMeta.nativeName})
                </span>
              </div>

              <div className="card-body p-3 p-md-4">
                {isOwner ? (
                  <>
                    <div className="row g-3 align-items-end">
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                          {t("current_language", "Current Language")}
                        </label>
                        <div className="p-2 px-3 bg-light rounded-3 border fw-semibold text-dark text-truncate">
                          {currentMeta.name} — {currentMeta.nativeName}
                        </div>
                      </div>

                      <div className="col-12 col-md-5">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                          {t("select_language", "Select Language")}
                        </label>
                        <select
                          className="form-select rounded-3"
                          value={selectedLang}
                          onChange={(e) => setSelectedLang(e.target.value)}
                          disabled={langLoading}
                        >
                          {availableLanguages.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.name} ({lang.nativeName}){lang.isRtl ? " — RTL" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-3">
                        <button
                          type="button"
                          className="btn btn-primary w-100 rounded-3 py-2 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                          onClick={handleSaveLanguage}
                          disabled={langLoading || selectedLang === currentLanguage}
                        >
                          <FiCheck size={15} />
                          <span>{langLoading ? "Saving..." : t("save", "Save")}</span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-top d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
                      <small className="text-muted">
                        <strong>{t("account_default", "Account Default")}:</strong> Change your personal display language without affecting your branches or child accounts.
                      </small>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1 flex-shrink-0"
                        onClick={handleResetLanguage}
                        disabled={langLoading}
                      >
                        <FiRotateCcw size={13} />
                        <span>{t("reset_to_default", "Reset to Account Default")}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-3 bg-light border rounded-3 text-muted d-flex align-items-center gap-2">
                    <FiInfo size={16} className="text-primary flex-shrink-0" />
                    <div className="small">
                      {t("child_user_lang_info", "Your language is automatically managed by your assigned branch.")}{" "}
                      <span className="fw-bold text-dark">({currentMeta.name})</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
