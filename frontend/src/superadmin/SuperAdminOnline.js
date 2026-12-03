import React, { useEffect, useState } from "react";
import SuperAdminLayout from "./SuperAdminLayout";
import { superadminRootApi } from "./superadminApi";
import { toast } from "react-toastify";
import { printOrderSlip, downloadOrderSlipPdf } from "../components/orderSlipHelper";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
};

const getBadgeStyle = (status) => {
  const s = (status || "").toUpperCase();
  if (["SUCCESS", "ORDER_CONFIRMED", "DELIVERED", "ACTIVATED", "COMPLETED"].includes(s)) {
    return { bg: "#dcfce7", color: "#15803d" };
  }
  if (["FAILED", "CANCELLED"].includes(s)) {
    return { bg: "#fee2e2", color: "#b91c1c" };
  }
  if (["REFUNDED"].includes(s)) {
    return { bg: "#f3e8ff", color: "#7e22ce" };
  }
  if (["PROCESSING", "SHIPPED", "SCHEDULED", "CONTACTED", "ACTIVATION_PENDING"].includes(s)) {
    return { bg: "#dbeafe", color: "#1d4ed8" };
  }
  return { bg: "#fef3c7", color: "#b45309" };
};

const SuperAdminOnline = () => {
  const [activeTab, setActiveTab] = useState("ORDERS"); // ORDERS | DEMOS
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 768 : false);

  // Dashboard Stats
  const [stats, setStats] = useState({});
  const [statsLoading, setStatsLoading] = useState(true);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("ALL");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("DESC");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Order Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState("");
  const [statusRemarks, setStatusRemarks] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDestructive, setConfirmDestructive] = useState(null); // { status, remarks }

  // Demo Requests State
  const [demos, setDemos] = useState([]);
  const [demosLoading, setDemosLoading] = useState(false);
  const [demoSearchInput, setDemoSearchInput] = useState("");
  const [debouncedDemoSearch, setDebouncedDemoSearch] = useState("");
  const [demoStatusFilter, setDemoStatusFilter] = useState("ALL");
  const [demoDateFilter, setDemoDateFilter] = useState("ALL");
  const [demoPage, setDemoPage] = useState(0);
  const [demoTotalPages, setDemoTotalPages] = useState(0);
  const [selectedDemo, setSelectedDemo] = useState(null);
  const [demoNextStatus, setDemoNextStatus] = useState("");
  const [demoRemarks, setDemoRemarks] = useState("");
  const [demoScheduleDate, setDemoScheduleDate] = useState("");
  const [demoScheduleTime, setDemoScheduleTime] = useState("");
  const [updatingDemo, setUpdatingDemo] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Debounce searches
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedDemoSearch(demoSearchInput);
      setDemoPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [demoSearchInput]);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (activeTab === "ORDERS") {
      fetchOrders();
    } else {
      fetchDemos();
    }
  }, [
    activeTab,
    debouncedSearch,
    paymentStatusFilter,
    orderStatusFilter,
    dateFilter,
    customStart,
    customEnd,
    sortBy,
    sortDir,
    page,
    debouncedDemoSearch,
    demoStatusFilter,
    demoDateFilter,
    demoPage,
  ]);

  const fetchDashboardStats = async () => {
    setStatsLoading(true);
    try {
      const res = await superadminRootApi.get("/online/dashboard");
      setStats(res?.data?.data || {});
    } catch (err) {
      toast.error("Failed to load online dashboard stats.");
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const params = {
        page,
        size: 10,
        sortBy,
        sortDir,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (paymentStatusFilter !== "ALL") params.paymentStatus = paymentStatusFilter;
      if (orderStatusFilter !== "ALL") params.orderStatus = orderStatusFilter;
      if (dateFilter !== "ALL") params.dateFilter = dateFilter;
      if (dateFilter === "CUSTOM") {
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;
      }

      const res = await superadminRootApi.get("/online/orders", { params });
      const data = res?.data?.data || {};
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast.error("Failed to fetch online orders.");
    } finally {
      setOrdersLoading(false);
    }
  };

  const fetchDemos = async () => {
    setDemosLoading(true);
    try {
      const params = { page: demoPage, size: 10 };
      if (debouncedDemoSearch) params.search = debouncedDemoSearch;
      if (demoStatusFilter !== "ALL") params.status = demoStatusFilter;
      if (demoDateFilter !== "ALL") params.dateFilter = demoDateFilter;

      const res = await superadminRootApi.get("/demo-requests", { params });
      const data = res?.data?.data || {};
      setDemos(data.demoRequests || []);
      setDemoTotalPages(data.totalPages || 0);
    } catch (err) {
      toast.error("Failed to fetch demo requests.");
    } finally {
      setDemosLoading(false);
    }
  };

  const handleViewOrder = async (orderId) => {
    setDetailLoading(true);
    setSelectedOrder({ id: orderId });
    try {
      const res = await superadminRootApi.get(`/online/orders/${orderId}`);
      const detail = res?.data?.data;
      setSelectedOrder(detail);
      setNextStatus(detail?.allowedNextStatuses?.[0] || "");
      setStatusRemarks("");
    } catch (err) {
      toast.error("Failed to load order details.");
      setSelectedOrder(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRequestStatusUpdate = () => {
    if (!nextStatus) {
      toast.warning("Please select a status.");
      return;
    }
    if (["CANCELLED", "REFUNDED"].includes(nextStatus)) {
      setConfirmDestructive({ status: nextStatus, remarks: statusRemarks });
    } else {
      executeStatusUpdate(nextStatus, statusRemarks);
    }
  };

  const executeStatusUpdate = async (statusToSet, remarksToSet) => {
    if (!selectedOrder?.id) return;
    setUpdatingStatus(true);
    try {
      const res = await superadminRootApi.put(`/online/orders/${selectedOrder.id}/status`, {
        status: statusToSet,
        remarks: remarksToSet,
      });
      const updated = res?.data?.data;
      setSelectedOrder(updated);
      setNextStatus(updated?.allowedNextStatuses?.[0] || "");
      setStatusRemarks("");
      setConfirmDestructive(null);
      toast.success(res?.data?.message || "Order status updated.");
      fetchOrders();
      fetchDashboardStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUpdateDemoStatus = async () => {
    if (!selectedDemo?.id || !demoNextStatus) return;
    setUpdatingDemo(true);
    try {
      const payload = {
        status: demoNextStatus,
        remarks: demoRemarks,
      };
      if (demoScheduleDate) payload.preferredDate = demoScheduleDate;
      if (demoScheduleTime) payload.preferredTime = demoScheduleTime;
      const res = await superadminRootApi.put(`/demo-requests/${selectedDemo.id}/status`, payload);
      toast.success(
        demoNextStatus === "SCHEDULED" && selectedDemo.email
          ? `Demo scheduled & confirmation email queued for ${selectedDemo.email}`
          : res?.data?.message || "Demo status updated."
      );
      setSelectedDemo(null);
      fetchDemos();
      fetchDashboardStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update demo status.");
    } finally {
      setUpdatingDemo(false);
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(col);
      setSortDir("DESC");
    }
    setPage(0);
  };

  const summaryCards = [
    { label: "Total Orders", value: stats.totalOrders || 0, color: "#2563eb", bg: "#eff6ff", icon: "fa-shopping-bag" },
    { label: "Pending Orders", value: stats.pendingOrders || 0, color: "#f59e0b", bg: "#fffbeb", icon: "fa-clock-o" },
    { label: "Paid Orders", value: stats.paidOrders || 0, color: "#10b981", bg: "#ecfdf5", icon: "fa-check-circle" },
    { label: "Processing Orders", value: stats.processingOrders || 0, color: "#0284c7", bg: "#e0f2fe", icon: "fa-cogs" },
    { label: "Completed Orders", value: stats.completedOrders || 0, color: "#16a34a", bg: "#dcfce7", icon: "fa-trophy" },
    { label: "Cancelled Orders", value: stats.cancelledOrders || 0, color: "#dc2626", bg: "#fee2e2", icon: "fa-times-circle" },
    { label: "Today's Orders", value: stats.todaysOrders || 0, color: "#7c3aed", bg: "#f5f3ff", icon: "fa-calendar" },
    { label: "Today's Revenue", value: formatCurrency(stats.todaysRevenue || 0), color: "#0f766e", bg: "#ccfbf1", icon: "fa-inr" },
  ];

  return (
    <SuperAdminLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.55rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
            Online Orders &amp; Demo Requests
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Manage website hardware/software orders, Razorpay payments, and free demo inquiries
          </p>
        </div>
        <button
          onClick={() => {
            fetchDashboardStats();
            activeTab === "ORDERS" ? fetchOrders() : fetchDemos();
          }}
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "0.45rem 0.9rem",
            fontWeight: 600,
            fontSize: "0.85rem",
            color: "#334155",
            cursor: "pointer",
          }}
        >
          <i className={`fa fa-refresh ${statsLoading ? "fa-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* 8 Summary Dashboard Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "0.9rem",
          marginBottom: "1.25rem",
        }}
      >
        {summaryCards.map((c) => (
          <div
            key={c.label}
            style={{
              backgroundColor: "#ffffff",
              padding: "1rem 1.15rem",
              borderRadius: "12px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              borderLeft: `5px solid ${c.color}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                {c.label}
              </div>
              <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
                {c.value}
              </div>
            </div>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                backgroundColor: c.bg,
                color: c.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.1rem",
                flexShrink: 0,
              }}
            >
              <i className={`fa ${c.icon}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <button
          onClick={() => setActiveTab("ORDERS")}
          style={{
            padding: "0.55rem 1.15rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            backgroundColor: activeTab === "ORDERS" ? "#2563eb" : "#ffffff",
            color: activeTab === "ORDERS" ? "#ffffff" : "#475569",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          <i className="fa fa-shopping-cart me-2" />
          Online Orders ({stats.totalOrders || 0})
        </button>
        <button
          onClick={() => setActiveTab("DEMOS")}
          style={{
            padding: "0.55rem 1.15rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            backgroundColor: activeTab === "DEMOS" ? "#2563eb" : "#ffffff",
            color: activeTab === "DEMOS" ? "#ffffff" : "#475569",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          <i className="fa fa-laptop me-2" />
          Demo Requests ({stats.totalDemos || 0})
          {(stats.newDemos || 0) > 0 && (
            <span className="badge bg-warning text-dark ms-2">{stats.newDemos} New</span>
          )}
        </button>
      </div>

      {/* ================= ORDERS TAB ================= */}
      {activeTab === "ORDERS" && (
        <>
          {/* Filters */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "1rem",
              marginBottom: "1rem",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-4">
                <label className="form-label small fw-bold mb-1">Search</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Order ID, Name, Mobile, Email, Payment ID..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              <div className="col-6 col-md-2">
                <label className="form-label small fw-bold mb-1">Payment Status</label>
                <select
                  className="form-select form-select-sm"
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="SUCCESS">Success</option>
                  <option value="FAILED">Failed</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div className="col-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Order Status</label>
                <select
                  className="form-select form-select-sm"
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="SHIPPED">Shipped</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="ACTIVATION_PENDING">Activation Pending</option>
                  <option value="ACTIVATED">Activated</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label className="form-label small fw-bold mb-1">Date Filter</label>
                <select
                  className="form-select form-select-sm"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All Dates</option>
                  <option value="TODAY">Today</option>
                  <option value="YESTERDAY">Yesterday</option>
                  <option value="LAST_7_DAYS">Last 7 Days</option>
                  <option value="LAST_30_DAYS">Last 30 Days</option>
                  <option value="CUSTOM">Custom Date Range</option>
                </select>
              </div>

              {dateFilter === "CUSTOM" && (
                <>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-bold mb-1">Start Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={customStart}
                      onChange={(e) => {
                        setCustomStart(e.target.value);
                        setPage(0);
                      }}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-bold mb-1">End Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={customEnd}
                      onChange={(e) => {
                        setCustomEnd(e.target.value);
                        setPage(0);
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Orders List: Mobile Cards vs Desktop Table */}
          {ordersLoading ? (
            <div className="bg-white rounded-3 p-5 text-center shadow-sm">
              <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              <p className="text-muted mt-2 mb-0">Loading online orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-3 p-5 text-center shadow-sm text-muted">
              No online orders found matching your filters.
            </div>
          ) : isMobile ? (
            <div className="d-flex flex-column gap-2">
              {orders.map((o) => {
                const pStyle = getBadgeStyle(o.paymentStatus);
                const oStyle = getBadgeStyle(o.orderStatus);
                return (
                  <div key={o.id} className="bg-white rounded-3 p-3 shadow-sm border">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <strong className="text-primary">{o.orderNumber}</strong>
                        <div className="small text-muted">{formatDate(o.createdAt)}</div>
                      </div>
                      <strong className="text-dark">{formatCurrency(o.totalAmount)}</strong>
                    </div>
                    <div className="small mb-2">
                      <div><strong>{o.customerName}</strong> {o.companyName ? `(${o.companyName})` : ""}</div>
                      <div className="text-muted">{o.mobile}</div>
                      <div className="text-muted mt-1">{(o.productSummaries || []).join(", ")}</div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <div className="d-flex gap-1 flex-wrap">
                        <span style={{ background: pStyle.bg, color: pStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                          {o.paymentStatus}
                        </span>
                        <span style={{ background: oStyle.bg, color: oStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                          {o.orderStatus}
                        </span>
                      </div>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ minHeight: "36px" }}
                        onClick={() => handleViewOrder(o.id)}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", overflow: "hidden" }}>
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0" style={{ fontSize: "0.82rem" }}>
                  <thead className="table-light">
                    <tr>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("orderNumber")}>
                        Order ID {sortBy === "orderNumber" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("createdAt")}>
                        Order Date {sortBy === "createdAt" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("customerName")}>
                        Customer Name
                      </th>
                      <th>Company</th>
                      <th>Mobile</th>
                      <th>Products</th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("totalAmount")}>
                        Amount {sortBy === "totalAmount" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th>Payment Status</th>
                      <th>Order Status</th>
                      <th>Payment ID</th>
                      <th>Source</th>
                      <th>Created Date</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => {
                      const pStyle = getBadgeStyle(o.paymentStatus);
                      const oStyle = getBadgeStyle(o.orderStatus);
                      return (
                        <tr key={o.id}>
                          <td className="fw-bold text-primary text-nowrap">{o.orderNumber}</td>
                          <td className="text-nowrap">{formatDate(o.orderDate)}</td>
                          <td className="fw-semibold">{o.customerName}</td>
                          <td>{o.companyName || "-"}</td>
                          <td>{o.mobile}</td>
                          <td style={{ maxWidth: "220px" }}>
                            {(o.productSummaries || []).map((ps, i) => (
                              <div key={i} className="text-truncate" title={ps}>
                                {ps}
                              </div>
                            ))}
                          </td>
                          <td className="fw-bold text-nowrap">{formatCurrency(o.totalAmount)}</td>
                          <td>
                            <span style={{ background: pStyle.bg, color: pStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                              {o.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <span style={{ background: oStyle.bg, color: oStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600, whiteSpace: "nowrap" }}>
                              {o.orderStatus}
                            </span>
                          </td>
                          <td className="font-monospace" style={{ fontSize: "11px" }}>{o.paymentId || "-"}</td>
                          <td>
                            <span className="badge bg-light text-dark border">{o.source || "WEB_ONLINE"}</span>
                          </td>
                          <td className="text-nowrap">{formatDate(o.createdAt)}</td>
                          <td className="text-center">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleViewOrder(o.id)}
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 0 && (
            <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
              <small className="text-muted">
                Showing page {page + 1} of {totalPages} ({totalElements} orders)
              </small>
              <div className="btn-group btn-group-sm">
                <button
                  className="btn btn-outline-secondary"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-outline-secondary"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= DEMO REQUESTS TAB ================= */}
      {activeTab === "DEMOS" && (
        <>
          <div className="bg-white rounded-3 p-3 mb-3 shadow-sm">
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-5">
                <label className="form-label small fw-bold mb-1">Search Demo Requests</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Request ID, Name, Company, Mobile, Email, City..."
                  value={demoSearchInput}
                  onChange={(e) => setDemoSearchInput(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Status</label>
                <select
                  className="form-select form-select-sm"
                  value={demoStatusFilter}
                  onChange={(e) => {
                    setDemoStatusFilter(e.target.value);
                    setDemoPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small fw-bold mb-1">Date Filter</label>
                <select
                  className="form-select form-select-sm"
                  value={demoDateFilter}
                  onChange={(e) => {
                    setDemoDateFilter(e.target.value);
                    setDemoPage(0);
                  }}
                >
                  <option value="ALL">All Dates</option>
                  <option value="TODAY">Today</option>
                  <option value="YESTERDAY">Yesterday</option>
                  <option value="LAST_7_DAYS">Last 7 Days</option>
                  <option value="LAST_30_DAYS">Last 30 Days</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3 shadow-sm overflow-hidden">
            {demosLoading ? (
              <div className="p-5 text-center">
                <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              </div>
            ) : demos.length === 0 ? (
              <div className="p-5 text-center text-muted">No demo requests found.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0" style={{ fontSize: "0.83rem" }}>
                  <thead className="table-light">
                    <tr>
                      <th>Request ID</th>
                      <th>Customer</th>
                      <th>Company</th>
                      <th>Mobile / WhatsApp</th>
                      <th>Location</th>
                      <th>Preferred Schedule</th>
                      <th>Demo Mode</th>
                      <th>Status</th>
                      <th>Created At</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demos.map((d) => {
                      const st = getBadgeStyle(d.status);
                      return (
                        <tr key={d.id}>
                          <td className="fw-bold text-primary text-nowrap">{d.requestNumber}</td>
                          <td>
                            <div className="fw-semibold">{d.name}</div>
                            <small className="text-muted">{d.email || "-"}</small>
                          </td>
                          <td>{d.companyName || "-"}</td>
                          <td>
                            <div>{d.mobile}</div>
                            {d.whatsapp && d.whatsapp !== d.mobile && (
                              <small className="text-success">WA: {d.whatsapp}</small>
                            )}
                          </td>
                          <td>
                            <div>{[d.city, d.state].filter(Boolean).join(", ") || "-"}</div>
                            {d.address && (
                              <small className="text-muted text-truncate d-block" style={{ maxWidth: "180px" }} title={d.address}>
                                {d.address}
                              </small>
                            )}
                          </td>
                          <td className="text-nowrap">
                            {d.preferredDate || "-"} {d.preferredTime ? `(${d.preferredTime})` : ""}
                          </td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                background: (d.demoMode || "").toLowerCase() === "offline" ? "#fef3c7" : "#dbeafe",
                                color: (d.demoMode || "").toLowerCase() === "offline" ? "#92400e" : "#1e40af",
                                fontWeight: 600,
                              }}
                            >
                              {d.demoMode || d.productInterest || "Online"}
                            </span>
                          </td>
                          <td>
                            <span style={{ background: st.bg, color: st.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                              {d.status}
                            </span>
                          </td>
                          <td className="text-nowrap">{formatDate(d.createdAt)}</td>
                          <td className="text-center">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => {
                                setSelectedDemo(d);
                                setDemoNextStatus(d.status);
                                setDemoRemarks(d.remarks || "");
                                setDemoScheduleDate(d.preferredDate || "");
                                setDemoScheduleTime(d.preferredTime || "");
                              }}
                            >
                              Manage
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

          {demoTotalPages > 1 && (
            <div className="d-flex justify-content-end mt-3">
              <div className="btn-group btn-group-sm">
                <button
                  className="btn btn-outline-secondary"
                  disabled={demoPage === 0}
                  onClick={() => setDemoPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-outline-secondary"
                  disabled={demoPage + 1 >= demoTotalPages}
                  onClick={() => setDemoPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= ORDER DETAILS MODAL ================= */}
      {selectedOrder && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1060,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px",
          }}
        >
          <div className="bg-white rounded-4 shadow-lg w-100" style={{ maxWidth: "920px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex justify-content-between align-items-center p-3 px-4 border-bottom sticky-top bg-white">
              <div>
                <h5 className="fw-bold mb-0">
                  Order Details {selectedOrder.orderNumber ? `— ${selectedOrder.orderNumber}` : ""}
                </h5>
                <small className="text-muted">{selectedOrder.orderType || ""}</small>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {selectedOrder.orderNumber && !detailLoading && (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => printOrderSlip(selectedOrder)}
                    >
                      Print Slip
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      onClick={() => downloadOrderSlipPdf(selectedOrder)}
                    >
                      Download PDF
                    </button>
                  </>
                )}
                <button className="btn btn-light btn-sm" onClick={() => setSelectedOrder(null)}>
                  &times; Close
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="p-5 text-center">
                <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              </div>
            ) : (
              <div className="p-3 p-md-4">
                <div className="row g-3 mb-3">
                  {/* Customer Info */}
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100 bg-light">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Customer Information</h6>
                      <div className="small">
                        <div><strong>Name:</strong> {selectedOrder.customerName}</div>
                        <div><strong>Company:</strong> {selectedOrder.companyName || "-"}</div>
                        <div><strong>Mobile:</strong> {selectedOrder.mobile}</div>
                        <div><strong>WhatsApp:</strong> {selectedOrder.whatsapp || "-"}</div>
                        <div><strong>Email:</strong> {selectedOrder.email || "-"}</div>
                        <div>
                          <strong>Address:</strong>{" "}
                          {[selectedOrder.address, selectedOrder.city, selectedOrder.state, selectedOrder.pincode]
                            .filter(Boolean)
                            .join(", ") || "-"}
                        </div>
                        <div><strong>GST:</strong> {selectedOrder.gstNumber || "-"}</div>
                        {selectedOrder.additionalRequirement && (
                          <div><strong>Notes:</strong> {selectedOrder.additionalRequirement}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Payment Info */}
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100 bg-light">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Payment Information</h6>
                      <div className="small">
                        <div><strong>Payment ID:</strong> <code>{selectedOrder.paymentId || "-"}</code></div>
                        <div>
                          <strong>Transaction ID:</strong>{" "}
                          <code>{selectedOrder.payments?.[0]?.transactionId || selectedOrder.paymentId || "-"}</code>
                        </div>
                        <div><strong>Gateway:</strong> {selectedOrder.payments?.[0]?.gateway || "RAZORPAY"}</div>
                        <div><strong>Payment Status:</strong> <strong>{selectedOrder.paymentStatus}</strong></div>
                        <div>
                          <strong>Payment Date:</strong>{" "}
                          {formatDate(selectedOrder.payments?.[0]?.paymentTimestamp || selectedOrder.payments?.[0]?.createdAt)}
                        </div>
                        <div><strong>Amount:</strong> <strong className="text-success">{formatCurrency(selectedOrder.totalAmount)}</strong></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order Items & Price Breakdown */}
                <div className="border rounded-3 p-3 mb-3">
                  <h6 className="fw-bold text-primary small text-uppercase mb-2">Order Information</h6>
                  <div className="table-responsive">
                    <table className="table table-sm mb-2" style={{ fontSize: "0.82rem" }}>
                      <thead className="table-light">
                        <tr>
                          <th>Product</th>
                          <th>Details / Variant</th>
                          <th className="text-center">Qty</th>
                          <th className="text-end">Unit Price</th>
                          <th className="text-end">Discount</th>
                          <th className="text-end">GST</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedOrder.items || []).map((item) => (
                          <tr key={item.id}>
                            <td className="fw-semibold">{item.productName}</td>
                            <td>
                              {item.productType}
                              {item.platform && item.platform !== "NONE" ? ` • ${item.platform}` : ""}
                              {item.brand ? ` • ${item.brand} ${item.model || ""}` : ""}
                              {item.configuration ? ` (${item.configuration})` : ""}
                            </td>
                            <td className="text-center">{item.quantity}</td>
                            <td className="text-end">{formatCurrency(item.unitPrice)}</td>
                            <td className="text-end text-success">{formatCurrency(item.discountAmount)}</td>
                            <td className="text-end">{formatCurrency(item.taxAmount)}</td>
                            <td className="text-end fw-bold">{formatCurrency(item.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="d-flex justify-content-end gap-4 flex-wrap small pt-2 border-top">
                    <span>Subtotal: <strong>{formatCurrency(selectedOrder.subtotal)}</strong></span>
                    <span>Discount: <strong className="text-success">- {formatCurrency(selectedOrder.discount)}</strong></span>
                    <span>GST: <strong>{formatCurrency(selectedOrder.tax)}</strong></span>
                    <span>Delivery: <strong>{formatCurrency(selectedOrder.deliveryCharge)}</strong></span>
                    <span>Total: <strong className="text-primary fs-6">{formatCurrency(selectedOrder.totalAmount)}</strong></span>
                  </div>
                </div>

                {/* Order Status Update + History */}
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Update Order Status</h6>
                      <div className="small mb-2">
                        Current Status:{" "}
                        <span className="badge bg-primary">{selectedOrder.orderStatus}</span>
                        {selectedOrder.updatedBy && (
                          <span className="text-muted ms-2">by {selectedOrder.updatedBy}</span>
                        )}
                      </div>

                      {selectedOrder.allowedNextStatuses && selectedOrder.allowedNextStatuses.length > 0 ? (
                        <>
                          <select
                            className="form-select form-select-sm mb-2"
                            value={nextStatus}
                            onChange={(e) => setNextStatus(e.target.value)}
                          >
                            {selectedOrder.allowedNextStatuses.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            className="form-control form-control-sm mb-2"
                            placeholder="Remarks (optional)"
                            value={statusRemarks}
                            onChange={(e) => setStatusRemarks(e.target.value)}
                          />
                          <button
                            className={`btn btn-sm w-100 ${
                              ["CANCELLED", "REFUNDED"].includes(nextStatus) ? "btn-danger" : "btn-primary"
                            }`}
                            disabled={updatingStatus}
                            onClick={handleRequestStatusUpdate}
                          >
                            {updatingStatus ? "Updating..." : "Update Order Status"}
                          </button>
                        </>
                      ) : (
                        <div className="text-muted small">This order has reached a terminal status.</div>
                      )}
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Status History</h6>
                      <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                        {(selectedOrder.statusHistory || []).map((h) => (
                          <div key={h.id} className="border-start border-2 border-primary ps-2 mb-2 small">
                            <div className="fw-bold">{h.status}</div>
                            <div className="text-muted">{h.remarks}</div>
                            <div className="text-muted" style={{ fontSize: "11px" }}>
                              {h.changedBy} • {formatDate(h.changedAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Destructive Action Confirmation Dialog */}
      {confirmDestructive && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1070,
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div className="bg-white rounded-4 shadow-lg p-4" style={{ maxWidth: "420px", width: "100%" }}>
            <h5 className="fw-bold text-danger mb-2">Confirm {confirmDestructive.status}</h5>
            <p className="small text-muted mb-3">
              Are you sure you want to mark order <strong>{selectedOrder?.orderNumber}</strong> as{" "}
              <strong>{confirmDestructive.status}</strong>? This action is audited and cannot be easily undone.
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-light border btn-sm px-3"
                disabled={updatingStatus}
                onClick={() => setConfirmDestructive(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger btn-sm px-3"
                disabled={updatingStatus}
                onClick={() => executeStatusUpdate(confirmDestructive.status, confirmDestructive.remarks)}
              >
                {updatingStatus ? "Processing..." : `Yes, Mark ${confirmDestructive.status}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demo Manage Modal */}
      {selectedDemo && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1060,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div className="bg-white rounded-4 shadow-lg p-4" style={{ maxWidth: "500px", width: "100%" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Demo Request {selectedDemo.requestNumber}</h5>
              <button className="btn btn-light btn-sm" onClick={() => setSelectedDemo(null)}>
                &times;
              </button>
            </div>
            <div className="small bg-light rounded-3 p-3 mb-3">
              <div><strong>Name:</strong> {selectedDemo.name}</div>
              <div><strong>Company:</strong> {selectedDemo.companyName || "-"}</div>
              <div><strong>Mobile:</strong> {selectedDemo.mobile} | <strong>WA:</strong> {selectedDemo.whatsapp || "-"}</div>
              <div><strong>Email:</strong> {selectedDemo.email || "-"}</div>
              <div><strong>Address:</strong> {[selectedDemo.address, selectedDemo.city, selectedDemo.state].filter(Boolean).join(", ") || "-"}</div>
              <div><strong>Demo Mode:</strong> {selectedDemo.demoMode || selectedDemo.productInterest || "Online"}</div>
              <div><strong>Schedule:</strong> {selectedDemo.preferredDate || "-"} {selectedDemo.preferredTime || ""}</div>
              <div><strong>Message:</strong> {selectedDemo.message || "-"}</div>
            </div>
            <label className="form-label small fw-bold mb-1">Update Status</label>
            <select
              className="form-select form-select-sm mb-2"
              value={demoNextStatus}
              onChange={(e) => setDemoNextStatus(e.target.value)}
            >
              {["NEW", "CONTACTED", "SCHEDULED", "COMPLETED", "CANCELLED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {demoNextStatus === "SCHEDULED" && (
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-bold mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={demoScheduleDate}
                    onChange={(e) => setDemoScheduleDate(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold mb-1">Scheduled Time Slot</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={demoScheduleTime}
                    onChange={(e) => setDemoScheduleTime(e.target.value)}
                    placeholder="e.g. 11:00 AM - 12:00 PM"
                  />
                </div>
                {selectedDemo.email && (
                  <div className="col-12">
                    <div className="small text-primary bg-light border rounded-2 px-2 py-1">
                      <i className="fa fa-envelope me-1" />
                      Schedule details email will be sent to <strong>{selectedDemo.email}</strong>.
                    </div>
                  </div>
                )}
              </div>
            )}

            <label className="form-label small fw-bold mb-1">Remarks / Schedule Notes</label>
            <textarea
              className="form-control form-control-sm mb-3"
              rows={2}
              value={demoRemarks}
              onChange={(e) => setDemoRemarks(e.target.value)}
              placeholder="Meeting link, specialist name, or demo schedule confirmation..."
            />
            <div className="d-flex justify-content-end gap-2">
              <button className="btn btn-light border btn-sm" onClick={() => setSelectedDemo(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm px-3"
                disabled={updatingDemo}
                onClick={handleUpdateDemoStatus}
              >
                {updatingDemo ? "Saving..." : "Save Status"}
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default SuperAdminOnline;
