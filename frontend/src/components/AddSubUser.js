import React, { useEffect, useMemo, useState } from "react";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import { useDispatch } from "react-redux";
import Header from "./Header";
import { useTranslation } from "../i18n";
import { AdminWorkspaceBar, NoBranchBanner, SubscriptionQuotaBanner } from "./AdminWorkspaceBar";
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiMapPin,
  FiUserPlus,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiX,
  FiMail,
  FiPhone,
} from "react-icons/fi";

const ROLE_BADGE_MAP = {
  manager: "bg-primary-subtle text-primary border border-primary-subtle",
  staff: "bg-info-subtle text-info border border-info-subtle"
};

const AddSubUser = () => {
  const { t } = useTranslation();
  const ownerId = parseInt(Cookies.get("secretCode"), 10);
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    id: 0,
    name: "",
    email_id: "",
    password: "",
    ownerId: ownerId,
    mobile_no: "",
    status: 1,
    role: "",
    branchCode: "",
  });

  const [users, setUsers] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [editIndex, setEditIndex] = useState(null);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [branches, setBranches] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");

  useEffect(() => {
    if (ownerId) {
      API.fetchOfficeBranch(dispatch, { ownerId })
        .then((res) => {
          const list = res?.payload?.data?.branchList || res?.data?.branchList || [];
          setBranches(list);
          if (list.length > 0) {
            const defaultBranch = list.find((b) => Boolean(b.status)) || list[0];
            setFormData((prev) => ({
              ...prev,
              branchCode: prev.branchCode || defaultBranch.branchCode,
            }));
          }
        })
        .catch((err) => {
          console.error(err);
        });
    }
  }, [ownerId, dispatch]);

  useEffect(() => {
    userList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

  const userList = () => {
    if (ownerId) {
      API.fetchSubUser(dispatch, { ownerId })
        .then((res) => {
          setUsers(res?.payload?.data?.userList || res?.data?.userList || []);
          setSubscription(res?.payload?.data?.subscription || res?.data?.subscription || null);
        })
        .catch((err) => {
          console.error(err);
        });
    }
  };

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

    if (!formData.name?.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email_id?.trim()) {
      newErrors.email_id = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email_id)) {
      newErrors.email_id = "Invalid email format";
    }

    if (!formData.mobile_no?.trim()) {
      newErrors.mobile_no = "Mobile number is required";
    } else if (!/^[0-9]{10}$/.test(formData.mobile_no)) {
      newErrors.mobile_no = "Mobile number must be 10 digits";
    }

    if (editIndex === null) {
      if (!formData.password?.trim()) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }
    } else if (formData.password?.trim() && formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!formData.role) {
      newErrors.role = "Please select a role";
    }

    if (!formData.branchCode) {
      newErrors.branchCode = "Please select an Office";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetForm = () => {
    setFormData({
      id: 0,
      name: "",
      email_id: "",
      mobile_no: "",
      password: "",
      status: 1,
      role: "",
      branchCode: branches.length > 0 ? branches[0].branchCode : "",
      ownerId: ownerId,
    });
    setEditIndex(null);
    setErrors({});
  };

  const hasActiveSub = Boolean(subscription?.hasActiveSubscription);
  const allowMultiUser = Boolean(subscription?.allowMultiUserLogin);
  const maxPerBranch = hasActiveSub ? Number(subscription?.perBranchUser || 1) : 0;
  const maxTotalUsers = hasActiveSub ? Number(subscription?.totalUserCount || 1) : 0;

  const activeTotalUsers = useMemo(
    () => users.filter((u) => Number(u.status) === 1).length,
    [users]
  );

  const selectedBranchActiveUsers = useMemo(
    () =>
      users.filter(
        (u) => Number(u.status) === 1 && u.branchCode === formData.branchCode
      ).length,
    [users, formData.branchCode]
  );

  const { isSubmitBlocked, submitBlockReason, isBannerBlocked, bannerBlockReason } = useMemo(() => {
    if (!subscription) {
      return { isSubmitBlocked: false, submitBlockReason: "", isBannerBlocked: false, bannerBlockReason: "" };
    }
    const planLabel = subscription.planName || "";
    const noSubMsg = subscription.message || "No active subscription plan found. Please subscribe to a plan first.";

    const branchFull = Boolean(formData.branchCode) && selectedBranchActiveUsers >= maxPerBranch;
    const totalFull = activeTotalUsers >= maxTotalUsers;
    const isOverTotalLimit = hasActiveSub && activeTotalUsers > maxTotalUsers;
    let bannerBlocked = false;
    let bannerReason = "";
    if (!hasActiveSub) {
      bannerBlocked = true;
      bannerReason = noSubMsg;
    } else if (isOverTotalLimit) {
      bannerBlocked = true;
      bannerReason = `You have ${activeTotalUsers} active users, which exceeds your ${planLabel} plan limit of ${maxTotalUsers}. Deactivate extra users or upgrade your plan.`;
    }

    const submitLimitReason = totalFull
      ? !allowMultiUser
        ? `Multi-user login is not enabled in your ${planLabel} plan (max ${maxTotalUsers} total user). Please upgrade to Premium or Enterprise plan.`
        : `Total active user limit reached for your ${planLabel} plan (${activeTotalUsers}/${maxTotalUsers}). Upgrade your plan to add more users.`
      : branchFull
      ? !allowMultiUser
        ? `Multi-user login is not enabled in your ${planLabel} plan (max ${maxPerBranch} user per branch). Please upgrade to Premium or Enterprise plan.`
        : `Per-branch active user limit reached for ${formData.branchCode} (${selectedBranchActiveUsers}/${maxPerBranch}). Choose another branch or upgrade your plan.`
      : "";

    const isTargetActive = Number(formData.status) === 1;
    let submitBlocked = false;
    let submitReason = "";

    if (editIndex === null) {
      if (!hasActiveSub) {
        submitBlocked = true;
        submitReason = noSubMsg;
      } else if (isTargetActive && branchFull) {
        submitBlocked = true;
        submitReason = submitLimitReason;
      } else if (isTargetActive && totalFull) {
        submitBlocked = true;
        submitReason = submitLimitReason;
      }
    } else {
      const editingUser = users[editIndex];
      if (isTargetActive && !hasActiveSub) {
        submitBlocked = true;
        submitReason = noSubMsg;
      } else if (isTargetActive && hasActiveSub) {
        const wasActiveSameBranch =
          Number(editingUser?.status) === 1 && editingUser?.branchCode === formData.branchCode;
        const wasActiveOwner = Number(editingUser?.status) === 1;
        const otherBranchActive = users.filter(
          (u) => Number(u.status) === 1 && u.branchCode === formData.branchCode && u.id !== editingUser?.id
        ).length;
        const otherTotalActive = users.filter(
          (u) => Number(u.status) === 1 && u.id !== editingUser?.id
        ).length;

        if (!wasActiveSameBranch && otherBranchActive >= maxPerBranch) {
          submitBlocked = true;
          submitReason = !allowMultiUser
            ? `Multi-user login is not enabled in your ${planLabel} plan (max ${maxPerBranch} user per branch). Please upgrade to Premium or Enterprise plan.`
            : `Per-branch user limit reached for ${formData.branchCode} (${otherBranchActive}/${maxPerBranch}).`;
        } else if (!wasActiveOwner && otherTotalActive >= maxTotalUsers) {
          submitBlocked = true;
          submitReason = !allowMultiUser
            ? `Multi-user login is not enabled in your ${planLabel} plan (max ${maxTotalUsers} total user). Please upgrade to Premium or Enterprise plan.`
            : `Total user limit reached for your ${planLabel} plan (${otherTotalActive}/${maxTotalUsers}).`;
        }
      }
    }

    return {
      isSubmitBlocked: submitBlocked,
      submitBlockReason: submitReason,
      isBannerBlocked: bannerBlocked,
      bannerBlockReason: bannerReason,
    };
  }, [subscription, hasActiveSub, allowMultiUser, maxPerBranch, maxTotalUsers, activeTotalUsers, selectedBranchActiveUsers, formData.branchCode, formData.status, editIndex, users]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (isSubmitBlocked) {
      fail(submitBlockReason);
      return;
    }
    API.addUser(dispatch, formData)
      .then((res) => {
        const code = String(res?.payload?.code || res?.code);
        if (code === "200") {
          success(
            res?.payload?.message ||
              res?.message ||
              (editIndex !== null ? "User updated successfully" : "User created successfully")
          );
          resetForm();
          userList();
        } else if (res?.payload?.type !== "API_ERROR") {
          fail(res?.payload?.message || res?.message || "Operation failed");
        }
      })
      .catch((err) => {
        console.error(err);
        fail("Please contact service provider.");
      });
  };

  const handleEdit = (u, fallbackIndex) => {
    const realIndex = users.findIndex((item) => item.id && item.id === u.id);
    setFormData({
      id: u.id,
      name: u.name || "",
      email_id: u.email_id || "",
      mobile_no: u.mobile_no || "",
      password: "",
      status: u.status !== undefined ? u.status : 1,
      role: u.role || "",
      branchCode: u.branchCode || (branches.length > 0 ? branches[0].branchCode : ""),
      ownerId: u.ownerId || ownerId,
    });
    setEditIndex(realIndex !== -1 ? realIndex : fallbackIndex);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const branchNameByCode = useMemo(() => {
    const map = new Map();
    branches.forEach((b) => {
      if (b.branchCode) map.set(b.branchCode, b.branchName);
    });
    return map;
  }, [branches]);

  const stats = useMemo(() => {
    const activeCount = users.filter((u) => Number(u.status) === 1).length;
    const inactiveCount = users.length - activeCount;
    return [
      {
        label: t("Total Sub Users", "Total Sub Users"),
        value: users.length,
        icon: FiUsers,
        badgeClass: "bg-primary bg-opacity-10 text-primary",
      },
      {
        label: t("active", "Active"),
        value: activeCount,
        valueClass: "text-success",
        icon: FiUserCheck,
        badgeClass: "bg-success bg-opacity-10 text-success",
      },
      {
        label: t("inactive", "Inactive"),
        value: inactiveCount,
        valueClass: inactiveCount > 0 ? "text-danger" : "text-dark",
        icon: FiUserX,
        badgeClass: "bg-danger bg-opacity-10 text-danger",
      },
      {
        label: t("Offices", "Offices"),
        value: branches.length,
        icon: FiMapPin,
        badgeClass: "bg-info bg-opacity-10 text-info",
      },
    ];
  }, [users, branches.length, t]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (
        branchFilter !== "all" &&
        String(u.branchCode || "").trim().toLowerCase() !== String(branchFilter).trim().toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return [u.name, u.email_id, u.mobile_no, u.branchCode, u.role, branchNameByCode.get(u.branchCode)]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [users, searchQuery, branchFilter, branchNameByCode]);

  return (
    <div className="bg-light min-vh-100 page-scroll">
      <div className="container-fluid px-2 px-sm-3 px-md-4 py-3">
        <Header
          title="User Management"
          subTitle="Manage everything in one place"
          dashboard="1"
        />

        <AdminWorkspaceBar stats={stats} />

        <SubscriptionQuotaBanner
          subscription={subscription}
          usageText={
            hasActiveSub
              ? `Active Users: ${activeTotalUsers} / ${maxTotalUsers} · Per Branch Limit: ${maxPerBranch} · Multi-User Login: ${allowMultiUser ? "Yes" : "No"}`
              : ""
          }
          isBlocked={isBannerBlocked}
          blockReason={bannerBlockReason}
        />

        {branches.length === 0 && (
          <NoBranchBanner message="Sub-users create karne ke liye pehle Office Location me ek branch add karein." />
        )}

        <div className="row g-3 align-items-start">
          {/* FORM CARD */}
          <div className="col-12 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4 d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className={`rounded-3 d-inline-flex align-items-center justify-content-center ${
                      editIndex !== null
                        ? "bg-primary bg-opacity-10 text-primary"
                        : "bg-success bg-opacity-10 text-success"
                    }`}
                    style={{ width: 36, height: 36 }}
                  >
                    <FiUserPlus size={18} />
                  </span>
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {editIndex !== null ? t("update_sub_user", "Update Sub User") : t("add_sub_user", "Add Sub User")}
                    </h6>
                    <small className="text-muted">
                      {editIndex !== null ? "Update staff credentials & office" : "Create staff login for an office"}
                    </small>
                  </div>
                </div>

                {editIndex !== null && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                    onClick={resetForm}
                  >
                    <FiX size={14} />
                    <span>{t("cancel", "Cancel")}</span>
                  </button>
                )}
              </div>

              <div className="card-body p-3 p-md-4">
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("full_name", "Full Name")} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      className={`form-control rounded-3 ${errors.name ? "is-invalid" : ""}`}
                      placeholder={t("full_name", "Enter full name")}
                      value={formData.name}
                      onChange={handleChange}
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("email_id", "Email ID")} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        name="email_id"
                        className={`form-control rounded-3 ${errors.email_id ? "is-invalid" : ""}`}
                        placeholder="user@company.com"
                        value={formData.email_id}
                        onChange={handleChange}
                      />
                      {errors.email_id && <div className="invalid-feedback">{errors.email_id}</div>}
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("mobile_number", "Mobile Number")} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        name="mobile_no"
                        inputMode="numeric"
                        maxLength={10}
                        className={`form-control rounded-3 ${errors.mobile_no ? "is-invalid" : ""}`}
                        placeholder="10-digit mobile"
                        value={formData.mobile_no}
                        onChange={handleChange}
                      />
                      {errors.mobile_no && <div className="invalid-feedback">{errors.mobile_no}</div>}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("password", "Password")}{" "}
                      {editIndex === null && <span className="text-danger">*</span>}
                    </label>
                    <div className="input-group">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        className={`form-control rounded-start-3 ${errors.password ? "is-invalid" : ""}`}
                        placeholder={
                          editIndex !== null
                            ? "Leave blank to keep existing"
                            : `${t("password", "Password")} (min 6 chars)`
                        }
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
                    {errors.password && <div className="text-danger small mt-1">{errors.password}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("select_office", "Select Office")} <span className="text-danger">*</span>
                    </label>
                    <select
                      name="branchCode"
                      className={`form-select rounded-3 ${errors.branchCode ? "is-invalid" : ""}`}
                      value={formData.branchCode}
                      onChange={handleChange}
                    >
                      {branches.length === 0 ? (
                        <option value="">No Branch Found</option>
                      ) : (
                        <>
                          <option value="">{t("select_office", "Select Office")}</option>
                          {branches.map((b) => (
                            <option key={b.id} value={b.branchCode}>
                              {b.branchName} ({b.branchCode})
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    {errors.branchCode && <div className="invalid-feedback">{errors.branchCode}</div>}
                  </div>

                  <div className="row g-2 mb-4">
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("select_role", "Select Role")} <span className="text-danger">*</span>
                      </label>
                      <select
                        name="role"
                        className={`form-select rounded-3 ${errors.role ? "is-invalid" : ""}`}
                        value={formData.role}
                        onChange={handleChange}
                      >
                        <option value="">{t("select_role", "Select Role")}</option>
                        <option value="staff">STAFF</option>
                        <option value="manager">Manager</option>
                      </select>
                      {errors.role && <div className="invalid-feedback">{errors.role}</div>}
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold text-dark mb-1">
                        {t("status", "Status")}
                      </label>
                      <select
                        name="status"
                        className="form-select rounded-3"
                        value={formData.status}
                        onChange={handleChange}
                      >
                        <option value="1">{t("active", "Active")}</option>
                        <option value="0">{t("inactive", "InActive")}</option>
                      </select>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className={`btn w-100 rounded-3 py-2 fw-semibold ${
                        editIndex !== null ? "btn-primary" : "btn-success"
                      }`}
                    >
                      {editIndex !== null ? t("update_user", "Update User") : t("create_user", "Create User")}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* USERS LIST CARD */}
          <div className="col-12 col-lg-7 col-xl-8">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4">
                <div className="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-2">
                  <div style={{ minWidth: 0 }}>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("sub_users_list", "Sub Users List")}
                      <span className="badge bg-primary-subtle text-primary rounded-pill ms-2">
                        {filteredUsers.length}
                      </span>
                    </h6>
                    <small className="text-muted">Manage branch staff accounts & active status</small>
                  </div>

                  <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 flex-shrink-0">
                    <div className="input-group input-group-sm flex-grow-1 responsive-search-box">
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
                        placeholder="Search name, email, mobile..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="input-group input-group-sm responsive-branch-select">
                      <span
                        className="input-group-text bg-white border border-end-0 rounded-start-3 text-muted"
                        style={{ height: 36 }}
                      >
                        <FiMapPin size={14} />
                      </span>
                      <select
                        className="form-select border border-start-0 rounded-end-3 bg-white fw-medium"
                        style={{ height: 36 }}
                        aria-label="Filter by branch"
                        value={branchFilter}
                        onChange={(e) => setBranchFilter(e.target.value)}
                      >
                        <option value="all">All Branches</option>
                        {branches.map((b) => (
                          <option key={b.id || b.branchCode} value={b.branchCode}>
                            {b.branchName} ({b.branchCode})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card-body p-0">
                {/* Desktop & Tablet Table */}
                <div className="table-responsive d-none d-md-block">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light text-nowrap small text-uppercase text-muted">
                      <tr>
                        <th className="ps-4">{t("office_code", "Office")}</th>
                        <th>{t("name", "User")}</th>
                        <th>{t("mobile", "Mobile")}</th>
                        <th>{t("role", "Role")}</th>
                        <th>{t("status", "Status")}</th>
                        <th className="text-end pe-4">{t("action", "Action")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center text-muted py-5">
                            {t("no_users_found", "No Users Found")}
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user, index) => {
                          const roleKey = String(user.role || "").toLowerCase();
                          const branchLabel = branchNameByCode.get(user.branchCode);
                          const isEditingRow = editIndex !== null && users[editIndex]?.id === user.id;
                          return (
                            <tr key={user.id || index} className={isEditingRow ? "table-primary bg-opacity-10" : ""}>
                              <td className="ps-4">
                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold">
                                  {user.branchCode || "-"}
                                </span>
                                {branchLabel && (
                                  <small className="d-block text-muted mt-1">{branchLabel}</small>
                                )}
                              </td>
                              <td>
                                <div className="fw-semibold text-dark">{user.name}</div>
                                <small className="text-muted text-break">{user.email_id}</small>
                              </td>
                              <td className="text-nowrap small text-secondary">{user.mobile_no}</td>
                              <td>
                                <span
                                  className={`badge rounded-pill text-capitalize ${
                                    ROLE_BADGE_MAP[roleKey]
                                  }`}
                                >
                                  {user.role || "-"}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`badge rounded-pill ${
                                    Number(user.status) === 1
                                      ? "bg-success-subtle text-success border border-success-subtle"
                                      : "bg-danger-subtle text-danger border border-danger-subtle"
                                  }`}
                                >
                                  {Number(user.status) === 1 ? t("active", "Active") : t("inactive", "InActive")}
                                </span>
                              </td>
                              <td className="text-end pe-4 text-nowrap">
                                <button
                                  type="button"
                                  className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                                  onClick={() => handleEdit(user, index)}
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
                  {filteredUsers.length === 0 ? (
                    <div className="text-center text-muted py-4 small">
                      {t("no_users_found", "No Users Found")}
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {filteredUsers.map((user, index) => {
                        const roleKey = String(user.role || "").toLowerCase();
                        const branchLabel = branchNameByCode.get(user.branchCode);
                        return (
                          <div key={user.id || index} className="border rounded-4 p-3 bg-white">
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                              <div style={{ minWidth: 0 }}>
                                <div className="fw-bold text-dark text-break">{user.name}</div>
                                <div className="d-flex flex-wrap gap-1 mt-1">
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                                    {branchLabel ? `${branchLabel} (${user.branchCode})` : user.branchCode}
                                  </span>
                                  <span
                                    className={`badge rounded-pill text-capitalize ${
                                      ROLE_BADGE_MAP[roleKey]
                                    }`}
                                  >
                                    {user.role || "-"}
                                  </span>
                                </div>
                              </div>
                              <span
                                className={`badge rounded-pill flex-shrink-0 ${
                                  Number(user.status) === 1
                                    ? "bg-success-subtle text-success border border-success-subtle"
                                    : "bg-danger-subtle text-danger border border-danger-subtle"
                                }`}
                              >
                                {Number(user.status) === 1 ? t("active", "Active") : t("inactive", "InActive")}
                              </span>
                            </div>

                            <div className="small text-muted d-flex align-items-center gap-2 mb-1 text-break">
                              <FiMail size={13} className="flex-shrink-0" />
                              <span>{user.email_id}</span>
                            </div>
                            <div className="small text-muted d-flex align-items-center gap-2 mb-2">
                              <FiPhone size={13} className="flex-shrink-0" />
                              <span>{user.mobile_no}</span>
                            </div>

                            <div className="d-flex justify-content-end pt-2 border-top">
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                                onClick={() => handleEdit(user, index)}
                              >
                                <FiEdit2 size={13} />
                                <span>{t("edit", "Edit")}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddSubUser;
