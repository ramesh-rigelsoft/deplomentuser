import React, { useState, useEffect } from "react";
import SuperAdminLayout from "./SuperAdminLayout";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";

const SubscriptionPlans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, ACTIVE, INACTIVE

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [viewPlan, setViewPlan] = useState(null);

  const DEFAULT_PAGES = [
    { id: 1, label: "Dashboard" },
    { id: 2, label: "Inventory" },
    { id: 3, label: "Entry" },
    { id: 4, label: "Sales" },
    { id: 5, label: "Party" },
    { id: 6, label: "Expense" },
    { id: 7, label: "Summary" },
    { id: 8, label: "Transaction" },
    { id: 9, label: "Add Device" },
    { id: 10, label: "Device List" },
    { id: 11, label: "Garbage Device" },
    { id: 12, label: "Reports" },
    { id: 13, label: "Catalog" },
    { id: 14, label: "Employee List" },
    { id: 15, label: "Approve Leave" },
    { id: 16, label: "Salary Management" },
    { id: 17, label: "Attendance" },
    { id: 18, label: "Settings" },
  ];

  const [allPages, setAllPages] = useState(DEFAULT_PAGES);

  const normalizePagesList = (raw) => {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const [k, v] = Object.entries(item)[0] || [];
        if (k === undefined) return null;
        return { id: Number(k), label: String(v) };
      })
      .filter(Boolean);
  };

  const getSelectedPageIds = (tabIdArr) =>
    new Set(
      (Array.isArray(tabIdArr) ? tabIdArr : [])
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const k = Object.keys(item)[0];
          return k !== undefined ? Number(k) : null;
        })
        .filter((x) => x !== null)
    );

  const togglePageSelection = (pageObj) => {
    const current = Array.isArray(formData.tabId) ? formData.tabId : [];
    const selectedSet = getSelectedPageIds(current);
    let next;
    if (selectedSet.has(pageObj.id)) {
      next = current.filter((item) => Number(Object.keys(item)[0]) !== pageObj.id);
    } else {
      next = [...current, { [pageObj.id]: pageObj.label }];
    }
    setFormData({ ...formData, tabId: next });
  };

  // Form State (matches standard Jackson JSON names for SubscriptionPlan)
  const initialForm = {
    id: null,
    subscriptionName: "",
    subscriptionCode: "",
    subscriptionType: "YEARLY",
    amountPerMonth: 899,
    month: 12,
    gst: 1941.84,
    totalAmount: 12729.84,
    proof: "",
    branchCount: 1,
    multipleBranch: false,
    perBranchUser: 1,
    allowMultiUserLogin: true,
    totalUserCount: 1,
    employeeCount: 0,
    allowedApiList: "",
    tabId: [],
    description: "",
    currency: "INR",
    durationUnit: "MONTH",
    durationValue: 12,
    features: "Billing, Inventory, Invoices, Reports",
    allowToRepaireManagement: true,
    allowToEmployeeManagement: true,
    allowToCreateCatalog: true,
    allowToViewDashboard: true,
    allowToDownloadInvoice: true,
    allowToShareInvoiceOnWhatsApps: true,
    allowToPrintBarcode: true,
    allowToViewTransitionHistory: true,
    allowLowStockAlert: true,
    allowToDownloadCAReport: true,
    allowToDownloadSalesReport: true,
    allowToDownloadEntryReport: true,
    allowToDownloadExpenseReport: true,
    allowToDownloadRepaireReport: true,
    allowToDownloadStockReport: true,
  };

  const ACCESS_FLAGS = [
    { key: "multipleBranch", label: "Multiple Branches" },
    { key: "allowMultiUserLogin", label: "Multi User Login" },
  ];

  const MODULE_FLAGS = [
    { key: "allowToRepaireManagement", label: "Repair Management" },
    { key: "allowToEmployeeManagement", label: "Employee Management" },
    { key: "allowToCreateCatalog", label: "Create Catalog" },
    { key: "allowToViewDashboard", label: "View Dashboard" },
    { key: "allowLowStockAlert", label: "Low Stock Alert" },
  ];

  const BILLING_FLAGS = [
    { key: "allowToDownloadInvoice", label: "Download Invoice" },
    { key: "allowToShareInvoiceOnWhatsApps", label: "Share Invoice on WhatsApp" },
    { key: "allowToPrintBarcode", label: "Print Barcode" },
    { key: "allowToViewTransitionHistory", label: "View Transaction History" },
  ];

  const REPORT_FLAGS = [
    { key: "allowToDownloadCAReport", label: "Download CA Report" },
    { key: "allowToDownloadSalesReport", label: "Download Sales Report" },
    { key: "allowToDownloadEntryReport", label: "Download Entry Report" },
    { key: "allowToDownloadExpenseReport", label: "Download Expense Report" },
    { key: "allowToDownloadRepaireReport", label: "Download Repair Report" },
    { key: "allowToDownloadStockReport", label: "Download Stock Report" },
  ];

  const ALL_PERMISSION_FLAGS = [...MODULE_FLAGS, ...BILLING_FLAGS, ...REPORT_FLAGS];

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    fetchPlans();
  }, [statusFilter]);

  useEffect(() => {
    superadminApi
      .get("/pages")
      .then((res) => {
        const list = normalizePagesList(res?.data?.data);
        if (list.length > 0) setAllPages(list);
      })
      .catch(() => {});
  }, []);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      let url = "/plans?";
      if (statusFilter === "ACTIVE") url += "status=true&";
      if (statusFilter === "INACTIVE") url += "status=false&";
      if (search) url += `search=${encodeURIComponent(search)}&`;

      const res = await superadminApi.get(url);
      setPlans(res?.data?.data || []);
    } catch (err) {
      console.error("Error fetching plans:", err);
      toast.error("Failed to load subscription plans.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPlans();
  };

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setFormData(initialForm);
    setModalOpen(true);
  };

  const handleOpenEditModal = (plan) => {
    setIsEditing(true);
    setFormData({
      id: plan.id,
      subscriptionName: plan.subscriptionName || "",
      subscriptionCode: plan.subscriptionCode || "",
      subscriptionType: plan.subscriptionType || "YEARLY",
      amountPerMonth: plan.amountPerMonth ?? 0,
      month: plan.month ?? 12,
      gst: plan.gst ?? 0,
      totalAmount: plan.totalAmount ?? 0,
      proof: plan.proof || "",
      branchCount: plan.branchCount ?? 1,
      multipleBranch: Boolean(plan.multipleBranch ?? plan.isMultipleBranch ?? false),
      perBranchUser: plan.perBranchUser ?? 1,
      allowMultiUserLogin: Boolean(plan.allowMultiUserLogin ?? plan.isAllowMultiUserLogin ?? false),
      totalUserCount: plan.totalUserCount ?? 1,
      employeeCount: plan.employeeCount ?? 0,
      allowedApiList: plan.allowedApiList || "",
      tabId: Array.isArray(plan.tabId) ? plan.tabId : [],
      description: plan.description || "",
      currency: plan.currency || "INR",
      durationUnit: plan.durationUnit || "MONTH",
      durationValue: plan.durationValue ?? plan.month ?? 12,
      features: plan.features || "",
      allowToRepaireManagement: Boolean(plan.allowToRepaireManagement ?? plan.isAllowToRepaireManagement ?? false),
      allowToEmployeeManagement: Boolean(plan.allowToEmployeeManagement ?? plan.isAllowToEmployeeManagement ?? false),
      allowToCreateCatalog: Boolean(plan.allowToCreateCatalog ?? plan.isAllowToCreateCatalog ?? false),
      allowToViewDashboard: Boolean(plan.allowToViewDashboard ?? plan.isAllowToViewDashboard ?? false),
      allowToDownloadInvoice: Boolean(plan.allowToDownloadInvoice ?? plan.isAllowToDownloadInvoice ?? false),
      allowToShareInvoiceOnWhatsApps: Boolean(plan.allowToShareInvoiceOnWhatsApps ?? plan.isAllowToShareInvoiceOnWhatsApps ?? false),
      allowToPrintBarcode: Boolean(plan.allowToPrintBarcode ?? plan.isAllowToPrintBarcode ?? false),
      allowToViewTransitionHistory: Boolean(plan.allowToViewTransitionHistory ?? plan.isAllowToViewTransitionHistory ?? false),
      allowLowStockAlert: Boolean(plan.allowLowStockAlert ?? plan.isAllowLowStockAlert ?? false),
      allowToDownloadCAReport: Boolean(plan.allowToDownloadCAReport ?? plan.isAllowToDownloadCAReport ?? false),
      allowToDownloadSalesReport: Boolean(plan.allowToDownloadSalesReport ?? plan.isAllowToDownloadSalesReport ?? false),
      allowToDownloadEntryReport: Boolean(plan.allowToDownloadEntryReport ?? plan.isAllowToDownloadEntryReport ?? false),
      allowToDownloadExpenseReport: Boolean(plan.allowToDownloadExpenseReport ?? plan.isAllowToDownloadExpenseReport ?? false),
      allowToDownloadRepaireReport: Boolean(plan.allowToDownloadRepaireReport ?? plan.isAllowToDownloadRepaireReport ?? false),
      allowToDownloadStockReport: Boolean(plan.allowToDownloadStockReport ?? plan.isAllowToDownloadStockReport ?? false),
    });
    setModalOpen(true);
  };

  const handleToggleStatus = async (plan) => {
    const nextStatus = !plan.status;
    const confirmMsg = nextStatus
      ? `Activate '${plan.subscriptionName}'? New owners will be able to subscribe to it.`
      : `Deactivate '${plan.subscriptionName}'? New owners won't be able to subscribe, but existing subscriptions will continue safely until expiry.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      await superadminApi.patch(`/plans/${plan.id}/status`, { status: nextStatus });
      toast.success(`Plan marked as ${nextStatus ? "ACTIVE" : "INACTIVE"}`);
      fetchPlans();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update plan status.");
    }
  };

  // Auto calculate total amount
  const handleAmountChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    const months = formData.month || 1;
    const subtotal = val * months;
    const gstVal = Math.round(subtotal * 0.18 * 100) / 100;
    const total = Math.round((subtotal + gstVal) * 100) / 100;
    setFormData({
      ...formData,
      amountPerMonth: val,
      gst: gstVal,
      totalAmount: total,
    });
  };

  const handleMonthChange = (e) => {
    const months = parseInt(e.target.value) || 1;
    const monthly = formData.amountPerMonth || 0;
    const subtotal = monthly * months;
    const gstVal = Math.round(subtotal * 0.18 * 100) / 100;
    const total = Math.round((subtotal + gstVal) * 100) / 100;
    setFormData({
      ...formData,
      month: months,
      gst: gstVal,
      totalAmount: total,
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subscriptionName.trim()) {
      toast.error("Please enter Plan Name.");
      return;
    }
    if (!formData.subscriptionCode.trim()) {
      toast.error("Please enter Plan Code.");
      return;
    }

    try {
      if (isEditing) {
        await superadminApi.put(`/plans/${formData.id}`, formData);
        toast.success("Plan updated successfully!");
      } else {
        const { id, ...createPayload } = formData;
        await superadminApi.post("/plans", createPayload);
        toast.success("Plan created successfully!");
      }
      setModalOpen(false);
      fetchPlans();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save plan.");
    }
  };

  return (
    <SuperAdminLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
            Subscription Plans Management
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Add, modify, and activate/deactivate subscription plans for businesses
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          style={{
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            padding: "0.55rem 1.25rem",
            fontWeight: 600,
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            cursor: "pointer",
            boxShadow: "0 2px 4px rgba(37, 99, 235, 0.25)",
          }}
        >
          <i className="fa fa-plus" />
          <span>Add New Plan</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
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
          <div style={{ position: "relative", flex: 1 }}>
            <i
              className="fa fa-search"
              style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
            />
            <input
              type="text"
              placeholder="Search by plan name or code..."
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
              backgroundColor: "#334155",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              padding: "0.45rem 1rem",
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Search
          </button>
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600 }}>Status:</span>
          {["ALL", "ACTIVE", "INACTIVE"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: "0.35rem 0.75rem",
                border: "none",
                borderRadius: "6px",
                fontSize: "0.8rem",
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

      {/* Plans Table */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          overflow: "hidden",
        }}
      >
        <div className="table-responsive" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "850px", borderCollapse: "collapse", textAlign: "left", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "0.85rem 1rem" }}>#</th>
                <th style={{ padding: "0.85rem 1rem" }}>Plan Name</th>
                <th style={{ padding: "0.85rem 1rem" }}>Code</th>
                <th style={{ padding: "0.85rem 1rem" }}>Duration</th>
                <th style={{ padding: "0.85rem 1rem" }}>Price / Month</th>
                <th style={{ padding: "0.85rem 1rem" }}>GST</th>
                <th style={{ padding: "0.85rem 1rem" }}>Total Price</th>
                <th style={{ padding: "0.85rem 1rem" }}>Total Users</th>
                <th style={{ padding: "0.85rem 1rem" }}>Status</th>
                <th style={{ padding: "0.85rem 1rem", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center", padding: "2.5rem", color: "#64748b" }}>
                    <i className="fa fa-spinner fa-spin fa-2x" />
                    <p style={{ margin: "0.5rem 0 0" }}>Loading plans...</p>
                  </td>
                </tr>
              ) : plans.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center", padding: "2.5rem", color: "#94a3b8" }}>
                    No subscription plans found.
                  </td>
                </tr>
              ) : (
                plans.map((p, index) => (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      backgroundColor: p.status ? "#ffffff" : "#fbfbfb",
                    }}
                  >
                    <td style={{ padding: "0.85rem 1rem", color: "#64748b" }}>{index + 1}</td>
                    <td style={{ padding: "0.85rem 1rem", fontWeight: 600, color: "#1e293b" }}>
                      {p.subscriptionName}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <span
                        style={{
                          backgroundColor: "#f1f5f9",
                          padding: "0.2rem 0.45rem",
                          borderRadius: "4px",
                          fontFamily: "monospace",
                          color: "#334155",
                        }}
                      >
                        {p.subscriptionCode}
                      </span>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", color: "#475569" }}>
                      {p.month} {p.month === 1 ? "Month" : "Months"}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>₹{p.amountPerMonth || 0}</td>
                    <td style={{ padding: "0.85rem 1rem", color: "#64748b" }}>₹{p.gst || 0}</td>
                    <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#0f172a" }}>
                      ₹{p.totalAmount || 0}
                    </td>
                    <td style={{ padding: "0.85rem 1rem", color: "#475569" }}>
                      <i className="fa fa-users text-primary" style={{ marginRight: "0.35rem" }} />
                      {p.totalUserCount || 0} {p.totalUserCount === 1 ? "user" : "users"}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.25rem 0.65rem",
                          borderRadius: "20px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          backgroundColor: p.status ? "#dcfce7" : "#fee2e2",
                          color: p.status ? "#15803d" : "#b91c1c",
                        }}
                      >
                        {p.status ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                        <button
                          onClick={() => setViewPlan(p)}
                          style={{
                            backgroundColor: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            padding: "0.35rem 0.65rem",
                            fontSize: "0.8rem",
                            color: "#334155",
                            cursor: "pointer",
                          }}
                          title="View Details"
                        >
                          <i className="fa fa-eye" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(p)}
                          style={{
                            backgroundColor: "#eff6ff",
                            border: "1px solid #bfdbfe",
                            borderRadius: "6px",
                            padding: "0.35rem 0.65rem",
                            fontSize: "0.8rem",
                            color: "#1d4ed8",
                            cursor: "pointer",
                          }}
                          title="Edit Plan"
                        >
                          <i className="fa fa-pencil" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(p)}
                          style={{
                            backgroundColor: p.status ? "#fef2f2" : "#f0fdf4",
                            border: `1px solid ${p.status ? "#fecaca" : "#bbf7d0"}`,
                            borderRadius: "6px",
                            padding: "0.35rem 0.65rem",
                            fontSize: "0.8rem",
                            color: p.status ? "#dc2626" : "#16a34a",
                            cursor: "pointer",
                          }}
                          title={p.status ? "Deactivate Plan" : "Activate Plan"}
                        >
                          <i className={`fa ${p.status ? "fa-ban" : "fa-check"}`} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Plan Modal */}
      {modalOpen && (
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
              maxWidth: "680px",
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
              <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: "#0f172a" }}>
                {isEditing ? "Edit Subscription Plan" : "Create New Subscription Plan"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: "none", border: "none", fontSize: "1.25rem", color: "#64748b", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ padding: "1.5rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Plan Name <span style={{ color: "#dc2626", fontWeight: "bold" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Professional"
                    value={formData.subscriptionName}
                    onChange={(e) => setFormData({ ...formData, subscriptionName: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Plan Code <span style={{ color: "#dc2626", fontWeight: "bold" }}>*</span> (Unique identifier)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEditing}
                    placeholder="e.g. PRO01"
                    value={formData.subscriptionCode}
                    onChange={(e) => setFormData({ ...formData, subscriptionCode: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                      backgroundColor: isEditing ? "#f1f5f9" : "#ffffff",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Price / Month (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amountPerMonth}
                    onChange={handleAmountChange}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Duration (Months)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.month}
                    onChange={handleMonthChange}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Total Amount (incl. 18% GST)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({ ...formData, totalAmount: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                      fontWeight: 600,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Subscription Type
                  </label>
                  <select
                    value={formData.subscriptionType}
                    onChange={(e) => setFormData({ ...formData, subscriptionType: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                      backgroundColor: "#ffffff",
                    }}
                  >
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="QUARTERLY">QUARTERLY</option>
                    <option value="HALF_YEARLY">HALF_YEARLY</option>
                    <option value="YEARLY">YEARLY</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Currency
                  </label>
                  <input
                    type="text"
                    placeholder="INR"
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Duration Unit
                  </label>
                  <select
                    value={formData.durationUnit}
                    onChange={(e) => setFormData({ ...formData, durationUnit: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                      backgroundColor: "#ffffff",
                    }}
                  >
                    <option value="DAY">DAY</option>
                    <option value="MONTH">MONTH</option>
                    <option value="YEAR">YEAR</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Duration Value
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.durationValue}
                    onChange={(e) => setFormData({ ...formData, durationValue: parseInt(e.target.value, 10) || 1 })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Max Branch Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.branchCount}
                    onChange={(e) => setFormData({ ...formData, branchCount: parseInt(e.target.value, 10) || 1 })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Per Branch Users
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.perBranchUser}
                    onChange={(e) => setFormData({ ...formData, perBranchUser: parseInt(e.target.value, 10) || 1 })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Total User Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.totalUserCount}
                    onChange={(e) => setFormData({ ...formData, totalUserCount: parseInt(e.target.value, 10) || 1 })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Employee Count
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.employeeCount}
                    onChange={(e) => setFormData({ ...formData, employeeCount: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Proof
                  </label>
                  <input
                    type="text"
                    placeholder="Optional proof reference"
                    value={formData.proof}
                    onChange={(e) => setFormData({ ...formData, proof: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                    Allowed API List
                  </label>
                  <input
                    type="text"
                    placeholder="Comma-separated allowed API permissions"
                    value={formData.allowedApiList}
                    onChange={(e) => setFormData({ ...formData, allowedApiList: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                  Features
                </label>
                <textarea
                  rows="2"
                  placeholder="Billing, Inventory, Invoices, Reports..."
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}>
                  Description / Marketing Summary
                </label>
                <textarea
                  rows="2"
                  placeholder="Short description of this plan..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "0.85rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Feature Toggles */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.5rem" }}>
                  Branch & Login Access
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.5rem", fontSize: "0.8rem", marginBottom: "0.9rem" }}>
                  {ACCESS_FLAGS.map(({ key, label }) => (
                    <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData[key])}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.5rem" }}>
                  Modules & Access
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.5rem", fontSize: "0.8rem", marginBottom: "0.9rem" }}>
                  {MODULE_FLAGS.map(({ key, label }) => (
                    <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData[key])}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.5rem" }}>
                  Billing & History
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.5rem", fontSize: "0.8rem", marginBottom: "0.9rem" }}>
                  {BILLING_FLAGS.map(({ key, label }) => (
                    <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData[key])}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.5rem" }}>
                  Reports
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.5rem", fontSize: "0.8rem", marginBottom: "1rem" }}>
                  {REPORT_FLAGS.map(({ key, label }) => (
                    <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData[key])}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155", margin: 0 }}>
                    Allowed Pages ({getSelectedPageIds(formData.tabId).size} / {allPages.length})
                  </label>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          tabId: allPages.map((pg) => ({ [pg.id]: pg.label })),
                        })
                      }
                      style={{
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        borderRadius: "4px",
                        padding: "0.15rem 0.5rem",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, tabId: [] })}
                      style={{
                        backgroundColor: "#f1f5f9",
                        color: "#475569",
                        border: "1px solid #cbd5e1",
                        borderRadius: "4px",
                        padding: "0.15rem 0.5rem",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.45rem", fontSize: "0.8rem", backgroundColor: "#f8fafc", padding: "0.75rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  {allPages.map((pg) => {
                    const checked = getSelectedPageIds(formData.tabId).has(pg.id);
                    return (
                      <label key={pg.id} style={{ display: "flex", alignItems: "center", gap: "0.35rem", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePageSelection(pg)}
                        />
                        <span>
                          {pg.id}. {pg.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", borderTop: "1px solid #e2e8f0", paddingTop: "1rem" }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{
                    backgroundColor: "#f1f5f9",
                    color: "#334155",
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.55rem 1.25rem",
                    fontSize: "0.85rem",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.55rem 1.5rem",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {isEditing ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Plan Modal */}
      {viewPlan && (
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
              maxWidth: "520px",
              padding: "1.5rem",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "#0f172a" }}>
                  {viewPlan.subscriptionName}
                </h3>
                <span style={{ fontSize: "0.85rem", color: "#64748b" }}>Code: {viewPlan.subscriptionCode}</span>
              </div>
              <span
                style={{
                  padding: "0.25rem 0.65rem",
                  borderRadius: "20px",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  backgroundColor: viewPlan.status ? "#dcfce7" : "#fee2e2",
                  color: viewPlan.status ? "#15803d" : "#b91c1c",
                }}
              >
                {viewPlan.status ? "ACTIVE" : "INACTIVE"}
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem", fontSize: "0.85rem", marginBottom: "1.25rem" }}>
              <div><strong>Type:</strong> {viewPlan.subscriptionType || "-"}</div>
              <div><strong>Price / Month:</strong> ₹{viewPlan.amountPerMonth}</div>
              <div><strong>Duration:</strong> {viewPlan.month} Months</div>
              <div><strong>Duration Unit / Value:</strong> {viewPlan.durationUnit || "-"} / {viewPlan.durationValue ?? "-"}</div>
              <div><strong>Currency:</strong> {viewPlan.currency || "INR"}</div>
              <div><strong>GST (18%):</strong> ₹{viewPlan.gst}</div>
              <div><strong>Total Price:</strong> ₹{viewPlan.totalAmount}</div>
              <div><strong>Max Branches:</strong> {viewPlan.branchCount || 1}</div>
              <div><strong>Multiple Branches:</strong> {(viewPlan.isMultipleBranch ?? viewPlan.multipleBranch) ? "Yes" : "No"}</div>
              <div><strong>Per Branch Users:</strong> {viewPlan.perBranchUser || 0}</div>
              <div><strong>Total Users:</strong> {viewPlan.totalUserCount || 0}</div>
              <div><strong>Employee Count:</strong> {viewPlan.employeeCount ?? 0}</div>
              <div><strong>Multi User Login:</strong> {(viewPlan.isAllowMultiUserLogin ?? viewPlan.allowMultiUserLogin) ? "Yes" : "No"}</div>
            </div>

            {viewPlan.features && (
              <div style={{ marginBottom: "0.85rem", fontSize: "0.85rem", color: "#475569" }}>
                <strong>Features:</strong> {viewPlan.features}
              </div>
            )}

            {viewPlan.description && (
              <div style={{ marginBottom: "1rem", fontSize: "0.85rem", color: "#475569" }}>
                <strong>Description:</strong> {viewPlan.description}
              </div>
            )}

            <div style={{ marginBottom: "1rem" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.45rem" }}>
                Plan Permissions
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {ALL_PERMISSION_FLAGS.map(({ key, label }) => {
                  const legacyKey = "is" + key.charAt(0).toUpperCase() + key.slice(1);
                  const enabled = Boolean(viewPlan[key] ?? viewPlan[legacyKey]);
                  return (
                    <span
                      key={key}
                      style={{
                        padding: "0.2rem 0.55rem",
                        borderRadius: "14px",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        backgroundColor: enabled ? "#dcfce7" : "#f1f5f9",
                        color: enabled ? "#15803d" : "#64748b",
                      }}
                    >
                      {enabled ? "✓ " : "✕ "}
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155", marginBottom: "0.45rem" }}>
                Allowed Pages ({Array.isArray(viewPlan.tabId) ? viewPlan.tabId.length : 0})
              </div>
              {Array.isArray(viewPlan.tabId) && viewPlan.tabId.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {viewPlan.tabId.map((entry, idx) => {
                    const pair = entry && typeof entry === "object" ? Object.entries(entry)[0] : null;
                    if (!pair) return null;
                    return (
                      <span
                        key={`${pair[0]}-${idx}`}
                        style={{
                          padding: "0.2rem 0.55rem",
                          borderRadius: "14px",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          backgroundColor: "#e0f2fe",
                          color: "#0369a1",
                        }}
                      >
                        {pair[0]}: {pair[1]}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>No pages assigned.</div>
              )}
            </div>

            <div style={{ textAlign: "right", marginTop: "1.5rem" }}>
              <button
                onClick={() => setViewPlan(null)}
                style={{
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "0.45rem 1.25rem",
                  fontSize: "0.85rem",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default SubscriptionPlans;
