import React, { useState, useEffect } from "react";
import SuperAdminLayout from "./SuperAdminLayout";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";

const CustomOffers = () => {
  const [offers, setOffers] = useState([]);
  const [stats, setStats] = useState({
    totalOffers: 0,
    pendingOffers: 0,
    paidOffers: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
  });
  const [owners, setOwners] = useState([]);
  const [allBranches, setAllBranches] = useState([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, PENDING, PAID, CANCELLED

  // Send / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(0);
  const [editOwnerId, setEditOwnerId] = useState(0);
  const [editBranchCode, setEditBranchCode] = useState("");
  const [ownerSearch, setOwnerSearch] = useState("");
  const [selectedOwnerIds, setSelectedOwnerIds] = useState([]);
  const [ownerBranchSelections, setOwnerBranchSelections] = useState({});
  const [serviceName, setServiceName] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchOffers();
  }, [statusFilter]);

  useEffect(() => {
    fetchOwners();
    fetchBranches();
  }, []);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      let url = "/custom-offers?";
      if (statusFilter !== "ALL") url += `status=${encodeURIComponent(statusFilter)}&`;
      if (search.trim()) url += `search=${encodeURIComponent(search.trim())}&`;
      const res = await superadminApi.get(url);
      const data = res?.data?.data || {};
      setOffers(data.offers || []);
      setStats(
        data.stats || {
          totalOffers: 0,
          pendingOffers: 0,
          paidOffers: 0,
          totalPaidAmount: 0,
          totalPendingAmount: 0,
        }
      );
    } catch (err) {
      console.error("Error fetching custom offers:", err);
      toast.error("Failed to load custom service offers.");
    } finally {
      setLoading(false);
    }
  };

  const fetchOwners = async () => {
    try {
      const res = await superadminApi.get("/owners");
      setOwners(res?.data?.data || []);
    } catch (err) {
      console.error("Error fetching owners:", err);
    }
  };

  const fetchBranches = async () => {
    try {
      const res = await superadminApi.get("/branches");
      setAllBranches(res?.data?.data || []);
    } catch (err) {
      console.error("Error fetching branches:", err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOffers();
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(0);
    setEditOwnerId(0);
    setEditBranchCode("");
    setOwnerSearch("");
    setSelectedOwnerIds([]);
    setOwnerBranchSelections({});
    setServiceName("");
    setAmount("");
    setDescription("");
    setValidUntil("");
    setSendEmail(true);
    if (owners.length === 0) fetchOwners();
    if (allBranches.length === 0) fetchBranches();
    setModalOpen(true);
  };

  const openEditModal = (offer) => {
    setIsEditing(true);
    setEditingId(offer.id);
    setEditOwnerId(offer.ownerId || 0);
    setEditBranchCode(offer.assignedBranchCode || "");
    setServiceName(offer.serviceName || "");
    setAmount(offer.amount ?? "");
    setDescription(offer.description || "");
    setValidUntil(offer.validUntil ? String(offer.validUntil).slice(0, 16) : "");
    if (allBranches.length === 0) fetchBranches();
    setModalOpen(true);
  };

  const handleToggleOwner = (ownerId) => {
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

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!serviceName.trim()) {
      toast.error("Service name is required.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      toast.error("Please enter a valid amount greater than 0.");
      return;
    }
    if (!isEditing && selectedOwnerIds.length === 0) {
      toast.error("Please select at least one owner.");
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        const res = await superadminApi.put(`/custom-offers/${editingId}`, {
          serviceName: serviceName.trim(),
          amount: Number(amount),
          description: description.trim() || null,
          validUntil: validUntil || null,
          assignedBranchCode: editBranchCode || null,
        });
        toast.success(res?.data?.message || "Offer updated successfully.");
      } else {
        const targets = selectedOwnerIds.map((id) => ({
          ownerId: id,
          branchCode: ownerBranchSelections[id] || null,
        }));
        const res = await superadminApi.post("/custom-offers", {
          targets,
          serviceName: serviceName.trim(),
          amount: Number(amount),
          description: description.trim() || null,
          validUntil: validUntil || null,
          sendEmail,
        });
        toast.success(res?.data?.message || "Custom offer sent to owner(s)!");
      }
      setModalOpen(false);
      fetchOffers();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save custom offer.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOffer = async (offer) => {
    if (!window.confirm(`Cancel offer '${offer.offerCode}' (${offer.serviceName})?`)) return;
    try {
      const res = await superadminApi.patch(`/custom-offers/${offer.id}/cancel`);
      toast.success(res?.data?.message || "Offer cancelled.");
      fetchOffers();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to cancel offer.");
    }
  };

  const handleDeleteOffer = async (offer) => {
    if (!window.confirm(`Delete offer '${offer.offerCode}'? This cannot be undone.`)) return;
    try {
      const res = await superadminApi.delete(`/custom-offers/${offer.id}`);
      toast.success(res?.data?.message || "Offer deleted.");
      fetchOffers();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete offer.");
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
            Custom Service Offers &amp; Payments
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Enter any service name and amount (e.g. ₹1000) and send directly to owners to select branch &amp; pay
          </p>
        </div>
        <button
          onClick={openCreateModal}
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
          <span>Send New Offer</span>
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
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>TOTAL OFFERS SENT</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
            {stats.totalOffers || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>All custom service requests</div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #f59e0b" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#d97706" }}>PENDING OFFERS</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#d97706", marginTop: "0.2rem" }}>
            {stats.pendingOffers || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            Awaiting owner payment ({formatCurrency(stats.totalPendingAmount || 0)})
          </div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #10b981" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#059669" }}>PAID OFFERS</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#059669", marginTop: "0.2rem" }}>
            {stats.paidOffers || 0}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Successfully completed</div>
        </div>

        <div style={{ backgroundColor: "#ffffff", padding: "1.1rem", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", borderLeft: "4px solid #7c3aed" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#7c3aed" }}>TOTAL COLLECTED</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 700, color: "#7c3aed", marginTop: "0.2rem" }}>
            {formatCurrency(stats.totalPaidAmount || 0)}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>From custom service offers</div>
        </div>
      </div>

      {/* Search & Status Filter */}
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
            placeholder="Search by offer code, service name, or branch..."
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

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {["ALL", "PENDING", "PAID", "CANCELLED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: "0.32rem 0.75rem",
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
      </div>

      {/* Offers Table */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", overflow: "hidden" }}>
        <div className="table-responsive" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "1020px", borderCollapse: "collapse", textAlign: "left", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "0.75rem 1rem" }}>#</th>
                <th style={{ padding: "0.75rem 1rem" }}>Offer Code &amp; Service Name</th>
                <th style={{ padding: "0.75rem 1rem" }}>Owner</th>
                <th style={{ padding: "0.75rem 1rem" }}>Amount</th>
                <th style={{ padding: "0.75rem 1rem" }}>Branch</th>
                <th style={{ padding: "0.75rem 1rem" }}>Valid Until</th>
                <th style={{ padding: "0.75rem 1rem" }}>Status</th>
                <th style={{ padding: "0.75rem 1rem" }}>Payment ID</th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "2.5rem", color: "#64748b" }}>
                    <i className="fa fa-spinner fa-spin fa-2x" />
                    <p style={{ margin: "0.5rem 0 0" }}>Loading custom offers...</p>
                  </td>
                </tr>
              ) : offers.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "2.5rem", color: "#94a3b8" }}>
                    No custom service offers found. Click "Send New Offer" to create one.
                  </td>
                </tr>
              ) : (
                offers.map((o, idx) => (
                  <tr key={o.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b" }}>{idx + 1}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <code
                        style={{
                          backgroundColor: "#eff6ff",
                          color: "#1d4ed8",
                          padding: "0.18rem 0.5rem",
                          borderRadius: "5px",
                          fontWeight: 700,
                          fontSize: "0.78rem",
                        }}
                      >
                        {o.offerCode}
                      </code>
                      <div style={{ fontWeight: 700, color: "#0f172a", marginTop: "0.25rem" }}>
                        {o.serviceName}
                      </div>
                      {o.description && (
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{o.description}</div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontWeight: 600, color: "#1e293b" }}>
                        #{o.ownerId} {o.ownerName || "Owner"}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#64748b" }}>{o.ownerEmail || "-"}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontWeight: 700, color: "#059669", fontSize: "0.95rem" }}>
                      {formatCurrency(o.amount)}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontFamily: "monospace", fontSize: "0.78rem" }}>
                      {o.assignedBranchCode ? (
                        <span
                          style={{
                            backgroundColor: "#ede9fe",
                            color: "#5b21b6",
                            padding: "0.18rem 0.5rem",
                            borderRadius: "6px",
                            fontWeight: 700,
                          }}
                          title="Restricted to this assigned branch"
                        >
                          Assigned: {o.assignedBranchCode}
                        </span>
                      ) : o.branchCode ? (
                        <span>{o.branchCode}</span>
                      ) : (
                        <span style={{ color: "#94a3b8" }}>Any Branch</span>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontSize: "0.78rem", color: "#475569" }}>
                      {formatDate(o.validUntil)}
                      {o.isExpired && <span className="badge bg-danger ms-1">Expired</span>}
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.2rem 0.55rem",
                          borderRadius: "12px",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          backgroundColor:
                            o.status === "PAID"
                              ? "#dcfce7"
                              : o.status === "CANCELLED"
                              ? "#fee2e2"
                              : "#fef3c7",
                          color:
                            o.status === "PAID"
                              ? "#15803d"
                              : o.status === "CANCELLED"
                              ? "#b91c1c"
                              : "#b45309",
                        }}
                      >
                        {o.status}
                      </span>
                      {o.paidAt && (
                        <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: "2px" }}>
                          {formatDate(o.paidAt)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontFamily: "monospace", fontSize: "0.78rem", color: "#334155" }}>
                      {o.razorpayPaymentId || "-"}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      {o.status === "PENDING" && (
                        <>
                          <button
                            title="Edit Offer"
                            onClick={() => openEditModal(o)}
                            style={{
                              backgroundColor: "#f8fafc",
                              color: "#2563eb",
                              border: "1px solid #cbd5e1",
                              borderRadius: "6px",
                              padding: "0.28rem 0.55rem",
                              fontSize: "0.76rem",
                              cursor: "pointer",
                              marginRight: "0.35rem",
                            }}
                          >
                            <i className="fa fa-pencil" />
                          </button>
                          <button
                            title="Cancel Offer"
                            onClick={() => handleCancelOffer(o)}
                            style={{
                              backgroundColor: "#fffbeb",
                              color: "#d97706",
                              border: "1px solid #fde68a",
                              borderRadius: "6px",
                              padding: "0.28rem 0.55rem",
                              fontSize: "0.76rem",
                              cursor: "pointer",
                              marginRight: "0.35rem",
                            }}
                          >
                            <i className="fa fa-ban" />
                          </button>
                        </>
                      )}
                      {o.status !== "PAID" && (
                        <button
                          title="Delete Offer"
                          onClick={() => handleDeleteOffer(o)}
                          style={{
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            padding: "0.28rem 0.55rem",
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

      {/* Send / Edit Custom Offer Modal */}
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
            zIndex: 1120,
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
              <h4 style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
                {isEditing ? "Edit Custom Service Offer" : "Send Custom Service Offer to Owner(s)"}
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: "none", border: "none", fontSize: "1.35rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveOffer} style={{ padding: "1.25rem 1.5rem" }}>
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label small fw-bold">
                    Service Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="e.g. Custom Setup / Extra Branch Add-on"
                    required
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-bold">
                    Amount (₹) <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="form-control form-control-sm"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 1000"
                    required
                  />
                </div>

                <div className="col-md-7">
                  <label className="form-label small fw-bold">Description / Notes (Optional)</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Details shown to owner..."
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-bold">Valid Until (Optional)</label>
                  <input
                    type="datetime-local"
                    className="form-control form-control-sm"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>

                {isEditing && (
                  <div className="col-12">
                    <label className="form-label small fw-bold">
                      Assigned Branch <span className="text-muted fw-normal">(Optional — lock offer to one branch)</span>
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={editBranchCode}
                      onChange={(e) => setEditBranchCode(e.target.value)}
                    >
                      <option value="">All / Any Branch</option>
                      {allBranches
                        .filter((b) => b.ownerId === editOwnerId)
                        .map((b) => (
                          <option key={b.branchCode} value={b.branchCode}>
                            {b.branchCode} - {b.branchName}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {!isEditing && (
                  <div className="col-12">
                    <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                      <label className="form-label small fw-bold mb-0">
                        Select Owner(s) <span className="text-danger">*</span>
                      </label>
                      <div className="d-flex flex-wrap gap-2 align-items-center">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          style={{ width: "100%", maxWidth: "220px", flex: "1 1 150px" }}
                          placeholder="Search owner..."
                          value={ownerSearch}
                          onChange={(e) => setOwnerSearch(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setSelectedOwnerIds(filteredOwners.map((o) => o.ownerId))}
                        >
                          Select All ({filteredOwners.length})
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
                        maxHeight: "220px",
                        overflowY: "auto",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      {filteredOwners.length === 0 ? (
                        <div style={{ padding: "1.25rem", textAlign: "center", color: "#94a3b8" }}>
                          No matching owners found.
                        </div>
                      ) : (
                        filteredOwners.map((o) => {
                          const checked = selectedOwnerIds.includes(o.ownerId);
                          const ownerBranches = allBranches.filter((b) => b.ownerId === o.ownerId);
                          return (
                            <div
                              key={o.ownerId}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                padding: "0.55rem 0.85rem",
                                borderBottom: "1px solid #f1f5f9",
                                backgroundColor: checked ? "#eff6ff" : "#ffffff",
                                fontSize: "0.84rem",
                              }}
                            >
                              <label
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.6rem",
                                  cursor: "pointer",
                                  margin: 0,
                                  flex: 1,
                                  minWidth: "min(100%, 190px)",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleToggleOwner(o.ownerId)}
                                />
                                <div>
                                  <strong>
                                    #{o.ownerId} - {o.ownerName}
                                  </strong>
                                  <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                                    {o.email} | {o.mobile}
                                  </div>
                                </div>
                              </label>

                              {checked && (
                                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                                  <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#475569" }}>
                                    Branch:
                                  </span>
                                  <select
                                    className="form-select form-select-sm"
                                    style={{ width: "100%", maxWidth: "210px", fontSize: "0.78rem" }}
                                    value={ownerBranchSelections[o.ownerId] || ""}
                                    onChange={(e) =>
                                      setOwnerBranchSelections((prev) => ({
                                        ...prev,
                                        [o.ownerId]: e.target.value,
                                      }))
                                    }
                                  >
                                    <option value="">All / Any Branch</option>
                                    {ownerBranches.map((b) => (
                                      <option key={b.branchCode} value={b.branchCode}>
                                        {b.branchCode} - {b.branchName}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <label className="form-check-label d-inline-flex align-items-center gap-2 small mt-2" style={{ cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={sendEmail}
                        onChange={(e) => setSendEmail(e.target.checked)}
                      />
                      <span>Send Email Notification to Owner(s)</span>
                    </label>
                  </div>
                )}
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
                  {saving ? "Sending..." : isEditing ? "Update Offer" : `Send Offer${selectedOwnerIds.length > 0 ? ` (${selectedOwnerIds.length})` : ""}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default CustomOffers;
