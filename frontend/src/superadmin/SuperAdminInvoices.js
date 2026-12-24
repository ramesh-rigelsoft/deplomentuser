import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import SuperAdminLayout from "./SuperAdminLayout";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";
import { printPaymentSlip, DEFAULT_SUPPLIER } from "../utils/printPaymentSlip";

const money = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDateTime = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return String(dateStr);
  }
};

const formatDateOnly = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch (e) {
    return String(dateStr);
  }
};

const CATEGORY_OPTIONS = ["ALL", "Subscription Plan", "Custom Service Offer", "Online Order"];

const SuperAdminInvoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({
    totalInvoices: 0,
    totalTaxableValue: 0,
    totalCgst: 0,
    totalSgst: 0,
    totalIgst: 0,
    totalGst: 0,
    totalDiscount: 0,
    totalPayableAmount: 0,
  });
  const [supplier, setSupplier] = useState(DEFAULT_SUPPLIER);
  const [invoiceSeq, setInvoiceSeq] = useState(null);
  const [editingSeq, setEditingSeq] = useState(false);
  const [seqDraft, setSeqDraft] = useState("");
  const [savingSeq, setSavingSeq] = useState(false);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [financialYear, setFinancialYear] = useState("");
  const [currentFy, setCurrentFy] = useState("");
  const [availableFys, setAvailableFys] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [exporting, setExporting] = useState(false);
  const [pagination, setPagination] = useState({
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
    from: 0,
    to: 0,
  });

  useEffect(() => {
    fetchInvoices({ page: 0 });
  }, [categoryFilter, pageSize]);

  const buildFilterParams = (overrides = {}) => {
    const qSearch = overrides.search !== undefined ? overrides.search : search;
    const qCat = overrides.category !== undefined ? overrides.category : categoryFilter;
    const qFy = overrides.financialYear !== undefined ? overrides.financialYear : financialYear;
    const qStart = overrides.startDate !== undefined ? overrides.startDate : startDate;
    const qEnd = overrides.endDate !== undefined ? overrides.endDate : endDate;

    const params = new URLSearchParams();
    if (qSearch && qSearch.trim()) params.set("search", qSearch.trim());
    if (qCat && qCat !== "ALL") params.set("category", qCat);
    if (qFy && qFy.trim()) params.set("financialYear", qFy.trim());
    if (qStart) params.set("startDate", qStart);
    if (qEnd) params.set("endDate", qEnd);
    return params;
  };

  const fetchInvoices = async (overrides = {}) => {
    setLoading(true);
    try {
      const targetPage = overrides.page !== undefined ? overrides.page : page;
      const targetSize = overrides.size !== undefined ? overrides.size : pageSize;

      const params = buildFilterParams(overrides);
      params.set("page", String(targetPage));
      params.set("size", String(targetSize));

      const url = `/invoices?${params.toString()}`;
      const res = await superadminApi.get(url);
      const data = res?.data?.data || {};
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      if (data.summary) setSummary(data.summary);
      if (data.supplier) setSupplier({ ...DEFAULT_SUPPLIER, ...data.supplier });
      if (data.invoiceSequence) setInvoiceSeq(data.invoiceSequence);
      if (data.currentFinancialYear) setCurrentFy(data.currentFinancialYear);
      if (data.selectedFinancialYear) setFinancialYear(data.selectedFinancialYear);
      if (Array.isArray(data.availableFinancialYears) && data.availableFinancialYears.length > 0) {
        setAvailableFys((prev) => {
          const merged = Array.from(new Set([...(prev || []), ...data.availableFinancialYears]));
          return merged.sort((a, b) => String(b).localeCompare(String(a)));
        });
      }
      if (data.pagination) {
        setPagination(data.pagination);
        setPage(data.pagination.page || 0);
      } else {
        setPage(targetPage);
      }
    } catch (err) {
      console.error("Error fetching invoices:", err);
      toast.error(err?.response?.data?.message || "Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchInvoices({ page: 0 });
  };

  const handleFyChange = (nextFy) => {
    setFinancialYear(nextFy);
    setPage(0);
    fetchInvoices({ page: 0, financialYear: nextFy });
  };

  const handleReset = () => {
    const resetFy = currentFy || "";
    setSearch("");
    setCategoryFilter("ALL");
    setFinancialYear(resetFy);
    setStartDate("");
    setEndDate("");
    setPage(0);
    fetchInvoices({ search: "", category: "ALL", financialYear: resetFy, startDate: "", endDate: "", page: 0 });
  };

  const computeNextPreview = (inputVal, seqInfo) => {
    const fy = seqInfo?.financialYear || "26-27";
    const raw = String(inputVal || "").trim().toUpperCase();
    if (!raw) return null;
    let num = null;
    if (raw.startsWith("RA/")) {
      const m = raw.match(new RegExp(`^RA/${fy}/(\\d{1,7})$`));
      if (m) num = parseInt(m[1], 10);
    } else if (/^\d{1,7}$/.test(raw)) {
      num = parseInt(raw, 10);
    }
    if (num === null || Number.isNaN(num)) return null;
    return `RA/${fy}/${String(num + 1).padStart(5, "0")}`;
  };

  const handleSaveSequence = async (e) => {
    e.preventDefault();
    if (!seqDraft.trim()) {
      toast.error("Please enter last invoice number or sequence digits.");
      return;
    }
    setSavingSeq(true);
    try {
      const res = await superadminApi.put("/invoices/sequence", {
        lastInvoiceNo: seqDraft.trim().toUpperCase(),
      });
      const updated = res?.data?.data;
      if (updated) setInvoiceSeq(updated);
      setEditingSeq(false);
      toast.success(res?.data?.message || "Last invoice number updated.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update last invoice number.");
    } finally {
      setSavingSeq(false);
    }
  };

  const handlePrintInvoice = (inv) => {
    const durationText =
      inv.durationMonths > 0
        ? `${inv.durationMonths} ${Number(inv.durationMonths) === 1 ? "month" : "months"}`
        : inv.categoryType === "Custom Service Offer"
          ? "One-time service"
          : "-";
    printPaymentSlip({
      supplier,
      companyName: supplier.legalName,
      companyGstin: supplier.gstin,
      companyEmail: supplier.email,
      type: inv.categoryType,
      status: inv.status || "PAID",
      invoiceNumber: inv.invoiceNo,
      invoiceDate: inv.invoiceDate,
      receiptNo: inv.invoiceNo,
      paymentId: inv.paymentRef,
      orderId: inv.orderRef,
      paidAt: inv.invoiceDate,
      branchCode: inv.branchCode,
      branchName: inv.shopName,
      customer: {
        name: inv.ownerName,
        branchName: inv.shopName !== inv.ownerName ? inv.shopName : "",
        email: inv.ownerEmail,
        mobile: inv.ownerMobile,
        address: inv.customerAddress,
        city: inv.customerCity,
        state: inv.customerState,
        pincode: inv.customerPincode,
        gstin: inv.customerGstin === "Unregistered" ? "" : inv.customerGstin,
      },
      title: inv.itemTitle,
      code: inv.itemCode,
      hsnSac: inv.hsnSac || "998314",
      durationText,
      month: inv.durationMonths || 0,
      amountPerMonth: inv.amountPerMonth || 0,
      gstPercent: inv.gstRate || 18,
      originalAmount: inv.originalAmount || inv.payableAmount,
      discountAmount: inv.discountAmount || 0,
      couponCode: inv.couponCode || "",
      amountPaid: inv.payableAmount,
    });
  };

  const handleDownloadExcel = async () => {
    setExporting(true);
    try {
      const params = buildFilterParams();
      params.set("exportAll", "true");
      const res = await superadminApi.get(`/invoices?${params.toString()}`);
      const data = res?.data?.data || {};
      const exportRows = Array.isArray(data.invoices) ? data.invoices : invoices;
      const exportSummary = data.summary || summary;
      const exportSupplier = data.supplier ? { ...DEFAULT_SUPPLIER, ...data.supplier } : supplier;

      if (!exportRows || exportRows.length === 0) {
        toast.warning("No invoices available to export.");
        return;
      }

      const rows = exportRows.map((inv, idx) => ({
        "Sr No": idx + 1,
        "Invoice No": inv.invoiceNo || "-",
        "Invoice Date": formatDateOnly(inv.invoiceDate),
        "Financial Year": inv.financialYear ? `FY ${inv.financialYear}` : activeFyCode === "ALL" ? "-" : `FY ${activeFyCode}`,
        "Shop Name": inv.shopName || "-",
        "Branch Code": inv.branchCode || "-",
        "Owner Name": inv.ownerName || "-",
        "Owner Email": inv.ownerEmail || "-",
        "Owner Mobile": inv.ownerMobile || "-",
        "Customer GSTIN": inv.customerGstin || "Unregistered",
        "Place of Supply": inv.placeOfSupply || "-",
        "Category Type": inv.categoryType || "-",
        "Plan / Service": inv.itemTitle || "-",
        "Item Code": inv.itemCode || "-",
        "HSN / SAC": inv.hsnSac || "998314",
        "Tax Type": inv.taxType || "-",
        "Original Amount (INR)": Number(inv.originalAmount || 0),
        "Discount (INR)": Number(inv.discountAmount || 0),
        "Coupon Code": inv.couponCode || "",
        "Taxable Value (INR)": Number(inv.taxableValue || 0),
        "GST %": Number(inv.gstRate || 18),
        "CGST (INR)": Number(inv.cgstAmount || 0),
        "SGST (INR)": Number(inv.sgstAmount || 0),
        "IGST (INR)": Number(inv.igstAmount || 0),
        "Total GST (INR)": Number(inv.gstAmount || 0),
        "Payable Amount (INR)": Number(inv.payableAmount || 0),
        "Gateway": inv.gateway || "-",
        "Payment Ref": inv.paymentRef || "-",
        "Order Ref": inv.orderRef || "-",
        "Status": inv.status || "PAID",
      }));

      rows.push({
        "Sr No": "",
        "Invoice No": "TOTAL",
        "Invoice Date": "",
        "Financial Year": "",
        "Shop Name": `${exportSummary.totalInvoices || exportRows.length} Invoices`,
        "Branch Code": "",
        "Owner Name": "",
        "Owner Email": "",
        "Owner Mobile": "",
        "Customer GSTIN": "",
        "Place of Supply": "",
        "Category Type": "",
        "Plan / Service": "",
        "Item Code": "",
        "HSN / SAC": "",
        "Tax Type": "",
        "Original Amount (INR)": "",
        "Discount (INR)": Number(exportSummary.totalDiscount || 0),
        "Coupon Code": "",
        "Taxable Value (INR)": Number(exportSummary.totalTaxableValue || 0),
        "GST %": "",
        "CGST (INR)": Number(exportSummary.totalCgst || 0),
        "SGST (INR)": Number(exportSummary.totalSgst || 0),
        "IGST (INR)": Number(exportSummary.totalIgst || 0),
        "Total GST (INR)": Number(exportSummary.totalGst || 0),
        "Payable Amount (INR)": Number(exportSummary.totalPayableAmount || 0),
        "Gateway": "",
        "Payment Ref": "",
        "Order Ref": "",
        "Status": "",
      });

      const wsInvoices = XLSX.utils.json_to_sheet(rows);
      wsInvoices["!cols"] = [
        { wch: 7 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 13 },
        { wch: 22 }, { wch: 24 }, { wch: 14 }, { wch: 18 }, { wch: 20 },
        { wch: 21 }, { wch: 24 }, { wch: 16 }, { wch: 11 }, { wch: 18 },
        { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 18 }, { wch: 8 },
        { wch: 13 }, { wch: 13 }, { wch: 13 }, { wch: 15 }, { wch: 18 },
        { wch: 11 }, { wch: 22 }, { wch: 22 }, { wch: 10 },
      ];

      const summaryRows = [
        { Field: "Supplier Legal Name", Value: exportSupplier.legalName || "Rigel Automation" },
        { Field: "Brand", Value: exportSupplier.brandLine || "QunicApp - a product of Rigel Automation" },
        { Field: "Supplier GSTIN", Value: exportSupplier.gstin || "03EQIPD8256B1Z5" },
        { Field: "Supplier State", Value: `${exportSupplier.state || "Punjab"} (${exportSupplier.stateCode || "03"})` },
        { Field: "Financial Year", Value: activeFyLabel },
        { Field: "Category Filter", Value: categoryFilter },
        { Field: "Date Filter", Value: startDate && endDate ? `${startDate} to ${endDate}` : "All Dates" },
        { Field: "Total Invoices", Value: Number(exportSummary.totalInvoices || exportRows.length) },
        { Field: "Total Taxable Value (INR)", Value: Number(exportSummary.totalTaxableValue || 0) },
        { Field: "Total CGST (INR)", Value: Number(exportSummary.totalCgst || 0) },
        { Field: "Total SGST (INR)", Value: Number(exportSummary.totalSgst || 0) },
        { Field: "Total IGST (INR)", Value: Number(exportSummary.totalIgst || 0) },
        { Field: "Total GST (INR)", Value: Number(exportSummary.totalGst || 0) },
        { Field: "Total Discount (INR)", Value: Number(exportSummary.totalDiscount || 0) },
        { Field: "Total Payable Amount (INR)", Value: Number(exportSummary.totalPayableAmount || 0) },
      ];
      const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
      wsSummary["!cols"] = [{ wch: 28 }, { wch: 44 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsInvoices, "All Invoices");
      XLSX.utils.book_append_sheet(wb, wsSummary, "GST Summary");

      const stamp = new Date().toISOString().slice(0, 10);
      const fyTag = activeFyCode === "ALL" ? "ALL_FY" : `FY_${activeFyCode}`;
      XLSX.writeFile(wb, `Rigel_Automation_Invoices_${fyTag}_${stamp}.xlsx`);
      toast.success(`Exported ${exportRows.length} invoice(s) to Excel.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to export Excel report.");
    } finally {
      setExporting(false);
    }
  };

  const getPageNumbers = () => {
    const totalPages = pagination.totalPages || 0;
    if (totalPages <= 1) return [];
    const current = pagination.page || 0;
    const windowSize = 5;
    let startPage = Math.max(0, current - Math.floor(windowSize / 2));
    let endPage = Math.min(totalPages - 1, startPage + windowSize - 1);
    if (endPage - startPage + 1 < windowSize) {
      startPage = Math.max(0, endPage - windowSize + 1);
    }
    const pages = [];
    for (let p = startPage; p <= endPage; p++) {
      pages.push(p);
    }
    return pages;
  };

  const getCategoryBadgeStyle = (category) => {
    if (category === "Custom Service Offer") {
      return { backgroundColor: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe" };
    }
    if (category === "Online Order") {
      return { backgroundColor: "#fef3c7", color: "#b45309", border: "1px solid #fde68a" };
    }
    return { backgroundColor: "#ecfdf5", color: "#047857", border: "1px solid #a7f3d0" };
  };

  const activeFyCode = financialYear || currentFy || invoiceSeq?.financialYear || "26-27";
  const activeFyLabel =
    activeFyCode === "ALL"
      ? "All Financial Years"
      : `FY ${activeFyCode}${currentFy && activeFyCode === currentFy ? " (Current FY)" : ""}`;
  const fyDropdownOptions = (availableFys.length > 0 ? availableFys : [currentFy || invoiceSeq?.financialYear || "26-27"])
    .filter((fy) => fy && fy !== "ALL");

  return (
    <SuperAdminLayout>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.25rem",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
              All Invoices &amp; GST Register
            </h2>
            <span
              style={{
                backgroundColor: activeFyCode === "ALL" ? "#fef3c7" : "#dbeafe",
                color: activeFyCode === "ALL" ? "#92400e" : "#1d4ed8",
                border: activeFyCode === "ALL" ? "1px solid #fde68a" : "1px solid #bfdbfe",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              {activeFyLabel}
            </span>
          </div>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Tax invoices issued by <strong>{supplier.legalName}</strong> (GSTIN:{" "}
            <span style={{ fontFamily: "monospace", fontWeight: 600 }}>{supplier.gstin}</span>) with
            CGST / SGST / IGST breakup &amp; Excel export
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={loading || exporting || invoices.length === 0}
            style={{
              backgroundColor: "#047857",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "0.55rem 1rem",
              fontWeight: 600,
              fontSize: "0.86rem",
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              cursor: loading || exporting || invoices.length === 0 ? "not-allowed" : "pointer",
              opacity: loading || exporting || invoices.length === 0 ? 0.6 : 1,
            }}
          >
            <i className={`fa ${exporting ? "fa-spinner fa-spin" : "fa-file-excel-o"}`} />
            <span>{exporting ? "Exporting..." : "Download Excel Report (.xlsx)"}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchInvoices()}
            disabled={loading}
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "0.55rem 0.9rem",
              color: "#334155",
              fontWeight: 600,
              fontSize: "0.85rem",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              cursor: "pointer",
            }}
          >
            <i className={`fa fa-refresh ${loading ? "fa-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Invoice Sequence Management Card */}
      {invoiceSeq && (
        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "0.95rem 1.2rem",
            borderRadius: "10px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            borderLeft: "4px solid #0f172a",
            marginBottom: "1.25rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontSize: "0.74rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
              Invoice Number Sequence (FY {invoiceSeq.financialYear})
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.3rem" }}>
              <span style={{ fontSize: "0.9rem", color: "#334155" }}>
                Last Invoice No:{" "}
                <strong style={{ fontFamily: "monospace", color: "#0f172a" }}>{invoiceSeq.lastInvoiceNo}</strong>
              </span>
              <span
                style={{
                  backgroundColor: "#ecfdf5",
                  color: "#047857",
                  border: "1px solid #a7f3d0",
                  padding: "0.18rem 0.65rem",
                  borderRadius: "999px",
                  fontFamily: "monospace",
                  fontWeight: 700,
                  fontSize: "0.84rem",
                }}
              >
                Next (+1): {invoiceSeq.nextInvoiceNo}
              </span>
            </div>
          </div>

          {editingSeq ? (
            <form
              onSubmit={handleSaveSequence}
              style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}
            >
              <div>
                <input
                  type="text"
                  value={seqDraft}
                  onChange={(e) => setSeqDraft(e.target.value.toUpperCase())}
                  placeholder={`${invoiceSeq.prefix}00100 or 100`}
                  maxLength={16}
                  style={{
                    padding: "0.42rem 0.7rem",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontFamily: "monospace",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    minWidth: "min(100%, 200px)",
                  }}
                />
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "2px" }}>
                  Min allowed: {invoiceSeq.minAllowedSeq || 0}
                  {computeNextPreview(seqDraft, invoiceSeq) && (
                    <>
                      {" "}· Next will be:{" "}
                      <strong style={{ color: "#047857", fontFamily: "monospace" }}>
                        {computeNextPreview(seqDraft, invoiceSeq)}
                      </strong>
                    </>
                  )}
                </div>
              </div>
              <button
                type="submit"
                disabled={savingSeq}
                style={{
                  backgroundColor: "#047857",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "7px",
                  padding: "0.45rem 0.85rem",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                }}
              >
                {savingSeq ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setEditingSeq(false)}
                style={{
                  backgroundColor: "#f8fafc",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  borderRadius: "7px",
                  padding: "0.45rem 0.8rem",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSeqDraft(
                  invoiceSeq.lastSeq > 0 ? invoiceSeq.lastInvoiceNo : `${invoiceSeq.prefix}00001`
                );
                setEditingSeq(true);
              }}
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "0.45rem 0.9rem",
                color: "#1e293b",
                fontWeight: 600,
                fontSize: "0.84rem",
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                cursor: "pointer",
              }}
            >
              <i className="fa fa-pencil" />
              <span>Update Last Invoice No</span>
            </button>
          )}
        </div>
      )}

      {/* KPI Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1rem 1.2rem",
            borderRadius: "10px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            borderLeft: "4px solid #2563eb",
          }}
        >
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Total Invoices · {activeFyCode === "ALL" ? "All FY" : `FY ${activeFyCode}`}
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
            {summary.totalInvoices || 0}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1rem 1.2rem",
            borderRadius: "10px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            borderLeft: "4px solid #0284c7",
          }}
        >
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Taxable Value (Base)
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
            {money(summary.totalTaxableValue)}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1rem 1.2rem",
            borderRadius: "10px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            borderLeft: "4px solid #d97706",
          }}
        >
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Total GST (CGST+SGST+IGST)
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
            {money(summary.totalGst)}
          </div>
          <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "0.2rem" }}>
            CGST {money(summary.totalCgst)} · SGST {money(summary.totalSgst)} · IGST {money(summary.totalIgst)}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1rem 1.2rem",
            borderRadius: "10px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            borderLeft: "4px solid #059669",
          }}
        >
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Total Payable Amount
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#059669", marginTop: "0.2rem" }}>
            {money(summary.totalPayableAmount)}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "10px",
          padding: "1rem",
          marginBottom: "1.25rem",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
        }}
      >
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}
        >
          <input
            type="text"
            placeholder="Search Invoice No, Shop Name, Owner, GSTIN, Plan, Payment Ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: "1 1 260px",
              padding: "0.48rem 0.75rem",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "0.88rem",
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <label
              htmlFor="invoice-fy-select"
              style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569", margin: 0, whiteSpace: "nowrap" }}
            >
              FY:
            </label>
            <select
              id="invoice-fy-select"
              value={activeFyCode}
              onChange={(e) => handleFyChange(e.target.value)}
              style={{
                padding: "0.46rem 0.65rem",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: "#f8fafc",
                color: "#1e293b",
                cursor: "pointer",
              }}
            >
              {fyDropdownOptions.map((fy) => (
                <option key={fy} value={fy}>
                  {currentFy && fy === currentFy ? `FY ${fy} (Current FY)` : `FY ${fy}`}
                </option>
              ))}
              <option value="ALL">All Financial Years</option>
            </select>
          </div>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="From Date"
            style={{
              padding: "0.46rem 0.65rem",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "0.85rem",
            }}
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="To Date"
            style={{
              padding: "0.46rem 0.65rem",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "0.85rem",
            }}
          />

          <button
            type="submit"
            style={{
              backgroundColor: "#1e293b",
              color: "#ffffff",
              border: "none",
              padding: "0.5rem 1rem",
              borderRadius: "6px",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Apply
          </button>

          <button
            type="button"
            onClick={handleReset}
            style={{
              backgroundColor: "#f8fafc",
              color: "#334155",
              border: "1px solid #cbd5e1",
              padding: "0.5rem 0.9rem",
              borderRadius: "6px",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </form>

        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginRight: "0.25rem" }}>
            Category Type:
          </span>
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                border: "none",
                backgroundColor: categoryFilter === cat ? "#2563eb" : "#f1f5f9",
                color: categoryFilter === cat ? "#ffffff" : "#475569",
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "10px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "#64748b" }}>
            <i className="fa fa-spinner fa-spin fa-2x" />
            <p style={{ marginTop: "0.5rem" }}>Loading invoices...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
            <i className="fa fa-file-text-o fa-3x" style={{ marginBottom: "0.75rem" }} />
            <p>No invoices found matching current filters.</p>
          </div>
        ) : (
          <div className="table-responsive" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    textAlign: "left",
                  }}
                >
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>#</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>Invoice No &amp; Date</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>Shop Name &amp; Customer</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>Category Type</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>Plan / Service &amp; HSN</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569", textAlign: "right" }}>Taxable Value</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569", textAlign: "right" }}>GST</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569", textAlign: "right" }}>Payable Amt</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569" }}>Payment Ref</th>
                  <th style={{ padding: "0.8rem 0.75rem", color: "#475569", textAlign: "center" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv, idx) => (
                  <tr key={inv.id || inv.invoiceNo || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "0.8rem 0.75rem", color: "#64748b" }}>
                      {(pagination.page || 0) * (pagination.size || pageSize) + idx + 1}
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", whiteSpace: "nowrap" }}>
                      <div style={{ fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                        {inv.invoiceNo}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#64748b" }}>
                        {formatDateTime(inv.invoiceDate)}
                      </div>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{inv.shopName || "-"}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569" }}>
                        {inv.ownerName} ({inv.branchCode})
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                        GSTIN: <span style={{ fontFamily: "monospace" }}>{inv.customerGstin}</span> ·{" "}
                        {inv.placeOfSupply}
                      </div>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          ...getCategoryBadgeStyle(inv.categoryType),
                          padding: "0.22rem 0.6rem",
                          borderRadius: "999px",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          display: "inline-block",
                        }}
                      >
                        {inv.categoryType}
                      </span>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem" }}>
                      <div style={{ fontWeight: 600, color: "#1e293b" }}>{inv.itemTitle}</div>
                      <div style={{ fontSize: "0.74rem", color: "#64748b", fontFamily: "monospace" }}>
                        {inv.itemCode} · HSN {inv.hsnSac}
                      </div>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      <strong>{money(inv.taxableValue)}</strong>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{money(inv.gstAmount)}</div>
                      <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                        {inv.isIntraState
                          ? `CGST ${money(inv.cgstAmount)} + SGST ${money(inv.sgstAmount)}`
                          : `IGST 18% (${money(inv.igstAmount)})`}
                      </div>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 800, color: "#059669", fontSize: "0.9rem" }}>
                        {money(inv.payableAmount)}
                      </div>
                      {Number(inv.discountAmount || 0) > 0 && (
                        <div style={{ fontSize: "0.72rem", color: "#0f766e" }}>
                          {inv.couponCode} (-{money(inv.discountAmount)})
                        </div>
                      )}
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem" }}>
                      <div style={{ fontFamily: "monospace", fontSize: "0.76rem", color: "#0f172a" }}>
                        {inv.paymentRef}
                      </div>
                      <div style={{ fontSize: "0.71rem", color: "#64748b" }}>
                        {inv.gateway} · Order: <span style={{ fontFamily: "monospace" }}>{inv.orderRef}</span>
                      </div>
                    </td>

                    <td style={{ padding: "0.8rem 0.75rem", textAlign: "center", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(inv)}
                        style={{
                          backgroundColor: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          borderRadius: "6px",
                          padding: "0.35rem 0.7rem",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                        }}
                      >
                        <i className="fa fa-print" />
                        <span>Print</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Server-Side Pagination Footer */}
        {!loading && (pagination.totalElements || 0) > 0 && (
          <div
            style={{
              padding: "0.85rem 1rem",
              borderTop: "1px solid #e2e8f0",
              backgroundColor: "#f8fafc",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
              flexWrap: "wrap",
              fontSize: "0.82rem",
              color: "#475569",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <span>
                Showing <strong>{pagination.from}</strong>–<strong>{pagination.to}</strong> of{" "}
                <strong>{pagination.totalElements}</strong> invoices (Page{" "}
                <strong>{(pagination.page || 0) + 1}</strong> of{" "}
                <strong>{Math.max(1, pagination.totalPages || 1)}</strong>)
              </span>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", margin: 0 }}>
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  style={{
                    padding: "0.25rem 0.45rem",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    backgroundColor: "#ffffff",
                    fontSize: "0.8rem",
                    color: "#0f172a",
                  }}
                >
                  {[10, 20, 50, 100].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={!pagination.hasPrevious}
                onClick={() => fetchInvoices({ page: 0 })}
                style={{
                  padding: "0.32rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#1e293b",
                  fontWeight: 600,
                  cursor: pagination.hasPrevious ? "pointer" : "not-allowed",
                  opacity: pagination.hasPrevious ? 1 : 0.45,
                }}
              >
                First
              </button>
              <button
                type="button"
                disabled={!pagination.hasPrevious}
                onClick={() => fetchInvoices({ page: Math.max(0, (pagination.page || 0) - 1) })}
                style={{
                  padding: "0.32rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#1e293b",
                  fontWeight: 600,
                  cursor: pagination.hasPrevious ? "pointer" : "not-allowed",
                  opacity: pagination.hasPrevious ? 1 : 0.45,
                }}
              >
                Prev
              </button>

              {getPageNumbers().map((p) => {
                const isCurrent = p === (pagination.page || 0);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => fetchInvoices({ page: p })}
                    style={{
                      padding: "0.32rem 0.65rem",
                      borderRadius: "6px",
                      border: isCurrent ? "1px solid #2563eb" : "1px solid #cbd5e1",
                      backgroundColor: isCurrent ? "#2563eb" : "#ffffff",
                      color: isCurrent ? "#ffffff" : "#1e293b",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {p + 1}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={!pagination.hasNext}
                onClick={() => fetchInvoices({ page: (pagination.page || 0) + 1 })}
                style={{
                  padding: "0.32rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#1e293b",
                  fontWeight: 600,
                  cursor: pagination.hasNext ? "pointer" : "not-allowed",
                  opacity: pagination.hasNext ? 1 : 0.45,
                }}
              >
                Next
              </button>
              <button
                type="button"
                disabled={!pagination.hasNext}
                onClick={() => fetchInvoices({ page: Math.max(0, (pagination.totalPages || 1) - 1) })}
                style={{
                  padding: "0.32rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#1e293b",
                  fontWeight: 600,
                  cursor: pagination.hasNext ? "pointer" : "not-allowed",
                  opacity: pagination.hasNext ? 1 : 0.45,
                }}
              >
                Last
              </button>
            </div>
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
};

export default SuperAdminInvoices;
