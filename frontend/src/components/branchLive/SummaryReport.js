import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import { success, fail } from "../../redux/WebTostar";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Cookies from "js-cookie";
import { useLocation } from "react-router-dom";
import Header from "../Header";
import Tooltip from "../../pages/Tooltip";
import Loader from "../../pages/Loader";
import { useTranslation } from "../../i18n";
import {
  AccessoryBadgesRow,
  BorderHeader,
  InvoiceDetailModal,
  exportRowsToExcel,
  formatAccessoriesList,
  formatDateTime,
  formatInr,
} from "./branchLiveHelpers";

export default function SummaryReport({
  defaultTab = "sales",
  pageTitle = "Branch Management",
  pageSubTitle = "Manage everything in one place",
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const ownerId = Cookies.get("secretCode");
  const dispatch = useDispatch();

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [items, setItems] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);

  const [startIndex, setStartIndex] = useState(0);
  const [maxRecords] = useState(10);
  const [previousIndex, setPreviousIndex] = useState(0);
  const [searchKeywords, setSearchKeywords] = useState("");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [invoicePreviewBuyer, setInvoicePreviewBuyer] = useState(null);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    if (queryParams.get("activeTab") === "entry") setActiveTab("entry");
  }, [location.search]);

  useEffect(() => {
    loadData(activeTab, startIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, startIndex]);

  const loadData = (tab, offset) => {
    if (tab === "sales") fetchSales(offset);
    else fetchItems(offset);
  };

  const fetchItems = (offset) => {
    setLoading(true);
    API.searchItems(dispatch, {
      startIndex: offset,
      maxRecords,
      searchKeyword: searchKeywords || null,
      startDate,
      endDate,
      isdownload: false,
      userId: ownerId,
    })
      .then((res) => setItems(res?.payload?.data?.items || []))
      .catch(() => {
        fail("Contact to Service Provider");
        setItems([]);
      })
      .finally(() => setLoading(false));
  };

  const fetchSales = (offset) => {
    setLoading(true);
    API.salesListAndSearch(dispatch, {
      startIndex: offset,
      maxRecords,
      searchKeyword: searchKeywords || null,
      startDate,
      endDate,
      isdownload: false,
      userId: ownerId,
    })
      .then((res) => setSales(res?.payload?.data?.sales || []))
      .catch(() => {
        fail("Contact to Service Provider");
        setSales([]);
      })
      .finally(() => setLoading(false));
  };

  const filterRecords = () => {
    setPreviousIndex(0);
    setStartIndex(0);
    loadData(activeTab, 0);
  };

  const clearFilter = () => {
    setSearchKeywords("");
    setStartDate(null);
    setEndDate(null);
    setPreviousIndex(0);
    setStartIndex(0);
    loadData(activeTab, 0);
  };

  const handlePagination = (index) => {
    if (index < 0) return;
    setPreviousIndex(index);
    setStartIndex(index * maxRecords);
  };

  const exportExcel = () => {
    if (activeTab === "entry") {
      if (!items.length) return fail("No entry records to export");
      const rows = items.map((i, idx) => ({
        "#": startIndex + idx + 1,
        ItemCode: i.itemCode || "-",
        Category: i.categoryType || i.category || "-",
        Brand: i.brand || "-",
        Model: i.modelName || "-",
        Qty: i.quantity ?? 0,
        PurchasePrice: i.purchagePrice ?? i.initialPrice ?? 0,
        SellingPrice: i.sellingPrice ?? 0,
        CreatedAt: formatDateTime(i.createdAt),
      }));
      exportRowsToExcel(rows, "entry-report.xlsx", "Entries");
      success("Excel file downloaded successfully.");
    } else {
      if (!sales.length) return fail("No sales records to export");
      const rows = sales.map((b, idx) => ({
        "#": startIndex + idx + 1,
        InvoiceNo: b.invoiceNumber || "-",
        Buyer: b.buyerName || b.companyName || "-",
        Mobile: b.mobileNumber || "-",
        PaymentMode: b.paymentMode || "-",
        TotalAmount: b.totalAmount ?? 0,
        Date: b.createdAtFormated || formatDateTime(b.createdAt),
      }));
      exportRowsToExcel(rows, "sales-report.xlsx", "Sales");
      success("Excel file downloaded successfully.");
    }
  };

  const columnsBuyer = [
    { key: "invoiceNumber", label: "Invoice No" },
    { key: "buyerName", label: "Buyer Name" },
    { key: "companyName", label: "Company" },
    { key: "mobileNumber", label: "Mobile" },
    { key: "paymentMode", label: "Payment Mode" },
    { key: "createdAtFormated", label: "Date" },
  ];

  const visibleColumnsBuyer = columnsBuyer.filter((col) =>
    sales.some((b) => b[col.key] !== null && b[col.key] !== undefined && b[col.key] !== "")
  );

  const columnsItem = [
    { key: "itemCode", label: "Item Code" },
    { key: "serialNumber", label: "Serial" },
    { key: "imei1No", label: "IMEI 1" },
    { key: "imei2No", label: "IMEI 2" },
    { key: "categoryType", label: "Category" },
    { key: "brand", label: "Brand" },
    { key: "modelName", label: "Model" },
    { key: "quantity", label: "Qty" },
    { key: "soldPrice", label: "Rate" },
  ];

  const activeRows = activeTab === "sales" ? sales : items;

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header title={pageTitle} subTitle={pageSubTitle} dashboard="2" />

      <BorderHeader
        message={activeTab === "sales" ? t("Sales Report", "Sales Report") : t("Entry Report", "Entry Report")}
      />

      {/* Tabs & Filters Card */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <ul className="nav nav-pills mb-3 gap-2">
            {["sales", "entry"].map((tab) => (
              <li className="nav-item" key={tab}>
                <button
                  type="button"
                  className={`nav-link py-1 px-3 fw-semibold ${activeTab === tab ? "active" : "border text-dark"}`}
                  onClick={() => {
                    setOpenId(null);
                    setPreviousIndex(0);
                    setStartIndex(0);
                    setActiveTab(tab);
                  }}
                >
                  {tab === "sales" ? t("Sales", "Sales") : t("Entry", "Entry")}
                </button>
              </li>
            ))}
          </ul>

          <div className="row g-2 align-items-end">
            <div className="col-12 col-md-4">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Search", "Search")}</label>
              <input
                className="form-control form-control-sm"
                type="text"
                placeholder={t("Search...", "Search invoice, item, customer, brand...")}
                value={searchKeywords}
                onChange={(e) => setSearchKeywords(e.target.value)}
              />
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Start Date", "Start Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                placeholderText="Start Date"
                selected={startDate}
                onChange={(date) => setStartDate(date)}
                maxDate={endDate}
              />
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("End Date", "End Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                placeholderText="End Date"
                selected={endDate}
                onChange={(date) => setEndDate(date)}
                minDate={startDate}
              />
            </div>

            <div className="col-12 col-md-4 d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm flex-fill" onClick={filterRecords}>
                {t("Apply Filter", "Apply Filter")}
              </button>
              <button type="button" className="btn btn-outline-success btn-sm flex-fill" onClick={exportExcel}>
                {t("Excel Download", "Excel")}
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm flex-fill" onClick={clearFilter}>
                {t("Clear", "Clear")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-0 table-responsive">
          {activeTab === "entry" ? (
            <table className="table table-hover table-bordered align-middle mb-0">
              <thead className="table-light text-nowrap">
                <tr>
                  <th>#</th>
                  <th>{t("Item Code", "Item Code")}</th>
                  <th>{t("Items Name", "Category")}</th>
                  <th>{t("Brand", "Brand")}</th>
                  <th>{t("Model", "Model")}</th>
                  <th>{t("Qty", "Qty")}</th>
                  <th className="text-end">{t("Purchase Price", "Purchase Price")}</th>
                  <th className="text-end">{t("Selling Price", "Selling Price")}</th>
                  <th>{t("Created At", "Created At")}</th>
                </tr>
              </thead>
              <tbody>
                {items.length > 0 ? (
                  items.map((i, idx) => (
                    <tr key={(i.itemCode || idx) + idx}>
                      <td>{startIndex + idx + 1}</td>
                      <td className="text-nowrap">
                        <Tooltip
                          text={
                            <div className="bg-dark text-white rounded shadow p-3" style={{ width: 290, fontSize: "12px" }}>
                              <h6 className="text-warning border-bottom pb-1 mb-2">Item Details</h6>
                              <div><strong>Code:</strong> {i.itemCode || "-"}</div>
                              <div><strong>Vendor:</strong> {i.vendors?.companyName || i.vendorName || "-"}</div>
                              {i.imei1No && <div><strong>IMEI 1:</strong> {i.imei1No}</div>}
                              {i.imei2No && <div><strong>IMEI 2:</strong> {i.imei2No}</div>}
                              {i.serialNumber && <div><strong>Serial:</strong> {i.serialNumber}</div>}
                              {i.accessories && (
                                <div>
                                  <strong>Accessories:</strong>{" "}
                                  {formatAccessoriesList(i).map((a) => a.label).join(", ") || "Yes"}
                                </div>
                              )}
                              <div><strong>Purchase:</strong> {formatInr(i.purchagePrice ?? i.initialPrice ?? 0)}</div>
                              <div><strong>Selling:</strong> {formatInr(i.sellingPrice ?? 0)}</div>
                            </div>
                          }
                        >
                          <span className="badge bg-primary-subtle text-primary" style={{ cursor: "pointer" }}>
                            {i.itemCode || "-"}
                          </span>
                        </Tooltip>
                      </td>
                      <td>{i.categoryType || i.category || "-"}</td>
                      <td>{i.brand || "-"}</td>
                      <td>
                        <div>{i.modelName || "-"}</div>
                        <AccessoryBadgesRow item={i} compact={true} />
                      </td>
                      <td>{i.quantity ?? "-"}</td>
                      <td className="text-end text-nowrap">{formatInr(i.purchagePrice ?? i.initialPrice ?? 0)}</td>
                      <td className="text-end fw-semibold text-success text-nowrap">{formatInr(i.sellingPrice ?? 0)}</td>
                      <td className="text-nowrap small">{formatDateTime(i.createdAt)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="text-center text-muted py-4">
                      {loading ? "Loading entries..." : t("Record Not Found", "Record Not Found")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="table table-hover table-bordered align-middle mb-0">
              <thead className="table-light text-nowrap">
                <tr>
                  <th>#</th>
                  {(visibleColumnsBuyer.length ? visibleColumnsBuyer : columnsBuyer).map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {sales.length > 0 ? (
                  sales.map((buyer, idx) => {
                    const rowId = buyer.id ?? idx;
                    const isOpen = openId === rowId;
                    const childList = buyer.items || buyer.salesInfo || [];
                    const activeCols = visibleColumnsBuyer.length ? visibleColumnsBuyer : columnsBuyer;
                    const visibleChildCols = columnsItem.filter((col) =>
                      childList.some((c) => c[col.key] !== null && c[col.key] !== undefined && c[col.key] !== "")
                    );

                    return (
                      <React.Fragment key={rowId}>
                        <tr className={isOpen ? "table-success bg-opacity-10" : ""}>
                          <td>{startIndex + idx + 1}</td>
                          {activeCols.map((col) =>
                            col.key === "invoiceNumber" ? (
                              <td
                                key={col.key}
                                className="fw-bold text-primary text-nowrap"
                                style={{ cursor: "pointer" }}
                                onClick={() => setOpenId(isOpen ? null : rowId)}
                              >
                                <span className="me-1">{isOpen ? "▼" : "▶"}</span>
                                {buyer[col.key] || "-"}
                              </td>
                            ) : (
                              <td key={col.key} className="text-nowrap">
                                {buyer[col.key] || (col.key === "createdAtFormated" ? formatDateTime(buyer.createdAt) : "-")}
                              </td>
                            )
                          )}
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary rounded-pill px-3"
                              onClick={() => setInvoicePreviewBuyer(buyer)}
                            >
                              View Invoice
                            </button>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr>
                            <td colSpan={activeCols.length + 2} className="bg-light p-2 p-md-3">
                              <div className="card border shadow-none">
                                <div className="card-header bg-white fw-semibold small py-2">
                                  Sold Items ({childList.length})
                                </div>
                                <div className="table-responsive">
                                  <table className="table table-sm table-striped align-middle mb-0">
                                    <thead className="table-light text-nowrap small">
                                      <tr>
                                        {(visibleChildCols.length ? visibleChildCols : columnsItem).map((col) => (
                                          <th key={col.key}>{col.label}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="small">
                                      {childList.length === 0 ? (
                                        <tr>
                                          <td colSpan="9" className="text-center text-muted py-3">
                                            No line items found
                                          </td>
                                        </tr>
                                      ) : (
                                        childList.map((s, sIdx) => (
                                          <tr key={s.id || sIdx}>
                                            {(visibleChildCols.length ? visibleChildCols : columnsItem).map((col) => (
                                              <td key={col.key} className="text-nowrap">
                                                {col.key === "soldPrice" ? (
                                                  <span className="fw-semibold text-success">{formatInr(s[col.key] ?? 0)}</span>
                                                ) : col.key === "modelName" ? (
                                                  <div>
                                                    <div>{s.modelName || "-"}</div>
                                                    <AccessoryBadgesRow item={s} compact={true} />
                                                  </div>
                                                ) : (
                                                  s[col.key] ?? "-"
                                                )}
                                              </td>
                                            ))}
                                          </tr>
                                        ))
                                      )}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={(visibleColumnsBuyer.length || columnsBuyer.length) + 2} className="text-center text-muted py-4">
                      {loading ? "Loading sales..." : t("Record Not Found", "Record Not Found")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <nav aria-label="Page navigation" className="py-3">
          <ul className="pagination pagination-sm justify-content-center mb-0">
            <li className={`page-item ${previousIndex === 0 ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => handlePagination(previousIndex - 1)}>
                {t("Previous", "Previous")}
              </button>
            </li>
            {(() => {
              const start = Math.max(0, previousIndex - 1);
              return [start, start + 1, start + 2].map((pageIndex) => (
                <li key={pageIndex} className={`page-item ${previousIndex === pageIndex ? "active" : ""}`}>
                  <button type="button" className="page-link" onClick={() => handlePagination(pageIndex)}>
                    {pageIndex + 1}
                  </button>
                </li>
              ));
            })()}
            <li className={`page-item ${activeRows.length < maxRecords ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => handlePagination(previousIndex + 1)}>
                {t("Next", "Next")}
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {loading && <Loader isOpen={true} progress={95} />}

      <InvoiceDetailModal
        open={Boolean(invoicePreviewBuyer)}
        buyer={invoicePreviewBuyer}
        onClose={() => setInvoicePreviewBuyer(null)}
      />
    </div>
  );
}
