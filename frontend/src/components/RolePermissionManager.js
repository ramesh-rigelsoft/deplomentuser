import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import API from "../redux/API";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import Header from "./Header";
import ConfirmModal from "./ConfirmModal";
import { useTranslation } from "../i18n";
import { AdminWorkspaceBar, NoBranchBanner, SubscriptionQuotaBanner } from "./AdminWorkspaceBar";
import {
  FiShield,
  FiLayers,
  FiCheckCircle,
  FiPlusCircle,
  FiTrash2,
  FiSearch,
  FiLock,
} from "react-icons/fi";

const ROLES = [
  { id: 2, name: "Manager" },
  { id: 3, name: "Operator" },
];

export default function RBACPermissionPanel() {
  const { t } = useTranslation();
  const ownerId = parseInt(Cookies.get("secretCode"), 10);
  const dispatch = useDispatch();

  const [pages, setPages] = useState([]);
  const [permittedPages, setPermittedPages] = useState([]);
  const [branches, setBranches] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [totalSystemPages, setTotalSystemPages] = useState(null);
  const [assignedSearch, setAssignedSearch] = useState("");
  const [removeTarget, setRemoveTarget] = useState(null);

  const [permissions, setPermissions] = useState({
    id: null,
    roleId: 2,
    pageId: "",
    ownerId: ownerId,
    branchCode: "",
  });

  useEffect(() => {
    fetchPages();
    fetchBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

  const fetchPages = async () => {
    try {
      const res = await API.fetchPermission(dispatch, { itemType: "pages", ownerId });
      const data = res?.payload?.data || res?.data || {};
      const list = data.pages || [];
      if (data.subscription !== undefined) {
        setSubscription(data.subscription || null);
      }
      if (data.totalSystemPages !== undefined) {
        setTotalSystemPages(Number(data.totalSystemPages));
      }
      if (list.length > 0 || String(res?.payload?.code || res?.code) === "200") {
        setPages(list);
      } else if (res?.payload?.type !== "API_ERROR") {
        fail(res?.payload?.message || res?.message || "Failed to fetch pages");
      }
    } catch (error) {
      console.error(error);
      fail("Server Down");
    }
  };

  const fetchBranches = async () => {
    try {
      if (!ownerId) return;
      const res = await API.fetchOfficeBranch(dispatch, { ownerId });
      const list = res?.payload?.data?.branchList || res?.data?.branchList || [];
      setBranches(list);
      if (list.length > 0) {
        setPermissions((prev) => ({
          ...prev,
          branchCode: prev.branchCode || list[0].branchCode,
        }));
      }
    } catch (error) {
      console.error(error);
      fail("Failed to fetch branches");
    }
  };

  useEffect(() => {
    if (permissions.roleId && permissions.branchCode) {
      fetchPermittedPages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.roleId, permissions.branchCode]);

  const fetchPermittedPages = async () => {
    try {
      const res = await API.fetchPermittedPagesRoleWise(dispatch, {
        ownerId,
        roleId: permissions.roleId,
        branchCode: permissions.branchCode,
      });

      if (String(res?.payload?.code || res?.code) === "200") {
        const list = res?.payload?.data?.pages || res?.data?.pages || [];
        setPermittedPages(list);
      } else {
        setPermittedPages([]);
      }
    } catch (error) {
      console.error(error);
      setPermittedPages([]);
      fail("Failed to fetch assigned permissions");
    }
  };

  const handleBranchChange = (e) => {
    setPermissions((prev) => ({
      ...prev,
      branchCode: e.target.value,
    }));
  };

  const handleRoleChange = (roleIdValue) => {
    setPermissions((prev) => ({
      ...prev,
      roleId: Number(roleIdValue),
      id: 0,
    }));
  };

  const handlePageChange = (e) => {
    setPermissions((prev) => ({
      ...prev,
      pageId: Number(e.target.value),
      id: 0,
    }));
  };

  const assignedPageIds = useMemo(
    () =>
      new Set(
        permittedPages
          .map((item) => Number(item.pageId || item.id))
          .filter((id) => !Number.isNaN(id) && id > 0)
      ),
    [permittedPages]
  );

  const unassignedPages = useMemo(
    () => pages.filter((page) => !assignedPageIds.has(Number(page.id))),
    [pages, assignedPageIds]
  );

  useEffect(() => {
    if (pages.length > 0) {
      const isCurrentAvailable = unassignedPages.some(
        (page) => Number(page.id) === Number(permissions.pageId)
      );

      if (!isCurrentAvailable) {
        setPermissions((prev) => ({
          ...prev,
          pageId: unassignedPages.length > 0 ? Number(unassignedPages[0].id) : "",
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, permittedPages]);

  const selectedPage = unassignedPages.find(
    (page) => Number(page.id) === Number(permissions.pageId)
  );

  const handleAddPermission = async () => {
    if (!permissions.branchCode) return fail("Please select branch");
    if (!permissions.roleId) return fail("Please select role");
    if (!permissions.pageId) return fail("Please select page");

    const payload = {
      id: null,
      roleId: { id: permissions.roleId },
      pageId: { id: permissions.pageId },
      canAll: true,
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      ownerId: ownerId,
      branchCode: permissions.branchCode,
    };

    try {
      const res = await API.saveRolePermissionUser(dispatch, payload);
      if (String(res?.payload?.code) === "200") {
        success("Permission added successfully");
        await fetchPermittedPages();
      } else if (res?.payload?.type !== "API_ERROR") {
        fail(res?.payload?.message || "Failed to add permission");
      }
    } catch (error) {
      console.error(error);
      fail("Server Down");
    }
  };

  const confirmRemovePermission = async () => {
    if (!removeTarget?.pagePermittedId) return;
    try {
      const res = await API.removePermisstion(dispatch, {
        id: removeTarget.pagePermittedId,
        ownerId,
        branchCode: permissions.branchCode,
      });

      if (String(res?.payload?.code) === "200") {
        success("Permission removed successfully");
        setRemoveTarget(null);
        await fetchPermittedPages();
      } else {
        fail(res?.payload?.message || "Failed to remove permission");
      }
    } catch (error) {
      console.error(error);
      fail("Server Down");
    }
  };

  const activeBranchName =
    branches.find((b) => b.branchCode === permissions.branchCode)?.branchName ||
    permissions.branchCode ||
    "-";

  const activeRoleName = ROLES.find((r) => r.id === permissions.roleId)?.name || "-";

  const filteredPermittedPages = useMemo(() => {
    const q = assignedSearch.trim().toLowerCase();
    if (!q) return permittedPages;
    return permittedPages.filter((item) =>
      [item.pageLabel, item.pageName, item.pageId, item.id]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [permittedPages, assignedSearch]);

  const hasActiveSub = subscription ? Boolean(subscription.hasActiveSubscription) : true;

  const allowedPageIdSet = useMemo(() => {
    if (Array.isArray(subscription?.allowedPageIds)) {
      return new Set(subscription.allowedPageIds.map((id) => Number(id)));
    }
    return new Set(pages.map((p) => Number(p.id)));
  }, [subscription, pages]);

  const stats = useMemo(
    () => [
      {
        label: t("Plan Pages", "Plan Pages"),
        value: pages.length,
        icon: FiLayers,
        badgeClass: "bg-primary bg-opacity-10 text-primary",
      },
      {
        label: t("assigned_pages", "Assigned Pages"),
        value: permittedPages.length,
        valueClass: "text-success",
        icon: FiCheckCircle,
        badgeClass: "bg-success bg-opacity-10 text-success",
      },
      {
        label: t("Remaining Pages", "Remaining Pages"),
        value: unassignedPages.length,
        valueClass: "text-info",
        icon: FiLock,
        badgeClass: "bg-info bg-opacity-10 text-info",
      },
      {
        label: t("role", "Selected Role"),
        value: activeRoleName,
        icon: FiShield,
        badgeClass: "bg-warning bg-opacity-10 text-warning",
      },
    ],
    [pages.length, permittedPages.length, unassignedPages.length, activeRoleName, t]
  );

  return (
    <div className="bg-light min-vh-100 page-scroll">
      <div className="container-fluid px-2 px-sm-3 px-md-4 py-3">
        <Header
          title="RBAC Permission"
          subTitle="Manage role based page access"
          dashboard="1"
        />

        <AdminWorkspaceBar stats={stats} />

        <SubscriptionQuotaBanner
          subscription={subscription}
          usageText={
            subscription?.hasActiveSubscription
              ? `Allowed Pages: ${pages.length}${totalSystemPages ? ` / ${totalSystemPages}` : ""}`
              : ""
          }
          isBlocked={Boolean(subscription && (!subscription.hasActiveSubscription || pages.length === 0))}
          blockReason={
            subscription && !subscription.hasActiveSubscription
              ? subscription.message
              : subscription?.hasActiveSubscription && pages.length === 0
              ? "No pages are included in your current subscription plan. Please upgrade to assign permissions."
              : ""
          }
        />

        {branches.length === 0 && (
          <NoBranchBanner message="Permissions assign karne ke liye pehle Office Location me ek branch add karein." />
        )}

        {/* BRANCH & ROLE CONTROL BAR */}
        <div className="card border-0 shadow-sm rounded-4 mb-3">
          <div className="card-body p-3 p-md-4">
            <div className="row g-3 align-items-end">
              <div className="col-12 col-lg-4">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="rounded-3 bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 40, height: 40 }}
                  >
                    <FiShield size={18} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("access_management", "Access Management")}
                    </h6>
                    <small className="text-muted d-block text-truncate">
                      {t("manage_role_based_access", "Manage page access for selected branch and role")}
                    </small>
                  </div>
                </div>
              </div>

              <div className="col-12 col-sm-6 col-lg-4">
                <label className="form-label small fw-semibold text-dark mb-1">
                  {t("branch", "Branch")} <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select rounded-3"
                  value={permissions.branchCode}
                  onChange={handleBranchChange}
                >
                  {branches.length === 0 ? (
                    <option value="">No Branch Found</option>
                  ) : (
                    branches.map((branch) => (
                      <option key={branch.id} value={branch.branchCode}>
                        {branch.branchName} ({branch.branchCode})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="col-12 col-sm-6 col-lg-4">
                <label className="form-label small fw-semibold text-dark mb-1">
                  {t("role", "Role")} <span className="text-danger">*</span>
                </label>
                <div className="d-flex gap-2 flex-wrap">
                  {ROLES.map((role) => {
                    const active = permissions.roleId === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleRoleChange(role.id)}
                        aria-pressed={active}
                        className={`btn btn-sm rounded-3 flex-fill fw-semibold py-2 ${
                          active
                            ? "btn-primary shadow-sm"
                            : "btn-outline-secondary"
                        }`}
                      >
                        {role.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN SPLIT PANELS */}
        <div className="row g-3">
          {/* LEFT: ASSIGN PERMISSION */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4 d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="rounded-3 bg-success bg-opacity-10 text-success d-inline-flex align-items-center justify-content-center"
                    style={{ width: 34, height: 34 }}
                  >
                    <FiPlusCircle size={17} />
                  </span>
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("Page Permission", "Assign Page Permission")}
                    </h6>
                    <small className="text-muted">Grant access to available app modules</small>
                  </div>
                </div>
                <span className="badge bg-light text-dark border rounded-pill">
                  {unassignedPages.length} Available
                </span>
              </div>

              <div className="card-body p-3 p-md-4 d-flex flex-column justify-content-between">
                <div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark mb-1">
                      {t("select_page", "Select Page")} <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select rounded-3"
                      style={{ minHeight: 44 }}
                      value={permissions.pageId || ""}
                      onChange={handlePageChange}
                      disabled={unassignedPages.length === 0}
                    >
                      <option value="">
                        {unassignedPages.length === 0
                          ? "-- All pages already assigned --"
                          : "-- Select Page --"}
                      </option>
                      {unassignedPages.map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.label || page.pageName || `Page ${page.id}`}
                          {page.path ? ` (${page.path})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {subscription && !subscription.hasActiveSubscription ? (
                    <div className="alert alert-danger border-0 rounded-3 d-flex align-items-start gap-2 mb-3 py-3 px-3">
                      <FiLock size={18} className="flex-shrink-0 mt-1" />
                      <div className="small">
                        <strong>Subscription Required!</strong>{" "}
                        {subscription.message || "Please subscribe to an active plan to assign page permissions."}{" "}
                        <Link to="/subscriptionPlanList" className="fw-bold text-danger text-decoration-underline">
                          View Plans
                        </Link>
                      </div>
                    </div>
                  ) : unassignedPages.length === 0 ? (
                    <div className="alert alert-success border-0 rounded-3 d-flex align-items-center gap-2 mb-3 py-3 px-3">
                      <FiCheckCircle size={18} className="flex-shrink-0" />
                      <div className="small">
                        <strong>All Plan Pages Assigned!</strong> Every page included in your current plan is already enabled for{" "}
                        <strong>{activeRoleName}</strong> in <strong>{activeBranchName}</strong>.
                      </div>
                    </div>
                  ) : selectedPage ? (
                    <div className="border rounded-4 p-3 mb-3 bg-light">
                      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <span className="text-uppercase text-muted fw-bold d-block" style={{ fontSize: "10px" }}>
                            Selected Page Preview
                          </span>
                          <div className="fw-bold fs-6 text-dark text-break mt-1">
                            {selectedPage.label || selectedPage.pageName || `Page ${selectedPage.id}`}
                          </div>
                          {selectedPage.path && (
                            <small className="text-muted d-block mt-1 text-break">
                              Route: <code>{selectedPage.path}</code>
                            </small>
                          )}
                        </div>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2">
                          ID #{selectedPage.id}
                        </span>
                      </div>
                      <div className="d-flex flex-wrap gap-1 pt-2 border-top">
                        {["View", "Create", "Edit", "Delete"].map((cap) => (
                          <span
                            key={cap}
                            className="badge bg-white text-secondary border fw-normal"
                            style={{ fontSize: "11px" }}
                          >
                            ✓ {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="row g-2 mb-4">
                    <div className="col-12 col-sm-6">
                      <div className="border rounded-3 p-2 px-3 bg-white">
                        <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                          Selected Branch
                        </small>
                        <div className="fw-semibold text-dark text-truncate">{activeBranchName}</div>
                      </div>
                    </div>
                    <div className="col-12 col-sm-6">
                      <div className="border rounded-3 p-2 px-3 bg-white">
                        <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                          Target Role
                        </small>
                        <div className="fw-semibold text-primary text-truncate">{activeRoleName}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary w-100 rounded-3 py-2 fw-semibold"
                  disabled={!hasActiveSub || !permissions.pageId || unassignedPages.length === 0}
                  onClick={handleAddPermission}
                >
                  {!hasActiveSub
                    ? "Active Subscription Required"
                    : unassignedPages.length === 0
                    ? t("All Plan Pages Assigned", "All Plan Pages Assigned")
                    : t("assign_permission", "Add Permission")}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: ASSIGNED PAGES */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-3 px-md-4">
                <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
                  <div>
                    <h6 className="mb-0 fw-bold text-dark">
                      {t("assigned_pages", "Assigned Pages")}
                      <span className="badge bg-primary-subtle text-primary rounded-pill ms-2">
                        {permittedPages.length}
                      </span>
                    </h6>
                    <small className="text-muted">
                      Active access for <strong>{activeRoleName}</strong> • {activeBranchName}
                    </small>
                  </div>

                  {permittedPages.length > 0 && (
                    <div className="input-group input-group-sm" style={{ maxWidth: 210 }}>
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <FiSearch size={14} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-start-0 bg-light"
                        placeholder="Filter assigned..."
                        value={assignedSearch}
                        onChange={(e) => setAssignedSearch(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="card-body p-0">
                {!permissions.branchCode ? (
                  <div className="text-center py-5 px-3">
                    <div className="mb-2 fw-semibold text-warning">
                      {branches.length === 0 ? "No Branch Available" : "Please select a branch"}
                    </div>
                    {branches.length === 0 && (
                      <div>
                        <small className="text-muted d-block mb-3">
                          Permissions set karne ke liye pehle branch add karein.
                        </small>
                        <Link to="/officeLocation" className="btn btn-sm btn-warning rounded-pill px-3 fw-semibold">
                          + Add Branch Now
                        </Link>
                      </div>
                    )}
                  </div>
                ) : filteredPermittedPages.length === 0 ? (
                  <div className="text-center py-5 px-3 text-muted">
                    <div className="fw-semibold mb-1">
                      {permittedPages.length === 0 ? "No permissions assigned" : "No matching pages found"}
                    </div>
                    <small>
                      {permittedPages.length === 0
                        ? "Select a page on the left and click Add Permission."
                        : "Try clearing your search filter."}
                    </small>
                  </div>
                ) : (
                  <div style={{ maxHeight: 460, overflowY: "auto" }}>
                    {filteredPermittedPages.map((item, idx) => {
                      const active = Number(item.pageId || item.id) === Number(permissions.pageId);
                      return (
                        <div
                          key={item.pagePermittedId || item.pageId || idx}
                          className={`p-3 border-bottom d-flex justify-content-between align-items-center gap-2 ${
                            active ? "bg-primary bg-opacity-10" : "bg-white"
                          }`}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="fw-semibold text-dark text-break">
                              {item.pageLabel || item.pageName || `Page ${item.pageId || item.id}`}
                            </div>
                            <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                              <span className="badge bg-light text-secondary border fw-normal">
                                Page ID: {item.pageId || item.id || "-"}
                              </span>
                              {subscription?.hasActiveSubscription &&
                                !allowedPageIdSet.has(Number(item.pageId || item.id)) && (
                                  <span className="badge bg-warning-subtle text-warning border border-warning-subtle fw-semibold">
                                    Not in current plan
                                  </span>
                                )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-pill px-3 d-inline-flex align-items-center gap-1 flex-shrink-0"
                            onClick={() => setRemoveTarget(item)}
                          >
                            <FiTrash2 size={13} />
                            <span>Remove</span>
                          </button>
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

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove Page Permission"
        message={`Remove "${removeTarget?.pageLabel || removeTarget?.pageName || "this page"}" from ${activeRoleName} in ${activeBranchName}?`}
        confirmText="Remove"
        cancelText="Cancel"
        type="danger"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={confirmRemovePermission}
      />
    </div>
  );
}
