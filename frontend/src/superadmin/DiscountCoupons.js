import React, { useState, useEffect } from "react";
import SuperAdminLayout from "./SuperAdminLayout";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";

const DiscountCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [stats, setStats] = useState({
    totalCoupons: 0,
    activeCoupons: 0,
    totalRedemptions: 0,
    totalDiscountGiven: 0,
  });
  const [plans, setPlans] = useState([]);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, ACTIVE, INACTIVE
  const [modeFilter, setModeFilter] = useState("ALL_MODES"); // ALL_MODES, ALL, ASSIGNED

  // Create / Edit Modal
  const initialForm = {
    id: 0,
    code: "",
    title: "",
    description: "",
    discountType: "PERCENTAGE",
    discountValue: 10,
    maxDiscountAmount: "",
    minOrderAmount: 0,
    applicablePlanCodes: [],
    assignmentMode: "ALL",
    maxTotalUses: "",
    maxUsesPerUser: 1,
    validFrom: "",
    validUntil: "",
    active: true,
  };
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  // Assign Users Modal
  const [assignCoupon, setAssignCoupon] = useState(null);
  const [ownerSearch, setOwnerSearch] = useState("");
  const [selectedOwnerIds, setSelectedOwnerIds] = useState([]);
  const [assignRemarks, setAssignRemarks] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [currentAssignments, setCurrentAssignments] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignSubmitting, setAssignSubmitting] = useState(false);

  // Details & Redemptions Modal
  const [detailCoupon, setDetailCoupon] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState("assignments"); // assignments | redemptions

  useEffect(() => {
    fetchCoupons();
  }, [statusFilter, modeFilter]);

  useEffect(() => {
    fetchPlans();
    fetchOwners();
  }, []);

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      let url = "/coupons?";
      if (statusFilter === "ACTIVE") url += "active=true&";
      if (statusFilter === "INACTIVE") url += "active=false&";
      if (modeFilter !== "ALL_MODES") url += `assignmentMode=${encodeURIComponent(modeFilter)}&`;
      if (search.trim()) url += `search=${encodeURIComponent(search.trim())}&`;

      const res = await superadminApi.get(url);
      const data = res?.data?.data || {};
      setCoupons(data.coupons || []);
      setStats(
        data.stats || {
          totalCoupons: 0,
          activeCoupons: 0,
          totalRedemptions: 0,
          totalDiscountGiven: 0,
        }
      );
    } catch (err) {
      console.error("Error fetching coupons:", err);
      toast.error("Failed to load discount coupons.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await superadminApi.get("/plans");
      setPlans(res?.data?.data || []);
    } catch (err) {
      console.error("Error loading plans:", err);
    }
  };

  const fetchOwners = async () => {
    try {
      const res = await superadminApi.get("/owners");
      setOwners(res?.data?.data || []);
    } catch (err) {
      console.error("Error loading owners:", err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCoupons();
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, code: `QUNICAPP-${suffix}` }));
  };

  const toInputDateTime = (dt) => {
    if (!dt) return "";
    return String(dt).slice(0, 16);
  };

  const handleOpenCreate = () => {
    setIsEditing(false);
    setFormData(initialForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setIsEditing(true);
    const planCodesArr = c.applicablePlanCodes
      ? String(c.applicablePlanCodes)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      : [];
    setFormData({
      id: c.id,
      code: c.code || "",
      title: c.title || "",
      description: c.description || "",
      discountType: c.discountType || "PERCENTAGE",
      discountValue: c.discountValue ?? 10,
      maxDiscountAmount: c.maxDiscountAmount ?? "",
      minOrderAmount: c.minOrderAmount ?? 0,
      applicablePlanCodes: planCodesArr,
      assignmentMode: c.assignmentMode || "ALL",
      maxTotalUses: c.maxTotalUses ?? "",
      maxUsesPerUser: c.maxUsesPerUser ?? 1,
      validFrom: toInputDateTime(c.validFrom),
      validUntil: toInputDateTime(c.validUntil),
      active: c.active ?? true,
    });
    setModalOpen(true);
  };

  const togglePlanSelection = (planCode) => {
    setFormData((prev) => {
      const exists = prev.applicablePlanCodes.includes(planCode);
      return {
        ...prev,
        applicablePlanCodes: exists
          ? prev.applicablePlanCodes.filter((p) => p !== planCode)
          : [...prev.applicablePlanCodes, planCode],
      };
    });
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      toast.error("Coupon code is required.");
      return;
    }
    if (!formData.discountValue || Number(formData.discountValue) <= 0) {
      toast.error("Discount value must be greater than 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        maxDiscountAmount:
          formData.discountType === "PERCENTAGE" && formData.maxDiscountAmount !== ""
            ? Number(formData.maxDiscountAmount)
            : null,
        minOrderAmount: formData.minOrderAmount !== "" ? Number(formData.minOrderAmount) : 0,
        applicablePlanCodes: formData.applicablePlanCodes,
        assignmentMode: formData.assignmentMode,
        maxTotalUses: formData.maxTotalUses !== "" ? Number(formData.maxTotalUses) : null,
        maxUsesPerUser: formData.maxUsesPerUser !== "" ? Number(formData.maxUsesPerUser) : 0,
        validFrom: formData.validFrom || null,
        validUntil: formData.validUntil || null,
        active: formData.active,
      };

      if (isEditing) {
        const res = await superadminApi.put(`/coupons/${formData.id}`, payload);
        toast.success(res?.data?.message || "Coupon updated successfully.");
      } else {
        const res = await superadminApi.post("/coupons", payload);
        toast.success(res?.data?.message || "Coupon created successfully.");
      }
      setModalOpen(false);
      fetchCoupons();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (c) => {
    const nextActive = !c.active;
    try {
      const res = await superadminApi.patch(`/coupons/${c.id}/status`, { active: nextActive });
      toast.success(res?.data?.message || `Coupon ${nextActive ? "activated" : "deactivated"}.`);
      fetchCoupons();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    }
  };

  const handleDeleteCoupon = async (c) => {
    if (!window.confirm(`Delete coupon '${c.code}'? This cannot be undone.`)) return;
    try {
      const res = await superadminApi.delete(`/coupons/${c.id}`);
      toast.success(res?.data?.message || "Coupon deleted.");
      fetchCoupons();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete coupon.");
    }
  };

  const openAssignModal = async (c) => {
    setAssignCoupon(c);
    setOwnerSearch("");
    setSelectedOwnerIds([]);
    setAssignRemarks("");
    setSendEmail(true);
    setAssignLoading(true);
    if (owners.length === 0) {
      fetchOwners();
    }
    try {
      const res = await superadminApi.get(`/coupons/${c.id}/assignments`);
      setCurrentAssignments(res?.data?.data || []);
    } catch (err) {
      setCurrentAssignments([]);
      toast.error("Failed to load current assignments.");
    } finally {
      setAssignLoading(false);
    }
  };

  const handleToggleOwnerCheck = (ownerId) => {
    setSelectedOwnerIds((prev) =>
      prev.includes(ownerId) ? prev.filter((id) => id !== ownerId) : [...prev, ownerId]
    );
  };

  const filteredOwners = owners.filter((o) => {
    if (!ownerSearch.trim()) return true;
    const q = ownerSearch.trim().toLowerCase();
    return (
      (o.ownerName || "").toLowerCase().includes(q) ||
      (o.email || "").toLowerCase().includes(q) ||
      (o.mobile || "").toLowerCase().includes(q) ||
      String(o.ownerId).includes(q)
    );
  });

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignCoupon || selectedOwnerIds.length === 0) {
      toast.warn("Please select at least one owner.");
      return;
    }
    setAssignSubmitting(true);
    try {
      const res = await superadminApi.post(`/coupons/${assignCoupon.id}/assignments`, {
        ownerIds: selectedOwnerIds,
        remarks: assignRemarks.trim() || null,
        sendEmail,
      });
      toast.success(res?.data?.message || "Coupon assigned successfully.");
      setCurrentAssignments(res?.data?.data?.assignments || []);
      setSelectedOwnerIds([]);
      setAssignRemarks("");
      fetchCoupons();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to assign coupon.");
    } finally {
      setAssignSubmitting(false);
    }
  };

  const handleRevokeAssignment = async (couponId, ownerId, fromDetailModal = false) => {
    if (!window.confirm("Revoke this coupon assignment from the owner?")) return;
    try {
      await superadminApi.delete(`/coupons/${couponId}/assignments/${ownerId}`);
      toast.success("Assignment revoked.");
      if (fromDetailModal && detailCoupon) {
        openDetailModal(detailCoupon);
      } else if (assignCoupon) {
        const res = await superadminApi.get(`/coupons/${couponId}/assignments`);
        setCurrentAssignments(res?.data?.data || []);
      }
      fetchCoupons();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to revoke assignment.");
    }
  };

  const openDetailModal = async (c) => {
    setDetailCoupon(c);
    setDetailTab("assignments");
    setDetailLoading(true);
    try {
      const res = await superadminApi.get(`/coupons/${c.id}`);
      setDetailCoupon(res?.data?.data || c);
    } catch (err) {
      toast.error("Failed to load coupon details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const formatDate = (d) => {
    if (!d) return "-";
    try {
      return new Date(d).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return d;
    }
  };

  const formatCurrency = (amt) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amt || 0);

  return (
    <SuperAdminLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
            Subscription Discount Coupons
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Create promo codes, assign exclusive coupons to business owners, and track redemptions
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          style={{
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            padding: "0.55rem 1.1rem",
            fontWeight: 600,
            fontSize: "0.88rem",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
            boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
          }}
        >
          <i className="fa fa-plus" />
          <span>Create Coupon</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #2563eb" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>TOTAL COUPONS</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
            {stats.totalCoupons || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>All configured discount codes</div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #10b981" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#059669" }}>ACTIVE COUPONS</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#059669", marginTop: "0.2rem" }}>
            {stats.activeCoupons || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Currently redeemable</div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #8b5cf6" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#7c3aed" }}>TOTAL REDEMPTIONS</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#7c3aed", marginTop: "0.2rem" }}>
            {stats.totalRedemptions || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Times coupons were applied</div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #f59e0b" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#d97706" }}>TOTAL DISCOUNT GIVEN</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#d97706", marginTop: "0.2rem" }}>
            {formatCurrency(stats.totalDiscountGiven || 0)}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Total savings passed to owners</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "10px",
          padding: "1rem",
          marginBottom: "1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexWrap: "wrap",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: "0.5rem", flex: 1, minWidth: "min(100%, 220px)" }}>
          <input
            type="text"
            placeholder="Search by coupon code or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              padding: "0.45rem 0.75rem",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "0.85rem",
            }}
          />
          <button
            type="submit"
            style={{
              backgroundColor: "#0f172a",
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

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: 600 }}>Status:</span>
            {["ALL", "ACTIVE", "INACTIVE"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: "0.32rem 0.7rem",
                  borderRadius: "6px",
                  border: "none",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  backgroundColor: statusFilter === st ? "#2563eb" : "#f1f5f9",
                  color: statusFilter === st ? "#ffffff" : "#475569",
                }}
              >
                {st}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: 600 }}>Audience:</span>
            {[
              { key: "ALL_MODES", label: "ALL" },
              { key: "ALL", label: "PUBLIC" },
              { key: "ASSIGNED", label: "ASSIGNED" },
            ].map((m) => (
              <button
                key={m.key}
                onClick={() => setModeFilter(m.key)}
                style={{
                  padding: "0.32rem 0.7rem",
                  borderRadius: "6px",
                  border: "none",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  backgroundColor: modeFilter === m.key ? "#059669" : "#f1f5f9",
                  color: modeFilter === m.key ? "#ffffff" : "#475569",
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", overflow: "hidden" }}>
        <div className="table-responsive" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse", textAlign: "left", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "0.75rem 1rem" }}>#</th>
                <th style={{ padding: "0.75rem 1rem" }}>Code & Title</th>
                <th style={{ padding: "0.75rem 1rem" }}>Discount</th>
                <th style={{ padding: "0.75rem 1rem" }}>Applicable Plans</th>
                <th style={{ padding: "0.75rem 1rem" }}>Audience</th>
                <th style={{ padding: "0.75rem 1rem" }}>Usage</th>
                <th style={{ padding: "0.75rem 1rem" }}>Validity</th>
                <th style={{ padding: "0.75rem 1rem" }}>Status</th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "2.5rem", color: "#64748b" }}>
                    <i className="fa fa-spinner fa-spin fa-2x" />
                    <p style={{ margin: "0.5rem 0 0" }}>Loading coupons...</p>
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "2.5rem", color: "#94a3b8" }}>
                    No discount coupons created yet. Click "Create Coupon" to add one.
                  </td>
                </tr>
              ) : (
                coupons.map((c, idx) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b" }}>{idx + 1}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <code
                          style={{
                            backgroundColor: "#eff6ff",
                            color: "#1d4ed8",
                            padding: "0.2rem 0.5rem",
                            borderRadius: "5px",
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            border: "1px dashed #93c5fd",
                          }}
                        >
                          {c.code}
                        </code>
                      </div>
                      {c.title && (
                        <div style={{ fontSize: "0.78rem", color: "#475569", marginTop: "0.2rem", fontWeight: 500 }}>
                          {c.title}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontWeight: 700, color: "#059669" }}>
                        {c.discountType === "PERCENTAGE"
                          ? `${c.discountValue}% OFF`
                          : `₹${c.discountValue} OFF`}
                      </div>
                      {c.maxDiscountAmount && c.discountType === "PERCENTAGE" && (
                        <div style={{ fontSize: "0.73rem", color: "#64748b" }}>
                          Max ₹{c.maxDiscountAmount}
                        </div>
                      )}
                      {c.minOrderAmount > 0 && (
                        <div style={{ fontSize: "0.73rem", color: "#64748b" }}>
                          Min Order: ₹{c.minOrderAmount}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontSize: "0.8rem" }}>
                      {c.applicablePlanCodes ? (
                        <span style={{ color: "#334155", fontWeight: 600 }}>{c.applicablePlanCodes}</span>
                      ) : (
                        <span style={{ backgroundColor: "#f1f5f9", color: "#475569", padding: "2px 6px", borderRadius: "4px" }}>
                          ALL PLANS
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      {c.assignmentMode === "ASSIGNED" ? (
                        <div>
                          <span style={{ backgroundColor: "#fef3c7", color: "#92400e", padding: "0.2rem 0.5rem", borderRadius: "10px", fontSize: "0.74rem", fontWeight: 600 }}>
                            ASSIGNED ({c.assignedCount || 0})
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span style={{ backgroundColor: "#e0e7ff", color: "#3730a3", padding: "0.2rem 0.5rem", borderRadius: "10px", fontSize: "0.74rem", fontWeight: 600 }}>
                            ALL OWNERS
                          </span>
                          {(c.assignedCount || 0) > 0 && (
                            <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "2px" }}>
                              +{c.assignedCount} explicitly assigned
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {c.usedCount || 0} / {c.maxTotalUses ? c.maxTotalUses : "∞"}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                        Per User: {c.maxUsesPerUser > 0 ? c.maxUsesPerUser : "∞"} | Saved: ₹{c.totalDiscountGiven || 0}
                      </div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontSize: "0.78rem", color: "#475569" }}>
                      <div>From: {formatDate(c.validFrom)}</div>
                      <div>Until: {formatDate(c.validUntil)}</div>
                      {c.isExpired && (
                        <span className="badge bg-danger mt-1">Expired</span>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.22rem 0.55rem",
                          borderRadius: "12px",
                          fontSize: "0.74rem",
                          fontWeight: 600,
                          backgroundColor: c.active ? "#dcfce7" : "#fee2e2",
                          color: c.active ? "#15803d" : "#b91c1c",
                        }}
                      >
                        {c.active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        title="Assign to Owners"
                        onClick={() => openAssignModal(c)}
                        style={{
                          backgroundColor: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          borderRadius: "6px",
                          padding: "0.3rem 0.55rem",
                          fontSize: "0.76rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          marginRight: "0.35rem",
                        }}
                      >
                        <i className="fa fa-user-plus" /> Assign
                      </button>

                      <button
                        title="View Details & Redemptions"
                        onClick={() => openDetailModal(c)}
                        style={{
                          backgroundColor: "#f8fafc",
                          color: "#334155",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "0.3rem 0.55rem",
                          fontSize: "0.76rem",
                          cursor: "pointer",
                          marginRight: "0.35rem",
                        }}
                      >
                        <i className="fa fa-eye" />
                      </button>

                      <button
                        title="Edit Coupon"
                        onClick={() => handleOpenEdit(c)}
                        style={{
                          backgroundColor: "#f8fafc",
                          color: "#2563eb",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "0.3rem 0.55rem",
                          fontSize: "0.76rem",
                          cursor: "pointer",
                          marginRight: "0.35rem",
                        }}
                      >
                        <i className="fa fa-pencil" />
                      </button>

                      <button
                        title={c.active ? "Deactivate" : "Activate"}
                        onClick={() => handleToggleStatus(c)}
                        style={{
                          backgroundColor: c.active ? "#fef2f2" : "#f0fdf4",
                          color: c.active ? "#dc2626" : "#16a34a",
                          border: `1px solid ${c.active ? "#fecaca" : "#bbf7d0"}`,
                          borderRadius: "6px",
                          padding: "0.3rem 0.55rem",
                          fontSize: "0.76rem",
                          cursor: "pointer",
                          marginRight: "0.35rem",
                        }}
                      >
                        <i className={`fa ${c.active ? "fa-ban" : "fa-check"}`} />
                      </button>

                      {(c.usedCount || 0) === 0 && (
                        <button
                          title="Delete Unused Coupon"
                          onClick={() => handleDeleteCoupon(c)}
                          style={{
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            padding: "0.3rem 0.55rem",
                            fontSize: "0.76rem",
                            cursor: "pointer",
                          }}
                        >
                          <i className="fa fa-trash" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(3px)",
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
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                padding: "1.15rem 1.5rem",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                backgroundColor: "#ffffff",
                zIndex: 5,
              }}
            >
              <h4 style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
                {isEditing ? `Edit Coupon: ${formData.code}` : "Create Discount Coupon"}
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: "none", border: "none", fontSize: "1.35rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} style={{ padding: "1.25rem 1.5rem" }}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-bold">
                    Coupon Code <span className="text-danger">*</span>
                  </label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control text-uppercase"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. WELCOME20"
                      required
                    />
                    {!isEditing && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={generateRandomCode}
                      >
                        Generate
                      </button>
                    )}
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-bold">Offer Title</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. New Year Special 20% Off"
                  />
                </div>

                <div className="col-12">
                  <label className="form-label small fw-bold">Description (Optional)</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Short note shown to owners..."
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Discount Type</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">
                    Discount Value <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={formData.discountType === "PERCENTAGE" ? "100" : undefined}
                    className="form-control form-control-sm"
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">
                    {formData.discountType === "PERCENTAGE" ? "Max Discount Cap (₹)" : "Min Plan Amount (₹)"}
                  </label>
                  {formData.discountType === "PERCENTAGE" ? (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control form-control-sm"
                      value={formData.maxDiscountAmount}
                      onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                      placeholder="No cap if blank"
                    />
                  ) : (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control form-control-sm"
                      value={formData.minOrderAmount}
                      onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                    />
                  )}
                </div>

                {formData.discountType === "PERCENTAGE" && (
                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Min Plan Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control form-control-sm"
                      value={formData.minOrderAmount}
                      onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                    />
                  </div>
                )}

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Audience Mode</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.assignmentMode}
                    onChange={(e) => setFormData({ ...formData, assignmentMode: e.target.value })}
                  >
                    <option value="ALL">All Owners (Public Offer)</option>
                    <option value="ASSIGNED">Assigned Owners Only</option>
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Max Total Uses</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control form-control-sm"
                    value={formData.maxTotalUses}
                    onChange={(e) => setFormData({ ...formData, maxTotalUses: e.target.value })}
                    placeholder="Unlimited if blank"
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Max Uses Per Owner</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control form-control-sm"
                    value={formData.maxUsesPerUser}
                    onChange={(e) => setFormData({ ...formData, maxUsesPerUser: e.target.value })}
                    placeholder="0 = Unlimited"
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Valid From (Optional)</label>
                  <input
                    type="datetime-local"
                    className="form-control form-control-sm"
                    value={formData.validFrom}
                    onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-bold">Valid Until (Optional)</label>
                  <input
                    type="datetime-local"
                    className="form-control form-control-sm"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label small fw-bold">
                    Applicable Subscription Plans{" "}
                    <span className="text-muted fw-normal">(Leave unchecked to apply to all plans)</span>
                  </label>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.5rem",
                      padding: "0.65rem",
                      backgroundColor: "#f8fafc",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {plans.map((p) => {
                      const checked = formData.applicablePlanCodes.includes(p.subscriptionCode);
                      return (
                        <label
                          key={p.id || p.subscriptionCode}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            padding: "0.3rem 0.6rem",
                            borderRadius: "6px",
                            backgroundColor: checked ? "#dbeafe" : "#ffffff",
                            border: `1px solid ${checked ? "#60a5fa" : "#cbd5e1"}`,
                            fontSize: "0.8rem",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePlanSelection(p.subscriptionCode)}
                          />
                          <span>
                            {p.subscriptionName || p.subscriptionCode} ({p.subscriptionCode})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="col-12">
                  <label className="form-check-label d-inline-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={formData.active}
                      onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                    />
                    <span className="small fw-semibold">Coupon Active Immediately</span>
                  </label>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-light border btn-sm px-3"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm px-4 fw-semibold"
                  disabled={saving}
                >
                  {saving ? "Saving..." : isEditing ? "Update Coupon" : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Coupon to Owners Modal */}
      {assignCoupon && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.68)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1120,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "780px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                padding: "1.1rem 1.5rem",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                backgroundColor: "#ffffff",
                zIndex: 5,
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
                  Assign Coupon <code style={{ color: "#2563eb" }}>{assignCoupon.code}</code> to Owners
                </h4>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Select one or more business owners to grant this discount coupon
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAssignCoupon(null)}
                style={{ background: "none", border: "none", fontSize: "1.35rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: "1.25rem 1.5rem" }}>
              <form onSubmit={handleAssignSubmit}>
                <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ maxWidth: "320px" }}
                    placeholder="Search owner by name, email, mobile or ID..."
                    value={ownerSearch}
                    onChange={(e) => setOwnerSearch(e.target.value)}
                  />
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => setSelectedOwnerIds(filteredOwners.map((o) => o.ownerId))}
                    >
                      Select All Visible ({filteredOwners.length})
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => setSelectedOwnerIds([])}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    maxHeight: "230px",
                    overflowY: "auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    marginBottom: "1rem",
                  }}
                >
                  {filteredOwners.length === 0 ? (
                    <div style={{ padding: "1.5rem", textAlign: "center", color: "#94a3b8" }}>
                      No matching owners found.
                    </div>
                  ) : (
                    filteredOwners.map((o) => {
                      const alreadyAssigned = currentAssignments.some(
                        (a) => a.ownerId === o.ownerId && a.active
                      );
                      const checked = selectedOwnerIds.includes(o.ownerId);
                      return (
                        <label
                          key={o.ownerId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "0.55rem 0.85rem",
                            borderBottom: "1px solid #f1f5f9",
                            backgroundColor: checked ? "#eff6ff" : "#ffffff",
                            cursor: "pointer",
                            fontSize: "0.84rem",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleOwnerCheck(o.ownerId)}
                            />
                            <div>
                              <strong>
                                #{o.ownerId} - {o.ownerName}
                              </strong>
                              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                                {o.email} | {o.mobile} | Plan: {o.currentPlanName || "None"}
                              </div>
                            </div>
                          </div>
                          {alreadyAssigned && (
                            <span className="badge bg-success">Already Assigned</span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>

                <div className="row g-2 align-items-center mb-3">
                  <div className="col-md-7">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Assignment remarks / reason (optional)..."
                      value={assignRemarks}
                      onChange={(e) => setAssignRemarks(e.target.value)}
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-check-label d-inline-flex align-items-center gap-2 small" style={{ cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={sendEmail}
                        onChange={(e) => setSendEmail(e.target.checked)}
                      />
                      <span>Send Email Notification to Owners</span>
                    </label>
                  </div>
                </div>

                <div className="d-flex justify-content-end mb-4">
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm px-4 fw-semibold"
                    disabled={assignSubmitting || selectedOwnerIds.length === 0}
                  >
                    {assignSubmitting
                      ? "Assigning..."
                      : `Assign Coupon to ${selectedOwnerIds.length} Selected Owner(s)`}
                  </button>
                </div>
              </form>

              {/* Current Assignments List */}
              <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "1rem" }}>
                <h6 style={{ fontWeight: 700, color: "#1e293b", marginBottom: "0.65rem" }}>
                  Currently Assigned Owners ({currentAssignments.filter((a) => a.active).length})
                </h6>
                {assignLoading ? (
                  <div className="text-muted small">Loading assignments...</div>
                ) : currentAssignments.length === 0 ? (
                  <div className="text-muted small">No owners assigned yet.</div>
                ) : (
                  <div className="table-responsive" style={{ maxHeight: "200px", overflowY: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
                      <thead>
                        <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                          <th style={{ padding: "0.45rem 0.6rem" }}>Owner</th>
                          <th style={{ padding: "0.45rem 0.6rem" }}>Assigned By</th>
                          <th style={{ padding: "0.45rem 0.6rem" }}>Used</th>
                          <th style={{ padding: "0.45rem 0.6rem" }}>Status</th>
                          <th style={{ padding: "0.45rem 0.6rem", textAlign: "right" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentAssignments.map((a) => (
                          <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "0.45rem 0.6rem" }}>
                              <strong>#{a.ownerId} {a.ownerName}</strong>
                              <div style={{ color: "#64748b", fontSize: "0.73rem" }}>{a.ownerEmail}</div>
                            </td>
                            <td style={{ padding: "0.45rem 0.6rem" }}>{a.assignedBy || "-"}</td>
                            <td style={{ padding: "0.45rem 0.6rem" }}>{a.usedCount || 0}</td>
                            <td style={{ padding: "0.45rem 0.6rem" }}>
                              <span className={`badge ${a.active ? "bg-success" : "bg-secondary"}`}>
                                {a.active ? "ACTIVE" : "REVOKED"}
                              </span>
                            </td>
                            <td style={{ padding: "0.45rem 0.6rem", textAlign: "right" }}>
                              {a.active && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm py-0 px-2"
                                  onClick={() => handleRevokeAssignment(assignCoupon.id, a.ownerId)}
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Coupon Details & Redemptions Modal */}
      {detailCoupon && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.68)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1120,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "880px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                padding: "1.1rem 1.5rem",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                backgroundColor: "#ffffff",
                zIndex: 5,
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
                  Coupon Insights: <code style={{ color: "#2563eb" }}>{detailCoupon.code}</code>
                </h4>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  {detailCoupon.title || "Subscription Discount Coupon"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailCoupon(null)}
                style={{ background: "none", border: "none", fontSize: "1.35rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: "1.25rem 1.5rem" }}>
              {detailLoading ? (
                <div className="text-center py-4 text-muted">Loading coupon analytics...</div>
              ) : (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                      gap: "0.75rem",
                      marginBottom: "1.25rem",
                    }}
                  >
                    <div style={{ backgroundColor: "#f8fafc", padding: "0.75rem", borderRadius: "8px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700 }}>OFFER</div>
                      <div style={{ fontWeight: 700, color: "#059669", fontSize: "1.05rem" }}>
                        {detailCoupon.discountType === "PERCENTAGE"
                          ? `${detailCoupon.discountValue}% OFF`
                          : `₹${detailCoupon.discountValue} OFF`}
                      </div>
                    </div>
                    <div style={{ backgroundColor: "#f8fafc", padding: "0.75rem", borderRadius: "8px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700 }}>USED COUNT</div>
                      <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                        {detailCoupon.usedCount || 0} / {detailCoupon.maxTotalUses || "∞"}
                      </div>
                    </div>
                    <div style={{ backgroundColor: "#f8fafc", padding: "0.75rem", borderRadius: "8px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700 }}>TOTAL DISCOUNT</div>
                      <div style={{ fontWeight: 700, color: "#d97706", fontSize: "1.05rem" }}>
                        {formatCurrency(detailCoupon.totalDiscountGiven || 0)}
                      </div>
                    </div>
                    <div style={{ backgroundColor: "#f8fafc", padding: "0.75rem", borderRadius: "8px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 700 }}>MODE</div>
                      <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                        {detailCoupon.assignmentMode === "ASSIGNED" ? "Assigned Only" : "All Owners"}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
                    <button
                      type="button"
                      onClick={() => setDetailTab("assignments")}
                      className={`btn btn-sm ${detailTab === "assignments" ? "btn-primary" : "btn-light border"}`}
                    >
                      Assigned Owners ({(detailCoupon.assignments || []).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab("redemptions")}
                      className={`btn btn-sm ${detailTab === "redemptions" ? "btn-primary" : "btn-light border"}`}
                    >
                      Redemption History ({(detailCoupon.redemptions || []).length})
                    </button>
                  </div>

                  {detailTab === "assignments" ? (
                    (detailCoupon.assignments || []).length === 0 ? (
                      <div className="text-muted small py-3">No owners explicitly assigned to this coupon.</div>
                    ) : (
                      <div className="table-responsive">
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                          <thead>
                            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                              <th style={{ padding: "0.5rem 0.7rem" }}>Owner</th>
                              <th style={{ padding: "0.5rem 0.7rem" }}>Assigned At</th>
                              <th style={{ padding: "0.5rem 0.7rem" }}>Used</th>
                              <th style={{ padding: "0.5rem 0.7rem" }}>Remarks</th>
                              <th style={{ padding: "0.5rem 0.7rem" }}>Status</th>
                              <th style={{ padding: "0.5rem 0.7rem", textAlign: "right" }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detailCoupon.assignments.map((a) => (
                              <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <td style={{ padding: "0.5rem 0.7rem" }}>
                                  <strong>#{a.ownerId} {a.ownerName}</strong>
                                  <div style={{ fontSize: "0.73rem", color: "#64748b" }}>{a.ownerEmail}</div>
                                </td>
                                <td style={{ padding: "0.5rem 0.7rem" }}>{formatDate(a.assignedAt)}</td>
                                <td style={{ padding: "0.5rem 0.7rem" }}>{a.usedCount || 0}</td>
                                <td style={{ padding: "0.5rem 0.7rem" }}>{a.remarks || "-"}</td>
                                <td style={{ padding: "0.5rem 0.7rem" }}>
                                  <span className={`badge ${a.active ? "bg-success" : "bg-secondary"}`}>
                                    {a.active ? "ACTIVE" : "REVOKED"}
                                  </span>
                                </td>
                                <td style={{ padding: "0.5rem 0.7rem", textAlign: "right" }}>
                                  {a.active && (
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger btn-sm py-0 px-2"
                                      onClick={() => handleRevokeAssignment(detailCoupon.id, a.ownerId, true)}
                                    >
                                      Revoke
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  ) : (detailCoupon.redemptions || []).length === 0 ? (
                    <div className="text-muted small py-3">This coupon has not been redeemed yet.</div>
                  ) : (
                    <div className="table-responsive">
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                        <thead>
                          <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Owner</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Branch / Plan</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Original</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Discount</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Final Paid</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Gateway</th>
                            <th style={{ padding: "0.5rem 0.7rem" }}>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailCoupon.redemptions.map((r) => (
                            <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "0.5rem 0.7rem" }}>
                                <strong>#{r.ownerId} {r.ownerName}</strong>
                              </td>
                              <td style={{ padding: "0.5rem 0.7rem" }}>
                                {r.branchCode || "-"} / {r.subscriptionCode || "-"}
                              </td>
                              <td style={{ padding: "0.5rem 0.7rem" }}>₹{r.originalAmount || 0}</td>
                              <td style={{ padding: "0.5rem 0.7rem", color: "#059669", fontWeight: 700 }}>
                                -₹{r.discountAmount || 0}
                              </td>
                              <td style={{ padding: "0.5rem 0.7rem", fontWeight: 700 }}>₹{r.finalAmount || 0}</td>
                              <td style={{ padding: "0.5rem 0.7rem" }}>{r.paymentGateway || "-"}</td>
                              <td style={{ padding: "0.5rem 0.7rem" }}>{formatDate(r.redeemedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default DiscountCoupons;
