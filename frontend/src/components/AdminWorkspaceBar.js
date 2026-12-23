import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FiMapPin, FiUsers, FiShield } from "react-icons/fi";
import { useTranslation } from "../i18n";

const NAV_TABS = [
  { to: "/officeLocation", labelKey: "Office Locations", defaultLabel: "Office Locations", icon: FiMapPin },
  { to: "/addSubUser", labelKey: "Sub Users", defaultLabel: "Sub Users", icon: FiUsers },
  { to: "/rolesPermission", labelKey: "Roles & Permissions", defaultLabel: "Roles & Permissions", icon: FiShield },
];

export function AdminWorkspaceBar({ stats = [] }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <div className="mb-3">
      {/* Quick Admin Module Tabs */}
      <div className="card border-0 shadow-sm rounded-4 mb-3">
        <div className="card-body p-2 p-sm-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap gap-2 w-100 w-lg-auto">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = pathname === tab.to;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center justify-content-center gap-2 fw-semibold flex-fill flex-sm-grow-0 ${
                    isActive
                      ? "btn-primary shadow-sm"
                      : "btn-light border text-secondary"
                  }`}
                >
                  <Icon size={15} />
                  <span className="text-nowrap">{t(tab.labelKey, tab.defaultLabel)}</span>
                </Link>
              );
            })}
          </div>
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2 d-none d-lg-inline-flex align-items-center">
            {t("Admin Workspace", "Admin Workspace")}
          </span>
        </div>
      </div>

      {/* Responsive KPI Strip */}
      {stats.length > 0 && (
        <div className="row g-2 g-md-3">
          {stats.map((stat) => {
            const StatIcon = stat.icon;
            return (
              <div key={stat.label} className="col-6 col-md-3">
                <div className="card border-0 shadow-sm rounded-4 h-100">
                  <div className="card-body p-3 d-flex align-items-center justify-content-between gap-2">
                    <div style={{ minWidth: 0 }}>
                      <div className="text-muted small fw-medium text-truncate">
                        {stat.label}
                      </div>
                      <div className={`fs-5 fw-bold mt-1 ${stat.valueClass || "text-dark"} text-truncate`}>
                        {stat.value}
                      </div>
                    </div>
                    {StatIcon && (
                      <div
                        className={`rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0 ${
                          stat.badgeClass || "bg-primary bg-opacity-10 text-primary"
                        }`}
                        style={{ width: 40, height: 40 }}
                      >
                        <StatIcon size={18} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function NoBranchBanner({ message }) {
  return (
    <div
      className="alert alert-warning border-0 shadow-sm rounded-4 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3"
      role="alert"
    >
      <div className="d-flex align-items-start align-items-sm-center gap-2">
        <span className="fs-5 lh-1">⚠</span>
        <div className="small">
          <strong>No Branch Found:</strong> {message}
        </div>
      </div>
      <Link to="/officeLocation" className="btn btn-warning btn-sm fw-bold rounded-pill px-3 text-nowrap">
        + Add Branch
      </Link>
    </div>
  );
}

export function SubscriptionQuotaBanner({ subscription, usageText, isBlocked, blockReason }) {
  if (!subscription) return null;

  const hasActive = Boolean(subscription.hasActiveSubscription);
  const expired = Boolean(subscription.expired);

  if (!hasActive) {
    return (
      <div
        className="alert alert-danger border-0 shadow-sm rounded-4 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3"
        role="alert"
      >
        <div className="d-flex align-items-start align-items-sm-center gap-2">
          <span className="fs-5 lh-1">🔒</span>
          <div className="small">
            <strong>{expired ? "Subscription Expired:" : "Active Subscription Required:"}</strong>{" "}
            {subscription.message || "Please subscribe to a plan to manage offices, users, and permissions."}
          </div>
        </div>
        <Link to="/subscriptionPlanList" className="btn btn-danger btn-sm fw-bold rounded-pill px-3 text-nowrap">
          View Plans
        </Link>
      </div>
    );
  }

  if (isBlocked) {
    return (
      <div
        className="alert alert-warning border-0 shadow-sm rounded-4 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3"
        role="alert"
      >
        <div className="d-flex flex-column gap-1">
          <div className="d-flex flex-wrap align-items-center gap-2 small">
            <span className="badge bg-warning text-dark rounded-pill px-2">
              {subscription.planName || "ACTIVE PLAN"}
            </span>
            {usageText && <span className="fw-semibold text-dark">{usageText}</span>}
          </div>
          {blockReason && <div className="small text-dark">{blockReason}</div>}
        </div>
        <Link to="/subscriptionPlanList" className="btn btn-warning btn-sm fw-bold rounded-pill px-3 text-nowrap">
          Upgrade Plan
        </Link>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm rounded-4 mb-3 bg-white">
      <div className="card-body py-2 px-3 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
        <div className="d-flex flex-wrap align-items-center gap-2 small">
          <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 fw-semibold">
            {subscription.planName || "ACTIVE"} Plan
          </span>
          {usageText && <span className="text-secondary fw-medium">{usageText}</span>}
          {subscription.expiryDate && (
            <span className="text-muted">• Valid till {subscription.expiryDate}</span>
          )}
        </div>
        <Link
          to="/subscriptionPlanList"
          className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold text-nowrap"
        >
          Manage Plan
        </Link>
      </div>
    </div>
  );
}
