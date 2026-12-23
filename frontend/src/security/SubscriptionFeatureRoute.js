import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Cookies from "js-cookie";
import { FiLock } from "react-icons/fi";
import Header from "../components/Header";
import { ENDPOINT } from "../redux/config";

export default function SubscriptionFeatureRoute({
  feature,
  featureLabel,
  requiredPlanHint,
  children,
}) {
  const [status, setStatus] = useState("checking"); // "checking" | "allowed" | "denied"
  const [planName, setPlanName] = useState(null);
  const [denyMessage, setDenyMessage] = useState("");

  useEffect(() => {
    let active = true;
    const ownerId = parseInt(Cookies.get("secretCode"), 10);
    const token = Cookies.get("token");

    if (!ownerId) {
      setStatus("denied");
      setDenyMessage("Active subscription required to access this feature.");
      return;
    }

    setStatus("checking");
    axios
      .post(
        ENDPOINT.SUBSCRIPTION_ELIGIBILITY,
        { ownerId },
        {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      )
      .then((res) => {
        if (!active) return;
        const d = res?.data?.data || {};
        const hasActive = Boolean(d.hasActiveSubscription);
        const allowed = hasActive && Boolean(d[feature]);
        Cookies.set("multipleBranch", String(hasActive && Boolean(d.multipleBranch)), { expires: 1 });
        Cookies.set("allowLowStockAlert", String(hasActive && Boolean(d.allowLowStockAlert)), { expires: 1 });
        setPlanName(d.currentPlanName || null);

        if (allowed) {
          setStatus("allowed");
        } else {
          if (!hasActive) {
            setDenyMessage(d.message || "No active subscription plan found. Please subscribe to a plan first.");
          } else {
            setDenyMessage(
              `${featureLabel} is not included in your current${d.currentPlanName ? ` ${d.currentPlanName}` : ""} plan. Please upgrade to ${requiredPlanHint} plan.`
            );
          }
          setStatus("denied");
        }
      })
      .catch(() => {
        if (!active) return;
        setDenyMessage(`Unable to verify subscription access for ${featureLabel}. Please try again or upgrade your plan.`);
        setStatus("denied");
      });

    return () => {
      active = false;
    };
  }, [feature, featureLabel, requiredPlanHint]);

  if (status === "checking") {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: "60vh" }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Checking subscription access...</span>
        </div>
      </div>
    );
  }

  if (status === "allowed") {
    return children;
  }

  return (
    <div className="bg-light page-scroll container-fluid px-2 px-sm-3 px-md-4 py-3 min-vh-100">
      <Header
        title={featureLabel}
        subTitle="Subscription access required"
        dashboard="3"
      />
      <div className="row justify-content-center mt-4">
        <div className="col-12 col-md-8 col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 text-center p-4 p-md-5">
            <div
              className="rounded-circle bg-warning bg-opacity-10 text-warning d-inline-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: 64, height: 64 }}
            >
              <FiLock size={28} />
            </div>
            <h4 className="fw-bold text-dark mb-2">{featureLabel} Locked</h4>
            {planName && (
              <div className="mb-2">
                <span className="badge bg-secondary-subtle text-secondary rounded-pill px-3 py-1">
                  Current Plan: {planName}
                </span>
              </div>
            )}
            <p className="text-muted mb-4">{denyMessage}</p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link to="/subscriptionPlanList" className="btn btn-primary rounded-pill px-4 fw-semibold">
                Upgrade Plan
              </Link>
              <Link to="/dashboard" className="btn btn-outline-secondary rounded-pill px-4 fw-semibold">
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
