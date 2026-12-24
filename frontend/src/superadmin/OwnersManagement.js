import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import SuperAdminLayout from "./SuperAdminLayout";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";
import { SUPPORTED_LANGUAGES } from "../i18n/languages";
import { useTranslation } from "../i18n";

const OwnersManagement = () => {
  const { t } = useTranslation();
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedOwnerId, setSelectedOwnerId] = useState(null);
  const [ownerDetail, setOwnerDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Multilingual states
  const [ownerLangSelect, setOwnerLangSelect] = useState("en");
  const [branchLangSelections, setBranchLangSelections] = useState({});
  const [langUpdating, setLangUpdating] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [languagesList, setLanguagesList] = useState([]);
  const [langModalLoading, setLangModalLoading] = useState(false);

  // Branch Cash Subscribe / Renewal states
  const [activePlans, setActivePlans] = useState([]);
  const [cashSubBranch, setCashSubBranch] = useState(null);
  const [cashPlanCode, setCashPlanCode] = useState("");
  const [cashReceiptNo, setCashReceiptNo] = useState("");
  const [cashRemarks, setCashRemarks] = useState("");
  const [cashSubmitting, setCashSubmitting] = useState(false);

  // Discount Coupons states
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [assignCouponId, setAssignCouponId] = useState("");
  const [assigningCoupon, setAssigningCoupon] = useState(false);
  const [cashCouponInput, setCashCouponInput] = useState("");
  const [cashCouponApplied, setCashCouponApplied] = useState(null);
  const [cashCouponError, setCashCouponError] = useState("");
  const [cashCouponApplying, setCashCouponApplying] = useState(false);

  // Quick Custom Service Offer modal states
  const [showCustomOfferModal, setShowCustomOfferModal] = useState(false);
  const [offerServiceName, setOfferServiceName] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [offerBranchCode, setOfferBranchCode] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerValidUntil, setOfferValidUntil] = useState("");
  const [offerSendEmail, setOfferSendEmail] = useState(true);
  const [offerSubmitting, setOfferSubmitting] = useState(false);

  useEffect(() => {
    fetchOwners();
    fetchActivePlans();
    fetchActiveCoupons();
  }, []);

  const fetchActiveCoupons = async () => {
    try {
      const res = await superadminApi.get("/coupons?active=true");
      const list = res?.data?.data?.coupons || [];
      setActiveCoupons(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to fetch active coupons:", err);
    }
  };

  const fetchActivePlans = async () => {
    try {
      const res = await superadminApi.get("/plans?status=true");
      const list = res?.data?.data || [];
      setActivePlans(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to fetch active plans:", err);
    }
  };

  const fetchOwners = async () => {
    setLoading(true);
    try {
      let url = "/owners";
      if (search) url += `?search=${encodeURIComponent(search)}`;
      const res = await superadminApi.get(url);
      setOwners(res?.data?.data || []);
    } catch (err) {
      console.error("Error fetching owners:", err);
      toast.error("Failed to load owners list.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOwners();
  };

  const handleViewOwner = async (ownerId) => {
    setSelectedOwnerId(ownerId);
    setDetailLoading(true);
    try {
      const res = await superadminApi.get(`/owners/${ownerId}`);
      const data = res?.data?.data || null;
      setOwnerDetail(data);

      if (data?.owner?.defaultLanguage) {
        setOwnerLangSelect(data.owner.defaultLanguage);
      } else {
        setOwnerLangSelect("en");
      }

      if (data?.branches && Array.isArray(data.branches)) {
        const branchMap = {};
        data.branches.forEach((b) => {
          branchMap[b.branchCode] = b.language || "en";
        });
        setBranchLangSelections(branchMap);
      }
    } catch (err) {
      console.error("Error loading owner details:", err);
      toast.error("Failed to load owner details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateOwnerDefaultLang = async () => {
    if (!selectedOwnerId || !ownerLangSelect) return;
    setLangUpdating(true);
    try {
      const res = await superadminApi.put(`/owners/${selectedOwnerId}/language`, {
        language: ownerLangSelect,
      });
      toast.success(res?.data?.message || "Owner default language updated.");
      setOwnerDetail((prev) => ({
        ...prev,
        owner: {
          ...prev.owner,
          defaultLanguage: ownerLangSelect,
          defaultLanguageName: res?.data?.data?.defaultLanguageName || ownerLangSelect,
        },
      }));
      setOwners((prev) =>
        prev.map((o) =>
          o.ownerId === selectedOwnerId
            ? {
                ...o,
                defaultLanguage: ownerLangSelect,
                defaultLanguageName: res?.data?.data?.defaultLanguageName || ownerLangSelect,
              }
            : o
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update owner language.");
    } finally {
      setLangUpdating(false);
    }
  };

  const handleUpdateBranchLang = async (branchCode) => {
    const newLang = branchLangSelections[branchCode];
    if (!branchCode || !newLang) return;
    setLangUpdating(true);
    try {
      const res = await superadminApi.put(`/branches/${branchCode}/language`, {
        language: newLang,
      });
      toast.success(res?.data?.message || "Branch language updated.");
      setOwnerDetail((prev) => ({
        ...prev,
        branches: prev.branches.map((b) =>
          b.branchCode === branchCode
            ? {
                ...b,
                language: newLang,
                languageName: res?.data?.data?.languageName || newLang,
              }
            : b
        ),
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update branch language.");
    } finally {
      setLangUpdating(false);
    }
  };

  const openCashSubscriptionModal = (branch = null) => {
    if (activePlans.length === 0) {
      fetchActivePlans();
    }
    if (activeCoupons.length === 0) {
      fetchActiveCoupons();
    }
    const defaultPlanCode =
      ownerDetail?.currentSubscription?.planCode ||
      ownerDetail?.latestSubscription?.planCode ||
      branch?.activeSubscription?.planCode ||
      branch?.latestSubscription?.planCode ||
      (activePlans[0] ? activePlans[0].subscriptionCode : "");
    setCashSubBranch(
      branch || {
        ownerLevel: true,
        activeSubscription: ownerDetail?.currentSubscription || null,
        queuedSubscription: ownerDetail?.queuedSubscription || null,
      }
    );
    setCashPlanCode(defaultPlanCode);
    setCashReceiptNo("");
    setCashRemarks("");
    setCashCouponInput("");
    setCashCouponApplied(null);
    setCashCouponError("");
  };

  const handleAssignCouponToOwner = async () => {
    if (!selectedOwnerId || !assignCouponId) {
      toast.warn("Please select a coupon to assign.");
      return;
    }
    setAssigningCoupon(true);
    try {
      const res = await superadminApi.post(`/coupons/${assignCouponId}/assignments`, {
        ownerIds: [selectedOwnerId],
        sendEmail: true,
      });
      toast.success(res?.data?.message || "Coupon assigned to owner.");
      setAssignCouponId("");
      await handleViewOwner(selectedOwnerId);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to assign coupon.");
    } finally {
      setAssigningCoupon(false);
    }
  };

  const handleRevokeOwnerCoupon = async (couponId) => {
    if (!selectedOwnerId) return;
    if (!window.confirm("Revoke this coupon from the owner?")) return;
    try {
      await superadminApi.delete(`/coupons/${couponId}/assignments/${selectedOwnerId}`);
      toast.success("Coupon revoked from owner.");
      await handleViewOwner(selectedOwnerId);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to revoke coupon.");
    }
  };

  const handleApplyCashCoupon = async () => {
    const code = cashCouponInput.trim().toUpperCase();
    if (!code) {
      setCashCouponError("Enter or select a coupon code.");
      return;
    }
    if (!selectedOwnerId || !cashPlanCode) {
      setCashCouponError("Select a subscription plan first.");
      return;
    }
    setCashCouponApplying(true);
    setCashCouponError("");
    try {
      const res = await superadminApi.post("/coupons/validate", {
        ownerId: selectedOwnerId,
        subscriptionCode: cashPlanCode,
        couponCode: code,
      });
      setCashCouponApplied(res?.data?.data || null);
      toast.success(res?.data?.message || "Coupon applied!");
    } catch (err) {
      setCashCouponApplied(null);
      const msg = err?.response?.data?.message || "Invalid or inapplicable coupon.";
      setCashCouponError(msg);
      toast.error(msg);
    } finally {
      setCashCouponApplying(false);
    }
  };

  const handleSubmitCashSubscription = async (e) => {
    e.preventDefault();
    if (!selectedOwnerId || !cashSubBranch || !cashPlanCode) {
      toast.error("Please select a subscription plan.");
      return;
    }
    setCashSubmitting(true);
    try {
      const cashUrl = cashSubBranch?.branchCode
        ? `/owners/${selectedOwnerId}/branches/${encodeURIComponent(cashSubBranch.branchCode)}/cash-subscription`
        : `/owners/${selectedOwnerId}/cash-subscription`;
      const res = await superadminApi.post(
        cashUrl,
        {
          subscriptionCode: cashPlanCode,
          cashReceiptNo: cashReceiptNo.trim() || null,
          remarks: cashRemarks.trim() || null,
          couponCode: cashCouponApplied?.couponCode || null,
        }
      );
      toast.success(res?.data?.message || "Cash subscription completed!");
      setCashSubBranch(null);
      setCashCouponApplied(null);
      setCashCouponInput("");
      await Promise.all([handleViewOwner(selectedOwnerId), fetchOwners()]);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to process cash subscription.");
    } finally {
      setCashSubmitting(false);
    }
  };

  const selectedCashPlan = activePlans.find((p) => p.subscriptionCode === cashPlanCode) || null;

  const openQuickCustomOfferModal = () => {
    setOfferServiceName("");
    setOfferAmount("");
    setOfferBranchCode("");
    setOfferDescription("");
    setOfferValidUntil("");
    setOfferSendEmail(true);
    setShowCustomOfferModal(true);
  };

  const handleSubmitQuickCustomOffer = async (e) => {
    e.preventDefault();
    if (!selectedOwnerId || !offerServiceName.trim() || !offerAmount || Number(offerAmount) <= 0) {
      toast.error("Please enter valid service name and amount.");
      return;
    }
    setOfferSubmitting(true);
    try {
      const res = await superadminApi.post("/custom-offers", {
        ownerId: selectedOwnerId,
        branchCode: offerBranchCode || null,
        serviceName: offerServiceName.trim(),
        amount: Number(offerAmount),
        description: offerDescription.trim() || null,
        validUntil: offerValidUntil || null,
        sendEmail: offerSendEmail,
      });
      toast.success(res?.data?.message || "Custom service offer sent to owner!");
      setShowCustomOfferModal(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to send custom offer.");
    } finally {
      setOfferSubmitting(false);
    }
  };

  const fetchLanguages = async () => {
    setLangModalLoading(true);
    try {
      const res = await superadminApi.get("/languages");
      if (res?.data?.data && Array.isArray(res.data.data)) {
        setLanguagesList(res.data.data);
      } else {
        setLanguagesList(SUPPORTED_LANGUAGES.map((l) => ({ ...l, languageCode: l.code, languageName: l.name, active: true, rtl: l.isRtl })));
      }
    } catch (e) {
      setLanguagesList(SUPPORTED_LANGUAGES.map((l) => ({ ...l, languageCode: l.code, languageName: l.name, active: true, rtl: l.isRtl })));
    } finally {
      setLangModalLoading(false);
    }
  };

  const handleToggleLangStatus = async (code, currentActive) => {
    try {
      const res = await superadminApi.patch(`/languages/${code}/status`, {
        active: !currentActive,
      });
      toast.success(res?.data?.message || "Language status updated.");
      fetchLanguages();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update language status.");
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <SuperAdminLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
            Owners & Child Users Directory
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            View all business owners, their staff/child accounts, and active subscription plans
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link
            to="/superadmin/languages"
            style={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              textDecoration: "none",
              borderRadius: "8px",
              padding: "0.5rem 1rem",
              fontSize: "0.85rem",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              boxShadow: "0 2px 4px rgba(37,99,235,0.2)",
            }}
          >
            <i className="fa fa-language" />
            <span>Manage Branch & Owner Languages</span>
          </Link>

          <button
            onClick={() => {
              fetchLanguages();
              setShowLangModal(true);
            }}
            style={{
              backgroundColor: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "0.5rem 1rem",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              boxShadow: "0 2px 4px rgba(5,150,105,0.2)",
            }}
          >
            <i className="fa fa-globe" />
            <span>13 Languages Status</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "10px",
          padding: "1rem",
          marginBottom: "1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: "0.5rem", flex: 1, flexWrap: "wrap", minWidth: 0, maxWidth: "480px" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <i
              className="fa fa-search"
              style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
            />
            <input
              type="text"
              placeholder="Search by owner name, email, mobile, or license key..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "0.45rem 0.75rem 0.45rem 2.25rem",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                fontSize: "0.85rem",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              padding: "0.45rem 1rem",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Search
          </button>
        </form>

        <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
          Total Registered Owners: <strong style={{ color: "#1e293b" }}>{owners.length}</strong>
        </div>
      </div>

      {/* Owners Table */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          overflow: "hidden",
        }}
      >
        <div className="table-responsive" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse", textAlign: "left", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "0.75rem 1rem" }}>Owner ID</th>
                <th style={{ padding: "0.75rem 1rem" }}>Owner Name</th>
                <th style={{ padding: "0.75rem 1rem" }}>Email</th>
                <th style={{ padding: "0.75rem 1rem" }}>Mobile</th>
                <th style={{ padding: "0.75rem 1rem" }}>Default Language</th>
                <th style={{ padding: "0.75rem 1rem" }}>Personal Language</th>
                <th style={{ padding: "0.75rem 1rem" }}>Account Status</th>
                <th style={{ padding: "0.75rem 1rem" }}>Current Plan</th>
                <th style={{ padding: "0.75rem 1rem" }}>Subscription Status</th>
                <th style={{ padding: "0.75rem 1rem" }}>Start Date</th>
                <th style={{ padding: "0.75rem 1rem" }}>Expiry Date</th>
                <th style={{ padding: "0.75rem 1rem" }}>Child Users</th>
                <th style={{ padding: "0.75rem 1rem" }}>Registered Date</th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center", padding: "2.5rem", color: "#64748b" }}>
                    <i className="fa fa-spinner fa-spin fa-2x" />
                    <p style={{ margin: "0.5rem 0 0" }}>Loading owners...</p>
                  </td>
                </tr>
              ) : owners.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center", padding: "2.5rem", color: "#94a3b8" }}>
                    No business owners found.
                  </td>
                </tr>
              ) : (
                owners.map((o) => (
                  <tr key={o.ownerId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "#64748b" }}>#{o.ownerId}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontWeight: 600, color: "#1e293b" }}>{o.ownerName}</div>
                      {o.softwareKey && (
                        <div style={{ fontSize: "0.75rem", color: "#64748b", fontFamily: "monospace" }}>
                          Key: {o.softwareKey}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#334155" }}>{o.email}</td>
                    <td style={{ padding: "0.75rem 1rem", color: "#334155" }}>{o.mobile}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          backgroundColor: "#e0e7ff",
                          color: "#3730a3",
                          padding: "0.2rem 0.55rem",
                          borderRadius: "12px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                        }}
                      >
                        {o.defaultLanguageName || o.defaultLanguage || "English"}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b", fontSize: "0.8rem" }}>
                      {o.personalLanguage ? (
                        <span
                          style={{
                            backgroundColor: "#fef3c7",
                            color: "#92400e",
                            padding: "0.2rem 0.55rem",
                            borderRadius: "12px",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                          }}
                        >
                          {o.personalLanguageName || o.personalLanguage}
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Same as Default</span>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.2rem 0.5rem",
                          borderRadius: "12px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          backgroundColor: o.accountStatus === "ACTIVE" ? "#dcfce7" : "#fee2e2",
                          color: o.accountStatus === "ACTIVE" ? "#15803d" : "#b91c1c",
                        }}
                      >
                        {o.accountStatus}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "#1e293b" }}>
                      {o.currentPlanName || "None"}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.2rem 0.5rem",
                          borderRadius: "12px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          backgroundColor:
                            o.subscriptionStatus === "ACTIVE"
                              ? "#dbeafe"
                              : o.subscriptionStatus === "QUEUED"
                              ? "#e0f2fe"
                              : "#f1f5f9",
                          color:
                            o.subscriptionStatus === "ACTIVE"
                              ? "#1d4ed8"
                              : o.subscriptionStatus === "QUEUED"
                              ? "#0284c7"
                              : "#64748b",
                        }}
                      >
                        {o.subscriptionStatus}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#475569" }}>{formatDate(o.subscriptionStartDate)}</td>
                    <td style={{ padding: "0.75rem 1rem", color: "#475569" }}>{formatDate(o.subscriptionExpiryDate)}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          backgroundColor: "#f1f5f9",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "12px",
                          fontWeight: 600,
                          color: "#334155",
                        }}
                      >
                        <i className="fa fa-users text-primary" style={{ marginRight: "0.3rem" }} />
                        {o.childUsersCount || 0}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b" }}>{formatDate(o.createdAt)}</td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        onClick={() => handleViewOwner(o.ownerId)}
                        style={{
                          backgroundColor: "#059669",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "0.35rem 0.65rem",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                          marginRight: "0.4rem",
                        }}
                        title="Change Language & View Branches"
                      >
                        <i className="fa fa-language" />
                        <span>Change Language</span>
                      </button>

                      <button
                        onClick={() => handleViewOwner(o.ownerId)}
                        style={{
                          backgroundColor: "#2563eb",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "0.35rem 0.75rem",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <i className="fa fa-eye" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Owner Detail Modal */}
      {selectedOwnerId && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "840px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                backgroundColor: "#ffffff",
                zIndex: 10,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: "#0f172a" }}>
                  Owner Profile & Tree Hierarchy
                </h3>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Owner ID #{selectedOwnerId}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <button
                  type="button"
                  onClick={openQuickCustomOfferModal}
                  style={{
                    backgroundColor: "#7c3aed",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.35rem 0.75rem",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <i className="fa fa-gift" />
                  <span>Send Custom Offer</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedOwnerId(null);
                    setOwnerDetail(null);
                    setCashSubBranch(null);
                    setShowCustomOfferModal(false);
                  }}
                  style={{ background: "none", border: "none", fontSize: "1.25rem", color: "#64748b", cursor: "pointer" }}
                >
                  &times;
                </button>
              </div>
            </div>

            <div style={{ padding: "1.5rem" }}>
              {detailLoading || !ownerDetail ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "#64748b" }}>
                  <i className="fa fa-spinner fa-spin fa-2x" />
                  <p style={{ margin: "0.5rem 0 0" }}>Loading owner profile & child users...</p>
                </div>
              ) : (
                <>
                  {/* Section 1: Owner Information */}
                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      borderRadius: "10px",
                      padding: "1.25rem",
                      border: "1px solid #e2e8f0",
                      marginBottom: "1.5rem",
                    }}
                  >
                    <h4 style={{ margin: "0 0 0.85rem", fontSize: "1rem", color: "#1e293b", fontWeight: 700 }}>
                      <i className="fa fa-user-circle text-primary" style={{ marginRight: "0.4rem" }} />
                      Owner Profile
                    </h4>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "0.75rem", fontSize: "0.85rem", overflowWrap: "anywhere" }}>
                      <div><strong>Full Name:</strong> {ownerDetail.owner?.name}</div>
                      <div><strong>Email:</strong> {ownerDetail.owner?.email}</div>
                      <div><strong>Mobile:</strong> {ownerDetail.owner?.mobile}</div>
                      <div><strong>Software Key:</strong> <code style={{ backgroundColor: "#e2e8f0", padding: "2px 4px", borderRadius: "3px" }}>{ownerDetail.owner?.softwareKey || "-"}</code></div>
                      <div><strong>Account Status:</strong> <span className={`badge ${ownerDetail.owner?.status === 'ACTIVE' ? 'bg-success' : 'bg-danger'}`}>{ownerDetail.owner?.status}</span></div>
                      <div><strong>Registered Date:</strong> {formatDate(ownerDetail.owner?.createdAt)}</div>
                      <div><strong>Branch Count:</strong> {ownerDetail.owner?.branchCount || 1}</div>
                      <div><strong>Total Child Users:</strong> {ownerDetail.childUsersCount || 0}</div>
                      <div>
                        <strong>Default Language:</strong>{" "}
                        <span className="badge bg-primary ms-1">
                          {ownerDetail.owner?.defaultLanguageName || ownerDetail.owner?.defaultLanguage || "English"}
                        </span>
                      </div>
                      <div>
                        <strong>Personal Language:</strong>{" "}
                        {ownerDetail.owner?.personalLanguage ? (
                          <span className="badge bg-warning text-dark ms-1">
                            {ownerDetail.owner?.personalLanguageName || ownerDetail.owner?.personalLanguage}
                          </span>
                        ) : (
                          <span className="text-muted ms-1" style={{ fontSize: "0.8rem", fontStyle: "italic" }}>
                            Same as Default
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Change Owner Default Language */}
                    <div style={{ marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px dashed #cbd5e1", display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                      <label style={{ fontWeight: 600, color: "#1e293b", fontSize: "0.85rem" }}>
                        Change Default Language:
                      </label>
                      <select
                        value={ownerLangSelect}
                        onChange={(e) => setOwnerLangSelect(e.target.value)}
                        style={{
                          padding: "0.35rem 0.6rem",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "0.85rem",
                          backgroundColor: "#ffffff",
                          minWidth: "160px",
                        }}
                      >
                        {SUPPORTED_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.name} ({l.nativeName}){l.isRtl ? " [RTL]" : ""}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleUpdateOwnerDefaultLang}
                        disabled={langUpdating || ownerLangSelect === ownerDetail.owner?.defaultLanguage}
                        style={{
                          backgroundColor: "#2563eb",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "0.35rem 0.85rem",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {langUpdating ? "Saving..." : "Save Default Language"}
                      </button>
                      {ownerDetail.owner?.personalLanguage && (
                        <span style={{ fontSize: "0.8rem", color: "#b45309", backgroundColor: "#fef3c7", padding: "2px 8px", borderRadius: "4px" }}>
                          Note: Owner has active personal language
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Section 2: Current Subscription Information */}
                  <div
                    style={{
                      backgroundColor: "#eff6ff",
                      borderRadius: "10px",
                      padding: "1.25rem",
                      border: "1px solid #bfdbfe",
                      marginBottom: "1.5rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
                      <h4 style={{ margin: 0, fontSize: "1rem", color: "#1e40af", fontWeight: 700 }}>
                        <i className="fa fa-shield" style={{ marginRight: "0.4rem" }} />
                        Current Active Subscription (Owner Level)
                      </h4>
                      <button
                        type="button"
                        disabled={Boolean(ownerDetail.queuedSubscription)}
                        onClick={() => openCashSubscriptionModal(null)}
                        style={{
                          backgroundColor: ownerDetail.queuedSubscription
                            ? "#94a3b8"
                            : ownerDetail.currentSubscription
                            ? "#d97706"
                            : "#059669",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "0.35rem 0.85rem",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          cursor: ownerDetail.queuedSubscription ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                        }}
                      >
                        <i className="fa fa-money" />
                        <span>
                          {ownerDetail.queuedSubscription
                            ? "Renewal Queued"
                            : ownerDetail.currentSubscription
                            ? "Renew (Cash)"
                            : "Subscribe (Cash)"}
                        </span>
                      </button>
                    </div>
                    {ownerDetail.currentSubscription ? (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "0.75rem", fontSize: "0.85rem", overflowWrap: "anywhere" }}>
                        <div><strong>Plan Name:</strong> {ownerDetail.currentSubscription.planName} ({ownerDetail.currentSubscription.planCode})</div>
                        <div><strong>Total Amount:</strong> ₹{ownerDetail.currentSubscription.amount}</div>
                        <div><strong>Duration:</strong> {ownerDetail.currentSubscription.duration} Months</div>
                        <div><strong>Status:</strong> <span className="badge bg-primary">{ownerDetail.currentSubscription.status}</span></div>
                        <div><strong>Start Date:</strong> {formatDate(ownerDetail.currentSubscription.startDate)}</div>
                        <div><strong>Expiry Date:</strong> {formatDate(ownerDetail.currentSubscription.expiryDate)}</div>
                        <div><strong>Razorpay Order ID:</strong> {ownerDetail.currentSubscription.orderId || "-"}</div>
                        <div><strong>Razorpay Payment ID:</strong> {ownerDetail.currentSubscription.paymentId || "-"}</div>
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                        No active subscription at the moment.
                      </p>
                    )}
                  </div>

                  {/* Section 2.5: Branches, Subscription (Cash) & Language Configuration */}
                  <div style={{ marginBottom: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                      <h4 style={{ margin: 0, fontSize: "1rem", color: "#1e293b", fontWeight: 700 }}>
                        <i className="fa fa-building text-primary" style={{ marginRight: "0.4rem" }} />
                        Owner Branches, Subscriptions (Cash) & Language ({(ownerDetail.branches || []).length})
                      </h4>
                    </div>

                    {(ownerDetail.branches || []).length === 0 ? (
                      <div style={{ padding: "1.25rem", textAlign: "center", backgroundColor: "#f8fafc", borderRadius: "8px", color: "#94a3b8" }}>
                        No branches configured for this owner yet.
                      </div>
                    ) : (
                      <div className="table-responsive" style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                        <table style={{ width: "100%", minWidth: "820px", borderCollapse: "collapse", fontSize: "0.825rem" }}>
                          <thead>
                            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Branch Name</th>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Code</th>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Status</th>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Branch Subscription</th>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Current Language</th>
                              <th style={{ padding: "0.6rem 0.75rem" }}>Change Branch Language</th>
                              <th style={{ padding: "0.6rem 0.75rem", textAlign: "right" }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ownerDetail.branches.map((b) => {
                              const activeSub = b.activeSubscription;
                              const queuedSub = b.queuedSubscription;
                              const isRenewal = Boolean(activeSub);
                              return (
                              <tr key={b.branchCode} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <td style={{ padding: "0.6rem 0.75rem" }}>
                                  <div style={{ fontWeight: 600 }}>{b.branchName}</div>
                                  <small style={{ color: "#64748b" }}>{b.city || "-"}</small>
                                </td>
                                <td style={{ padding: "0.6rem 0.75rem", color: "#64748b", fontFamily: "monospace" }}>{b.branchCode}</td>
                                <td style={{ padding: "0.6rem 0.75rem" }}>
                                  <span className={`badge ${b.status ? "bg-success" : "bg-danger"}`}>
                                    {b.status ? "ACTIVE" : "INACTIVE"}
                                  </span>
                                </td>
                                <td style={{ padding: "0.6rem 0.75rem" }}>
                                  {activeSub ? (
                                    <div>
                                      <span className="badge bg-primary me-1">{activeSub.planName}</span>
                                      <div style={{ fontSize: "0.72rem", color: "#475569", marginTop: "2px" }}>
                                        Exp: {formatDate(activeSub.expiryDate)}
                                      </div>
                                      {queuedSub && (
                                        <span className="badge bg-info text-dark mt-1" style={{ fontSize: "0.68rem" }}>
                                          Queued: {queuedSub.planName} ({formatDate(queuedSub.startDate)})
                                        </span>
                                      )}
                                    </div>
                                  ) : queuedSub ? (
                                    <div>
                                      <span className="badge bg-info text-dark">{queuedSub.planName} (QUEUED)</span>
                                      <div style={{ fontSize: "0.72rem", color: "#475569", marginTop: "2px" }}>
                                        Starts: {formatDate(queuedSub.startDate)}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="badge bg-secondary">
                                      {b.subscriptionStatus === "EXPIRED" ? "EXPIRED" : "NO PLAN"}
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: "0.6rem 0.75rem" }}>
                                  <span
                                    style={{
                                      backgroundColor: "#dbeafe",
                                      color: "#1d4ed8",
                                      padding: "0.2rem 0.5rem",
                                      borderRadius: "12px",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {b.languageName || b.language} {b.isRtl ? "[RTL]" : ""}
                                  </span>
                                </td>
                                <td style={{ padding: "0.6rem 0.75rem" }}>
                                  <select
                                    value={branchLangSelections[b.branchCode] || b.language || "en"}
                                    onChange={(e) =>
                                      setBranchLangSelections({
                                        ...branchLangSelections,
                                        [b.branchCode]: e.target.value,
                                      })
                                    }
                                    style={{
                                      padding: "0.25rem 0.5rem",
                                      borderRadius: "5px",
                                      border: "1px solid #cbd5e1",
                                      fontSize: "0.8rem",
                                      backgroundColor: "#ffffff",
                                    }}
                                  >
                                    {SUPPORTED_LANGUAGES.map((l) => (
                                      <option key={l.code} value={l.code}>
                                        {l.name} ({l.nativeName}){l.isRtl ? " [RTL]" : ""}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td style={{ padding: "0.6rem 0.75rem", textAlign: "right", whiteSpace: "nowrap" }}>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBranchLang(b.branchCode)}
                                    disabled={
                                      langUpdating ||
                                      (branchLangSelections[b.branchCode] || b.language) === b.language
                                    }
                                    style={{
                                      backgroundColor: "#2563eb",
                                      color: "#ffffff",
                                      border: "none",
                                      borderRadius: "5px",
                                      padding: "0.28rem 0.65rem",
                                      fontSize: "0.75rem",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      marginRight: "0.4rem",
                                    }}
                                  >
                                    Save Lang
                                  </button>

                                  <button
                                    type="button"
                                    disabled={Boolean(queuedSub)}
                                    onClick={() => openCashSubscriptionModal(b)}
                                    title={
                                      queuedSub
                                        ? "A renewal is already queued for this branch"
                                        : isRenewal
                                        ? "Pay cash to queue next renewal cycle"
                                        : "Pay cash to activate branch subscription"
                                    }
                                    style={{
                                      backgroundColor: queuedSub ? "#94a3b8" : isRenewal ? "#d97706" : "#059669",
                                      color: "#ffffff",
                                      border: "none",
                                      borderRadius: "5px",
                                      padding: "0.28rem 0.7rem",
                                      fontSize: "0.75rem",
                                      fontWeight: 600,
                                      cursor: queuedSub ? "not-allowed" : "pointer",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "0.3rem",
                                    }}
                                  >
                                    <i className="fa fa-money" />
                                    <span>
                                      {queuedSub ? "Renewal Queued" : isRenewal ? "Renew (Cash)" : "Subscribe (Cash)"}
                                    </span>
                                  </button>
                                </td>
                              </tr>
                            );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Section 2.6: Assigned Discount Coupons */}
                  <div
                    style={{
                      backgroundColor: "#faf5ff",
                      borderRadius: "10px",
                      padding: "1.1rem 1.25rem",
                      border: "1px solid #e9d5ff",
                      marginBottom: "1.5rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                      <h4 style={{ margin: 0, fontSize: "1rem", color: "#6b21a8", fontWeight: 700 }}>
                        <i className="fa fa-ticket" style={{ marginRight: "0.4rem" }} />
                        Assigned Discount Coupons ({(ownerDetail.assignedCoupons || []).length})
                      </h4>
                      <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                        <select
                          value={assignCouponId}
                          onChange={(e) => setAssignCouponId(e.target.value)}
                          style={{
                            padding: "0.3rem 0.6rem",
                            borderRadius: "6px",
                            border: "1px solid #d8b4fe",
                            fontSize: "0.8rem",
                            backgroundColor: "#ffffff",
                            minWidth: "210px",
                          }}
                        >
                          <option value="">-- Select Active Coupon --</option>
                          {activeCoupons.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.code} ({c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `₹${c.discountValue}`} OFF)
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAssignCouponToOwner}
                          disabled={assigningCoupon || !assignCouponId}
                          style={{
                            backgroundColor: "#7c3aed",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "6px",
                            padding: "0.32rem 0.75rem",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {assigningCoupon ? "Assigning..." : "Assign Coupon"}
                        </button>
                      </div>
                    </div>

                    {(ownerDetail.assignedCoupons || []).length === 0 ? (
                      <div style={{ fontSize: "0.82rem", color: "#6b7280" }}>
                        No coupons explicitly assigned to this owner yet.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
                        {ownerDetail.assignedCoupons.map((ac) => (
                          <div
                            key={ac.id}
                            style={{
                              backgroundColor: "#ffffff",
                              border: "1px solid #d8b4fe",
                              borderRadius: "8px",
                              padding: "0.5rem 0.75rem",
                              fontSize: "0.8rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.65rem",
                            }}
                          >
                            <div>
                              <code style={{ fontWeight: 700, color: "#6b21a8" }}>{ac.code}</code>
                              <span style={{ marginLeft: "0.4rem", color: "#059669", fontWeight: 600 }}>
                                {ac.discountType === "PERCENTAGE" ? `${ac.discountValue}% OFF` : `₹${ac.discountValue} OFF`}
                              </span>
                              <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                                Used: {ac.ownerUsedCount || 0} / {ac.maxUsesPerUser > 0 ? ac.maxUsesPerUser : "∞"}
                                {ac.validUntil ? ` • Exp: ${formatDate(ac.validUntil)}` : ""}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRevokeOwnerCoupon(ac.id)}
                              className="btn btn-outline-danger btn-sm py-0 px-2"
                              title="Revoke Coupon"
                            >
                              Revoke
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 3: Child Users Hierarchy */}
                  <div style={{ marginBottom: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                      <h4 style={{ margin: 0, fontSize: "1rem", color: "#1e293b", fontWeight: 700 }}>
                        <i className="fa fa-sitemap text-primary" style={{ marginRight: "0.4rem" }} />
                        Child Users Under Owner ({ownerDetail.childUsers?.length || 0})
                      </h4>
                    </div>

                    {(ownerDetail.childUsers || []).length === 0 ? (
                      <div style={{ padding: "1.5rem", textAlign: "center", backgroundColor: "#f8fafc", borderRadius: "8px", color: "#94a3b8" }}>
                        No child users added under this owner yet.
                      </div>
                    ) : (
                      <div className="table-responsive" style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                        <table style={{ width: "100%", minWidth: "750px", borderCollapse: "collapse", fontSize: "0.825rem" }}>
                          <thead>
                            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                              <th style={{ padding: "0.5rem 0.75rem" }}>User ID</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Name</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Email</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Mobile</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Role</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Branch</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Status</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Created Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ownerDetail.childUsers.map((c) => (
                              <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <td style={{ padding: "0.5rem 0.75rem", color: "#64748b" }}>#{c.id}</td>
                                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600 }}>{c.name}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>{c.email}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>{c.mobile}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>
                                  <span style={{ backgroundColor: "#f1f5f9", padding: "2px 6px", borderRadius: "4px" }}>
                                    {c.role || "User"}
                                  </span>
                                </td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>{c.branchCode || "-"}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>
                                  <span className={`badge ${c.status === 'ACTIVE' ? 'bg-success' : 'bg-danger'}`}>
                                    {c.status}
                                  </span>
                                </td>
                                <td style={{ padding: "0.5rem 0.75rem", color: "#64748b" }}>{formatDate(c.createdAt)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Section 4: Complete Subscription History */}
                  <div>
                    <h4 style={{ margin: "0 0 0.75rem", fontSize: "1rem", color: "#1e293b", fontWeight: 700 }}>
                      <i className="fa fa-history text-primary" style={{ marginRight: "0.4rem" }} />
                      Subscription & Renewal History
                    </h4>
                    {(ownerDetail.subscriptionHistory || []).length === 0 ? (
                      <p style={{ color: "#94a3b8", fontSize: "0.85rem" }}>No subscription history.</p>
                    ) : (
                      <div className="table-responsive" style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                        <table style={{ width: "100%", minWidth: "750px", borderCollapse: "collapse", fontSize: "0.825rem" }}>
                          <thead>
                            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Sub ID</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Plan Name</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Amount</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Start Date</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Expiry Date</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Status</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Razorpay Order ID</th>
                              <th style={{ padding: "0.5rem 0.75rem" }}>Payment ID</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ownerDetail.subscriptionHistory.map((sh) => (
                              <tr key={sh.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <td style={{ padding: "0.5rem 0.75rem" }}>#{sh.id}</td>
                                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600 }}>
                                  {sh.planName}
                                  {sh.couponCode && (
                                    <div style={{ fontSize: "0.72rem", color: "#059669", fontWeight: 600 }}>
                                      Coupon: {sh.couponCode} (-₹{sh.discountAmount || 0})
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600 }}>₹{sh.amount}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>{formatDate(sh.startDate)}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>{formatDate(sh.expiryDate)}</td>
                                <td style={{ padding: "0.5rem 0.75rem" }}>
                                  <span
                                    className={`badge ${
                                      sh.status === 'ACTIVE'
                                        ? 'bg-primary'
                                        : sh.status === 'QUEUED'
                                        ? 'bg-info'
                                        : 'bg-secondary'
                                    }`}
                                  >
                                    {sh.status}
                                  </span>
                                </td>
                                <td style={{ padding: "0.5rem 0.75rem", fontFamily: "monospace" }}>{sh.orderId || "-"}</td>
                                <td style={{ padding: "0.5rem 0.75rem", fontFamily: "monospace" }}>{sh.paymentId || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Branch Cash Subscription / Renewal Modal */}
      {cashSubBranch && selectedOwnerId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1150,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "500px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                color: "#ffffff",
                padding: "1rem 1.25rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h5 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>
                  {cashSubBranch.activeSubscription
                    ? "Owner Cash Renewal"
                    : "Owner Cash Subscription"}
                </h5>
                <small style={{ opacity: 0.9 }}>
                  {ownerDetail?.owner?.name || `Owner #${selectedOwnerId}`} (ID: #{selectedOwnerId})
                  {cashSubBranch.branchCode ? ` · ${cashSubBranch.branchCode}` : ""}
                </small>
              </div>
              <button
                type="button"
                disabled={cashSubmitting}
                onClick={() => setCashSubBranch(null)}
                style={{ background: "none", border: "none", color: "#ffffff", fontSize: "1.35rem", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitCashSubscription} style={{ padding: "1.25rem" }}>
              {cashSubBranch.activeSubscription && (
                <div
                  style={{
                    backgroundColor: "#fffbeb",
                    border: "1px solid #fde68a",
                    color: "#92400e",
                    borderRadius: "8px",
                    padding: "0.65rem 0.85rem",
                    fontSize: "0.8rem",
                    marginBottom: "1rem",
                  }}
                >
                  <strong>Active Plan:</strong> {cashSubBranch.activeSubscription.planName} (valid until{" "}
                  {formatDate(cashSubBranch.activeSubscription.expiryDate)}). This cash payment will{" "}
                  <strong>queue the renewal</strong> to start automatically after the current expiry.
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">
                  Select Subscription Plan <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select form-select-sm"
                  value={cashPlanCode}
                  onChange={(e) => {
                    setCashPlanCode(e.target.value);
                    setCashCouponApplied(null);
                    setCashCouponError("");
                  }}
                  required
                >
                  <option value="">-- Choose Active Plan --</option>
                  {activePlans.map((p) => (
                    <option key={p.id || p.subscriptionCode} value={p.subscriptionCode}>
                      {p.subscriptionName || p.subscriptionCode} ({p.month} Mo) — ₹{Number(p.totalAmount || 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">Discount Coupon (Optional)</label>
                <div className="d-flex gap-2">
                  <input
                    type="text"
                    className="form-control form-control-sm text-uppercase"
                    value={cashCouponInput}
                    onChange={(e) => {
                      setCashCouponInput(e.target.value.toUpperCase());
                      if (cashCouponApplied) setCashCouponApplied(null);
                      if (cashCouponError) setCashCouponError("");
                    }}
                    placeholder="Enter coupon code"
                    list="superadmin-cash-coupons"
                  />
                  <datalist id="superadmin-cash-coupons">
                    {activeCoupons.map((c) => (
                      <option key={c.id} value={c.code}>
                        {c.code} - {c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `₹${c.discountValue}`} OFF
                      </option>
                    ))}
                  </datalist>
                  {cashCouponApplied ? (
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => {
                        setCashCouponApplied(null);
                        setCashCouponInput("");
                        setCashCouponError("");
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={cashCouponApplying || !cashCouponInput.trim() || !cashPlanCode}
                      onClick={handleApplyCashCoupon}
                    >
                      {cashCouponApplying ? "..." : "Apply"}
                    </button>
                  )}
                </div>
                {cashCouponError && (
                  <div className="text-danger small mt-1">{cashCouponError}</div>
                )}
              </div>

              {selectedCashPlan && (
                <div
                  style={{
                    backgroundColor: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    padding: "0.75rem 0.9rem",
                    marginBottom: "0.9rem",
                    fontSize: "0.82rem",
                  }}
                >
                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Plan Duration:</span>
                    <strong>{selectedCashPlan.month || 1} Month(s) ({selectedCashPlan.subscriptionType || "STANDARD"})</strong>
                  </div>
                  <div className="d-flex justify-content-between mt-1">
                    <span className="text-muted">Base + GST:</span>
                    <span>
                      ₹{Number((selectedCashPlan.amountPerMonth || 0) * (selectedCashPlan.month || 1)).toFixed(2)} + ₹
                      {Number(selectedCashPlan.gst || 0).toFixed(2)}
                    </span>
                  </div>
                  {cashCouponApplied && (
                    <div className="d-flex justify-content-between mt-1 text-primary fw-semibold">
                      <span>Coupon ({cashCouponApplied.couponCode}):</span>
                      <span>-₹{Number(cashCouponApplied.discountAmount || 0).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between mt-1 pt-1 border-top">
                    <strong className="text-success">Cash Amount to Collect:</strong>
                    <strong className="text-success fs-6">
                      ₹{Number(cashCouponApplied ? cashCouponApplied.finalAmount : (selectedCashPlan.totalAmount || 0)).toFixed(2)}
                    </strong>
                  </div>
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">Cash Receipt / Reference No. (Optional)</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  maxLength={80}
                  value={cashReceiptNo}
                  onChange={(e) => setCashReceiptNo(e.target.value)}
                  placeholder="Auto-generated if left blank (e.g. CASH-RCPT-101)"
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">Remarks / Collection Notes (Optional)</label>
                <textarea
                  className="form-control form-control-sm"
                  rows={2}
                  maxLength={400}
                  value={cashRemarks}
                  onChange={(e) => setCashRemarks(e.target.value)}
                  placeholder="Collected in cash by SuperAdmin..."
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border btn-sm px-3"
                  disabled={cashSubmitting}
                  onClick={() => setCashSubBranch(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success btn-sm px-3 fw-semibold"
                  disabled={cashSubmitting || !cashPlanCode}
                >
                  {cashSubmitting
                    ? "Processing..."
                    : cashSubBranch.activeSubscription
                    ? "Confirm Cash Renewal"
                    : "Confirm Cash Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Custom Service Offer Modal */}
      {showCustomOfferModal && selectedOwnerId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1160,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
                color: "#ffffff",
                padding: "1rem 1.25rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h5 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>
                  Send Custom Service Offer
                </h5>
                <small style={{ opacity: 0.9 }}>
                  To: {ownerDetail?.owner?.name || `Owner #${selectedOwnerId}`}
                </small>
              </div>
              <button
                type="button"
                disabled={offerSubmitting}
                onClick={() => setShowCustomOfferModal(false)}
                style={{ background: "none", border: "none", color: "#ffffff", fontSize: "1.35rem", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitQuickCustomOffer} style={{ padding: "1.25rem" }}>
              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">
                  Service Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={offerServiceName}
                  onChange={(e) => setOfferServiceName(e.target.value)}
                  placeholder="e.g. Custom Setup / Data Migration"
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">
                  Amount (₹) <span className="text-danger">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="form-control form-control-sm"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="e.g. 1000"
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">
                  Target Branch (Optional)
                </label>
                <select
                  className="form-select form-select-sm"
                  value={offerBranchCode}
                  onChange={(e) => setOfferBranchCode(e.target.value)}
                >
                  <option value="">All / Any Branch</option>
                  {(ownerDetail?.branches || []).map((b) => (
                    <option key={b.branchCode} value={b.branchCode}>
                      {b.branchCode} - {b.branchName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">Description / Notes (Optional)</label>
                <textarea
                  className="form-control form-control-sm"
                  rows={2}
                  value={offerDescription}
                  onChange={(e) => setOfferDescription(e.target.value)}
                  placeholder="Optional details shown to owner..."
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold mb-1">Valid Until (Optional)</label>
                <input
                  type="datetime-local"
                  className="form-control form-control-sm"
                  value={offerValidUntil}
                  onChange={(e) => setOfferValidUntil(e.target.value)}
                />
              </div>

              <label className="form-check-label d-inline-flex align-items-center gap-2 small mb-3" style={{ cursor: "pointer" }}>
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={offerSendEmail}
                  onChange={(e) => setOfferSendEmail(e.target.checked)}
                />
                <span>Send Email Notification to Owner</span>
              </label>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border btn-sm px-3"
                  disabled={offerSubmitting}
                  onClick={() => setShowCustomOfferModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm px-3 fw-semibold"
                  disabled={offerSubmitting}
                >
                  {offerSubmitting ? "Sending..." : "Send Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Languages Master Modal (Section 25) */}
      {showLangModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "720px",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                backgroundColor: "#ffffff",
                zIndex: 10,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: "#0f172a" }}>
                  <i className="fa fa-language text-success" style={{ marginRight: "0.5rem" }} />
                  Supported 13 Multilingual Languages
                </h3>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Manage and toggle active/inactive status across the application
                </span>
              </div>
              <button
                onClick={() => setShowLangModal(false)}
                style={{ background: "none", border: "none", fontSize: "1.25rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: "1.25rem 1.5rem" }}>
              {langModalLoading ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                  <i className="fa fa-spinner fa-spin fa-2x" />
                  <p style={{ margin: "0.5rem 0 0" }}>Loading languages...</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                        <th style={{ padding: "0.6rem 0.75rem" }}>Code</th>
                        <th style={{ padding: "0.6rem 0.75rem" }}>Language Name</th>
                        <th style={{ padding: "0.6rem 0.75rem" }}>Native Name</th>
                        <th style={{ padding: "0.6rem 0.75rem" }}>Direction</th>
                        <th style={{ padding: "0.6rem 0.75rem" }}>Status</th>
                        <th style={{ padding: "0.6rem 0.75rem", textAlign: "right" }}>Toggle Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(languagesList.length > 0 ? languagesList : SUPPORTED_LANGUAGES).map((l) => {
                        const code = l.languageCode || l.code;
                        const name = l.languageName || l.name;
                        const native = l.nativeName || name;
                        const isRtl = l.rtl !== undefined ? l.rtl : l.isRtl;
                        const isActive = l.active !== undefined ? l.active : true;

                        return (
                          <tr key={code} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "0.6rem 0.75rem", fontFamily: "monospace", fontWeight: 700, color: "#2563eb" }}>
                              {code}
                            </td>
                            <td style={{ padding: "0.6rem 0.75rem", fontWeight: 600, color: "#1e293b" }}>
                              {name}
                            </td>
                            <td style={{ padding: "0.6rem 0.75rem", fontSize: "0.95rem" }}>
                              {native}
                            </td>
                            <td style={{ padding: "0.6rem 0.75rem" }}>
                              <span style={{ fontSize: "0.75rem", padding: "2px 6px", borderRadius: "4px", backgroundColor: isRtl ? "#fef3c7" : "#f1f5f9", color: isRtl ? "#b45309" : "#64748b", fontWeight: 600 }}>
                                {isRtl ? "RTL (Right to Left)" : "LTR"}
                              </span>
                            </td>
                            <td style={{ padding: "0.6rem 0.75rem" }}>
                              <span
                                style={{
                                  padding: "0.2rem 0.5rem",
                                  borderRadius: "12px",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  backgroundColor: isActive ? "#dcfce7" : "#fee2e2",
                                  color: isActive ? "#15803d" : "#b91c1c",
                                }}
                              >
                                {isActive ? "ACTIVE" : "INACTIVE"}
                              </span>
                            </td>
                            <td style={{ padding: "0.6rem 0.75rem", textAlign: "right" }}>
                              <button
                                type="button"
                                onClick={() => handleToggleLangStatus(code, isActive)}
                                style={{
                                  backgroundColor: isActive ? "#ef4444" : "#10b981",
                                  color: "#ffffff",
                                  border: "none",
                                  borderRadius: "5px",
                                  padding: "0.25rem 0.65rem",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                {isActive ? "Deactivate" : "Activate"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default OwnersManagement;
