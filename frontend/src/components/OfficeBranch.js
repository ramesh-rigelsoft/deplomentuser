import React, { useEffect, useMemo, useRef, useState } from "react";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import { useDispatch } from "react-redux";
import Header from "./Header";
import GoogleMapLocationSelector from "./MapLocationSelector";
import ConfirmModal from "./ConfirmModal";
import { useTranslation } from "../i18n";
import { AdminWorkspaceBar, SubscriptionQuotaBanner } from "./AdminWorkspaceBar";
import {
  FiMapPin,
  FiCheckCircle,
  FiSlash,
  FiBriefcase,
  FiEdit2,
  FiSearch,
  FiUploadCloud,
  FiX,
  FiNavigation,
} from "react-icons/fi";

const SHOP_TYPE_LABELS = {
  "1": "Mobile Shop",
  "2": "Laptop Shop",
  "3": "Electronics & Home Appliances",
};

const OfficeBranch = () => {
  const { t } = useTranslation();
  const ownerId = parseInt(Cookies.get("secretCode"), 10);
  const dispatch = useDispatch();
  const [logoPreview, setLogoPreview] = useState(null);
  const logoBlobUrlRef = useRef(null);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const revokeLogoBlobUrl = () => {
    if (logoBlobUrlRef.current) {
      URL.revokeObjectURL(logoBlobUrlRef.current);
      logoBlobUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeLogoBlobUrl();
    };
  }, []);

  const [formData, setFormData] = useState({
    id: "",
    branchName: "",
    ownerId: ownerId,
    status: true,
    shopType: "",
    gstNumber: "",
    panNumber: "",
    state: "",
    city: "",
    pincode: "",
    address: "",
    logo: null,
  });

  const [branchs, setBranchs] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [editBranchId, setEditBranchId] = useState(null);
  const [errors, setErrors] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    officeList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

  const officeList = () => {
    if (ownerId) {
      API.fetchOfficeBranch(dispatch, { ownerId })
        .then((res) => {
          setBranchs(res?.payload?.data?.branchList || res?.data?.branchList || []);
          setSubscription(res?.payload?.data?.subscription || res?.data?.subscription || null);
        })
        .catch((err) => {
          console.error("fetchOfficeBranch error:", err);
        });
    }
  };

  const handleGeoLocation = () => {
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    if (name === "pincode") {
      newValue = value.replace(/\D/g, "").slice(0, 6);
    }

    if (name === "address") {
      newValue = value.slice(0, 300);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));

    if (name === "pincode") {
      if (!newValue) {
        setErrors((prev) => ({ ...prev, pincode: "Pincode is required" }));
      } else if (!/^[1-9][0-9]{5}$/.test(newValue)) {
        setErrors((prev) => ({ ...prev, pincode: "Please enter a valid 6-digit pincode" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.pincode;
          return next;
        });
      }
      return;
    }

    if (name === "address") {
      if (!newValue.trim()) {
        setErrors((prev) => ({ ...prev, address: "Address is required" }));
      } else if (newValue.length > 300) {
        setErrors((prev) => ({ ...prev, address: "Address cannot exceed 300 characters" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.address;
          return next;
        });
      }
      return;
    }

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.branchName) newErrors.branchName = "Branch name is required";
    if (!formData.shopType) newErrors.shopType = "Select Shop Type";
    if (!formData.state) newErrors.state = "State is required";
    if (!formData.city) newErrors.city = "City is required";
    if (!formData.pincode) newErrors.pincode = "Pincode is required";
    if (!formData.address) newErrors.address = "Address is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const hasActiveSub = Boolean(subscription?.hasActiveSubscription);
  const maxBranches = hasActiveSub ? Number(subscription?.branchCount || 1) : 0;
  const activeBranchCount = useMemo(
    () => branchs.filter((b) => Boolean(b.status)).length,
    [branchs]
  );
  const isOverBranchLimit = hasActiveSub && activeBranchCount > maxBranches;

  const bannerBlockReason = useMemo(() => {
    if (!subscription) return "";
    if (!hasActiveSub) {
      return subscription.message || "No active subscription plan found. Please subscribe to a plan first.";
    }
    if (isOverBranchLimit) {
      return `You have ${activeBranchCount} active offices, which exceeds your ${subscription.planName || ""} plan limit of ${maxBranches}. Deactivate extra offices or upgrade your plan.`;
    }
    return "";
  }, [subscription, hasActiveSub, isOverBranchLimit, activeBranchCount, maxBranches]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (subscription) {
      const isTargetActive = Boolean(formData.status);
      if (editBranchId === null) {
        if (!hasActiveSub) {
          fail(subscription.message || "No active subscription plan found. Please subscribe to a plan first.");
          return;
        }
        if (isTargetActive && activeBranchCount >= maxBranches) {
          fail(
            !subscription.multipleBranch
              ? `Your current ${subscription.planName || ""} plan allows only ${maxBranches} active office/branch (multi-branch is not enabled). Please upgrade your subscription plan to add more offices.`
              : `Active office/branch limit reached for your ${subscription.planName || ""} plan (${activeBranchCount}/${maxBranches} active branches). Please upgrade your subscription plan.`
          );
          return;
        }
      } else if (isTargetActive) {
        const editingBranch = branchs.find((b) => b.id === editBranchId);
        if (editingBranch && !editingBranch.status) {
          if (!hasActiveSub) {
            fail(subscription.message || "No active subscription plan found. Please subscribe to a plan first.");
            return;
          }
          const otherActiveCount = branchs.filter((b) => Boolean(b.status) && b.id !== editBranchId).length;
          if (otherActiveCount >= maxBranches) {
            fail(
              !subscription.multipleBranch
                ? `Your current ${subscription.planName || ""} plan allows only ${maxBranches} active office/branch (multi-branch is not enabled). Please upgrade your subscription plan to activate more offices.`
                : `Active office/branch limit reached for your ${subscription.planName || ""} plan (${otherActiveCount}/${maxBranches} active branches). Please upgrade your subscription plan.`
            );
            return;
          }
        }
      }
    }

    const data = new FormData();
    data.append("id", formData.id || "");
    data.append("branchName", formData.branchName || "");
    data.append("ownerId", formData.ownerId || "");
    data.append("status", formData.status ?? true);
    data.append("shopType", formData.shopType || "");
    data.append("gstNumber", formData.gstNumber || "");
    data.append("panNumber", formData.panNumber || "");
    data.append("state", formData.state || "");
    data.append("city", formData.city || "");
    data.append("pincode", formData.pincode || "");
    data.append("address", formData.address || "");

    if (formData.logo instanceof File) {
      data.append("logo", formData.logo);
    }

    try {
      const res = await API.saveOfficeBranch(dispatch, data);
      if (String(res?.code) === "200") {
        success(res.message);
        officeList();
        formReset();
        setEditBranchId(null);
      } else {
        fail(res?.message || "Something went wrong.");
      }
    } catch (err) {
      console.error("SAVE ERROR:", err);
      fail(err?.message || "Something went wrong.");
    }
    setErrors({});
  };

  const handleEdit = (branchId) => {
    const branchDetails = branchs.find((branch) => branch.id === branchId);
    if (!branchDetails) {
      console.error("Branch not found:", branchId);
      return;
    }

    setFormData({
      id: branchDetails.id || "",
      branchName: branchDetails.branchName || "",
      ownerId: ownerId,
      status: branchDetails.status ?? true,
      shopType: branchDetails.shopType || "",
      gstNumber: branchDetails.gstNumber || "",
      panNumber: branchDetails.panNumber || "",
      state: branchDetails.state || "",
      city: branchDetails.city || "",
      pincode: branchDetails.pincode || "",
      address: branchDetails.address || "",
      logo: null,
    });

    setEditBranchId(branchDetails.id);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateLocation = async (locationData) => {
    const data = new FormData();
    data.append("id", formData.id || "");
    data.append("branchName", formData.branchName || "");
    data.append("ownerId", formData.ownerId || "");
    data.append("status", formData.status ?? true);
    data.append("shopType", formData.shopType || "");
    data.append("gstNumber", formData.gstNumber || "");
    data.append("panNumber", formData.panNumber || "");
    data.append("state", formData.state || "");
    data.append("city", formData.city || "");
    data.append("pincode", formData.pincode || "");
    data.append("address", formData.address || "");
    data.append("ofcLat", locationData.latitude || "");
    data.append("ofcLng", locationData.longitude || "");
    data.append("centerRedious", locationData.selectedRadius || "");

    if (formData.logo instanceof File) {
      data.append("logo", formData.logo);
    }

    try {
      const res = await API.saveOfficeBranch(dispatch, data);
      if (String(res?.code) === "200") {
        success(res.message);
      } else {
        fail(res?.message || "Something went wrong.");
      }
    } catch (err) {
      console.error("SAVE ERROR:", err);
    }
  };

  const formReset = () => {
    setFormData({
      id: "",
      branchName: "",
      ownerId: ownerId,
      status: true,
      shopType: "",
      gstNumber: "",
      panNumber: "",
      state: "",
      city: "",
      pincode: "",
      address: "",
      logo: null,
    });
    revokeLogoBlobUrl();
    setLogoPreview(null);
    setEditBranchId(null);
    setErrors({});
  };

  const stats = useMemo(() => {
    const activeCount = branchs.filter((b) => Boolean(b.status)).length;
    const inactiveCount = branchs.length - activeCount;
    const gstCount = branchs.filter((b) => b.gstNumber && String(b.gstNumber).trim()).length;
    return [
      {
        label: t("Total Offices", "Total Offices"),
        value: branchs.length,
        icon: FiMapPin,
        badgeClass: "bg-primary bg-opacity-10 text-primary",
      },
      {
        label: t("active", "Active"),
        value: hasActiveSub ? `${activeBranchCount} / ${maxBranches}` : activeCount,
        valueClass: "text-success",
        icon: FiCheckCircle,
        badgeClass: "bg-success bg-opacity-10 text-success",
      },
      {
        label: t("inactive", "Inactive"),
        value: inactiveCount,
        valueClass: inactiveCount > 0 ? "text-danger" : "text-dark",
        icon: FiSlash,
        badgeClass: "bg-danger bg-opacity-10 text-danger",
      },
      {
        label: t("GST Registered", "GST Registered"),
        value: gstCount,
        icon: FiBriefcase,
        badgeClass: "bg-info bg-opacity-10 text-info",
      },
    ];
  }, [branchs, hasActiveSub, activeBranchCount, maxBranches, t]);

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchs.filter((b) => {
      if (statusFilter === "active" && !b.status) return false;
      if (statusFilter === "inactive" && b.status) return false;
      if (!q) return true;
      return [b.branchCode, b.branchName, b.city, b.state, b.address, b.gstNumber]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [branchs, searchQuery, statusFilter]);

  return (
    <div className="bg-light min-vh-100 page-scroll">
      <div className="container-fluid px-2 px-sm-3 px-md-4 py-3">
        <Header
          title="Office Management"
          subTitle="Manage everything in one place"
          dashboard="1"
        />

        <AdminWorkspaceBar stats={stats} />

        <SubscriptionQuotaBanner
          subscription={subscription}
          usageText={
            hasActiveSub
              ? `Active Branches: ${activeBranchCount} / ${maxBranches} · Multi-Branch: ${subscription?.multipleBranch ? "Yes" : "No"}`
              : ""
          }
          isBlocked={subscription !== null && (!hasActiveSub || isOverBranchLimit)}
          blockReason={bannerBlockReason}
        />

        <div className="row g-3 align-items-start">
          {/* FORM CARD */}
          <div className="col-12 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4 d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className={`rounded-3 d-inline-flex align-items-center justify-content-center ${
                      editBranchId !== null
                        ? "bg-primary bg-opacity-10 text-primary"
                        : "bg-success bg-opacity-10 text-success"
                    }`}
                    style={{ width: 36, height: 36 }}
                  >
                    <FiMapPin size={18} />
                  </span>
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {editBranchId !== null ? t("Update Office", "Update Office") : t("Add Office", "Add Office")}
                    </h6>
                    <small className="text-muted">
                      {editBranchId !== null ? t("Modify branch details", "Modify branch details") : t("Create a new shop or branch", "Create a new shop or branch")}
                    </small>
                  </div>
                </div>
                {editBranchId !== null && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                    onClick={formReset}
                  >
                    <FiX size={14} />
                    <span>{t("cancel", "Cancel")}</span>
                  </button>
                )}
              </div>

              <div className="card-body p-3 p-md-4">
                <form onSubmit={handleSubmit}>
                  {/* Branch Basic */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("branch_name", "Branch Name")} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      name="branchName"
                      maxLength={200}
                      className={`form-control rounded-3 ${errors.branchName ? "is-invalid" : ""}`}
                      placeholder={t("branch_name", "Enter branch or shop name")}
                      value={formData.branchName}
                      onChange={handleChange}
                    />
                    {errors.branchName && <div className="invalid-feedback">{errors.branchName}</div>}
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-12 col-sm-7">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("Shop Type", "Shop Type")} <span className="text-danger">*</span>
                      </label>
                      <select
                        className={`form-select rounded-3 ${errors.shopType ? "is-invalid" : ""}`}
                        name="shopType"
                        value={formData.shopType}
                        onChange={handleChange}
                      >
                        <option value="">{t("Select Shop Type", "Select Shop Type")}</option>
                        <option value="1">Mobile Shop</option>
                        <option value="2">Laptop Shop</option>
                        <option value="3">Electronics & Home Appliances Shop</option>
                      </select>
                      {errors.shopType && <div className="invalid-feedback">{errors.shopType}</div>}
                    </div>

                    <div className="col-12 col-sm-5">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("status", "Status")}
                      </label>
                      <select
                        name="status"
                        className="form-select rounded-3"
                        value={formData.status}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            status: e.target.value === "true",
                          }))
                        }
                      >
                        <option value="true">{t("active", "Active")}</option>
                        <option value="false">{t("inactive", "Inactive")}</option>
                      </select>
                    </div>
                  </div>

                  {/* Tax & Geo */}
                  <div className="pt-2 border-top mb-3">
                    <div className="text-uppercase text-muted fw-bold mb-2" style={{ fontSize: "11px", letterSpacing: "0.04em" }}>
                      {t("Company Information", "Tax & Location Details")}
                    </div>

                    <div className="row g-2 mb-2">
                      <div className="col-12 col-sm-6">
                        <label className="form-label small fw-semibold text-dark mb-1">
                          {t("GST Number", "GST Number")}
                        </label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          name="gstNumber"
                          placeholder="Optional"
                          value={formData.gstNumber}
                          onChange={handleChange}
                        />
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label small fw-semibold text-dark mb-1">
                          {t("PAN Number", "PAN Number")}
                        </label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          name="panNumber"
                          placeholder="Optional"
                          value={formData.panNumber}
                          onChange={handleChange}
                        />
                      </div>
                    </div>

                    {editBranchId && (
                      <div className="mb-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm w-100 rounded-3 py-2 d-inline-flex align-items-center justify-content-center gap-2 fw-semibold"
                          onClick={handleGeoLocation}
                        >
                          <FiNavigation size={15} />
                          <span>Set Office Geo Location & Radius</span>
                        </button>
                      </div>
                    )}

                    <div className="row g-2 mb-2">
                      <div className="col-12 col-sm-4">
                        <label className="form-label small fw-semibold text-dark mb-1">
                          {t("state", "State")} <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className={`form-control rounded-3 ${errors.state ? "is-invalid" : ""}`}
                          name="state"
                          placeholder={t("state", "State")}
                          value={formData.state}
                          onChange={handleChange}
                        />
                        {errors.state && <div className="invalid-feedback">{errors.state}</div>}
                      </div>

                      <div className="col-12 col-sm-4">
                        <label className="form-label small fw-semibold text-dark mb-1">
                          {t("city", "City")} <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className={`form-control rounded-3 ${errors.city ? "is-invalid" : ""}`}
                          name="city"
                          placeholder={t("city", "City")}
                          value={formData.city}
                          onChange={handleChange}
                        />
                        {errors.city && <div className="invalid-feedback">{errors.city}</div>}
                      </div>

                      <div className="col-12 col-sm-4">
                        <label className="form-label small fw-semibold text-dark mb-1">
                          {t("pincode", "Pincode")} <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className={`form-control rounded-3 ${errors.pincode ? "is-invalid" : ""}`}
                          name="pincode"
                          placeholder="6 digits"
                          maxLength={6}
                          inputMode="numeric"
                          value={formData.pincode}
                          onChange={handleChange}
                        />
                        {errors.pincode && <div className="invalid-feedback">{errors.pincode}</div>}
                      </div>
                    </div>

                    <div className="mb-2">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="form-label small fw-semibold text-dark mb-0">
                          {t("address", "Company Address")} <span className="text-danger">*</span>
                        </label>
                        <small className="text-muted" style={{ fontSize: "11px" }}>
                          {formData.address.length}/300
                        </small>
                      </div>
                      <textarea
                        className={`form-control rounded-3 ${errors.address ? "is-invalid" : ""}`}
                        rows="3"
                        name="address"
                        placeholder={t("address", "Full branch street address")}
                        value={formData.address}
                        onChange={handleChange}
                      />
                      {errors.address && <div className="invalid-feedback">{errors.address}</div>}
                    </div>
                  </div>

                  {/* Logo Upload */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("Company Logo", "Company Logo")}
                    </label>
                    <div
                      className="rounded-3 p-2 bg-light border"
                      style={{ borderStyle: "dashed", borderColor: "#cbd5e1" }}
                    >
                      <div className="d-flex align-items-center gap-3 flex-wrap flex-sm-nowrap">
                        <label
                          htmlFor="logoUpload"
                          className="flex-grow-1 bg-white border rounded-3 p-2 px-3 mb-0 d-flex align-items-center gap-2"
                          style={{ cursor: "pointer", minWidth: 0 }}
                        >
                          <span
                            className="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: 34, height: 34 }}
                          >
                            <FiUploadCloud size={16} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-dark small text-truncate">
                              {formData.logo?.name || t("Click to upload logo", "Click to upload logo")}
                            </div>
                            <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                              JPG, JPEG, PNG, WEBP • Max 2 MB
                            </small>
                          </div>
                        </label>

                        <input
                          id="logoUpload"
                          type="file"
                          className="d-none"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (!file) return;
                            setFormData((prev) => ({ ...prev, logo: file }));
                            revokeLogoBlobUrl();
                            const nextBlobUrl = URL.createObjectURL(file);
                            logoBlobUrlRef.current = nextBlobUrl;
                            setLogoPreview(nextBlobUrl);
                          }}
                        />

                        <div
                          className="rounded-circle bg-white border shadow-sm d-flex align-items-center justify-content-center flex-shrink-0 mx-auto"
                          style={{ width: 54, height: 54, overflow: "hidden" }}
                        >
                          {logoPreview ? (
                            <img
                              src={logoPreview}
                              alt="Company Logo"
                              style={{ width: "100%", height: "100%", objectFit: "contain" }}
                            />
                          ) : (
                            <span className="text-muted" style={{ fontSize: "10px" }}>No Logo</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className={`btn w-100 rounded-3 py-2 fw-semibold ${
                        editBranchId !== null ? "btn-primary" : "btn-success"
                      }`}
                    >
                      {editBranchId !== null ? t("Update Branch", "Update Branch") : t("Create Branch", "Create Branch")}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* LIST CARD */}
          <div className="col-12 col-lg-7 col-xl-8">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4">
                <div className="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-2">
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("Office List", "Office List")}
                      <span className="badge bg-primary-subtle text-primary rounded-pill ms-2">
                        {filteredBranches.length}
                      </span>
                    </h6>
                    <small className="text-muted">All registered branches and locations</small>
                  </div>

                  <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 flex-shrink-0">
                    <div
                      className="input-group input-group-sm flex-grow-1"
                      style={{ minWidth: 210, maxWidth: 260 }}
                    >
                      <span
                        className="input-group-text bg-white border border-end-0 rounded-start-3 text-muted"
                        style={{ height: 36 }}
                      >
                        <FiSearch size={14} />
                      </span>
                      <input
                        type="text"
                        className="form-control border border-start-0 rounded-end-3 bg-white"
                        style={{ height: 36 }}
                        placeholder="Search branch, code, city..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <select
                      className="form-select form-select-sm rounded-3 bg-white border fw-medium"
                      style={{ minWidth: 130, height: 36, width: "auto" }}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="all">All Status</option>
                      <option value="active">{t("active", "Active")}</option>
                      <option value="inactive">{t("inactive", "Inactive")}</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card-body p-0">
                {/* Desktop & Tablet Table */}
                <div className="d-none d-md-block overflow-hidden">
                  <table className="table table-hover align-middle mb-0 w-100" style={{ tableLayout: "fixed" }}>
                    <thead className="table-light small text-uppercase text-muted">
                      <tr>
                        <th className="ps-3" style={{ width: "26%" }}>{t("branch_name", "Branch")}</th>
                        <th style={{ width: "18%" }}>{t("Shop Type", "Shop Type")}</th>
                        <th style={{ width: "31%" }}>{t("address", "Address")}</th>
                        <th style={{ width: "12%" }}>{t("status", "Status")}</th>
                        <th className="text-end pe-3" style={{ width: "13%" }}>{t("action", "Action")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBranches.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-5">
                            {t("No Branch Found", "No Branch Found")}
                          </td>
                        </tr>
                      ) : (
                        filteredBranches.map((branch) => {
                          const isEditingRow = editBranchId === branch.id;
                          return (
                            <tr key={branch.id} className={isEditingRow ? "table-primary bg-opacity-10" : ""}>
                              <td className="ps-3">
                                <div className="fw-semibold text-dark text-break">{branch.branchName}</div>
                                <div className="mt-1">
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold">
                                    {branch.branchCode || "-"}
                                  </span>
                                </div>
                                {branch.gstNumber && (
                                  <small className="text-muted d-block text-break mt-1">GST: {branch.gstNumber}</small>
                                )}
                              </td>
                              <td className="small text-secondary text-break">
                                {SHOP_TYPE_LABELS[String(branch.shopType)] || "-"}
                              </td>
                              <td>
                                <div className="small text-dark text-break" title={branch.address || ""}>
                                  {branch.address || "-"}
                                </div>
                                {(branch.city || branch.state) && (
                                  <small className="text-muted d-block text-break">
                                    {[branch.city, branch.state, branch.pincode].filter(Boolean).join(", ")}
                                  </small>
                                )}
                              </td>
                              <td>
                                <span
                                  className={`badge rounded-pill ${
                                    branch.status
                                      ? "bg-success-subtle text-success border border-success-subtle"
                                      : "bg-danger-subtle text-danger border border-danger-subtle"
                                  }`}
                                >
                                  {branch.status ? t("active", "Active") : t("inactive", "Inactive")}
                                </span>
                              </td>
                              <td className="text-end pe-3">
                                <button
                                  type="button"
                                  className="btn btn-outline-primary btn-sm rounded-pill px-2 px-xl-3 d-inline-flex align-items-center gap-1"
                                  onClick={() => handleEdit(branch.id)}
                                >
                                  <FiEdit2 size={13} />
                                  <span>{t("edit", "Edit")}</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards (<768px) */}
                <div className="d-md-none p-2 p-sm-3">
                  {filteredBranches.length === 0 ? (
                    <div className="text-center text-muted py-4 small">
                      {t("No Branch Found", "No Branch Found")}
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {filteredBranches.map((branch) => (
                        <div
                          key={branch.id}
                          className={`border rounded-4 p-3 bg-white ${
                            editBranchId === branch.id ? "border-primary bg-primary bg-opacity-10" : ""
                          }`}
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div style={{ minWidth: 0 }}>
                              <div className="fw-bold text-dark text-break">{branch.branchName}</div>
                              <span className="badge bg-primary-subtle text-primary border border-primary-subtle mt-1">
                                {branch.branchCode || "-"}
                              </span>
                            </div>
                            <span
                              className={`badge rounded-pill flex-shrink-0 ${
                                branch.status
                                  ? "bg-success-subtle text-success border border-success-subtle"
                                  : "bg-danger-subtle text-danger border border-danger-subtle"
                              }`}
                            >
                              {branch.status ? t("active", "Active") : t("inactive", "Inactive")}
                            </span>
                          </div>

                          <div className="small text-secondary mb-1">
                            <strong>Type:</strong> {SHOP_TYPE_LABELS[String(branch.shopType)] || "-"}
                          </div>
                          {branch.address && (
                            <div className="small text-muted mb-1 text-break">
                              <strong>Address:</strong> {branch.address}
                            </div>
                          )}
                          {(branch.city || branch.state) && (
                            <div className="small text-muted mb-2">
                              {[branch.city, branch.state, branch.pincode].filter(Boolean).join(", ")}
                            </div>
                          )}

                          <div className="d-flex justify-content-end pt-2 border-top">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                              onClick={() => handleEdit(branch.id)}
                            >
                              <FiEdit2 size={13} />
                              <span>{t("edit", "Edit")}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={modalOpen}
        title="Office Geo Location"
        message="Map par apni office location select karein."
        confirmText="Save Location"
        cancelText="Cancel"
        type="info"
        onCancel={() => {
          setModalOpen(false);
          setSelectedLocation(null);
        }}
        onConfirm={() => {
          if (!selectedLocation) {
            fail("Please select office location.");
            return;
          }
          updateLocation(selectedLocation);
          setModalOpen(false);
        }}
      >
        <GoogleMapLocationSelector
          formData={formData}
          onLocationChange={setSelectedLocation}
        />
      </ConfirmModal>
    </div>
  );
};

export default OfficeBranch;
