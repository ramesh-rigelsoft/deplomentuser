import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import { fail } from "../../redux/WebTostar";
import Cookies from "js-cookie";
import Header from "../Header";
import Loader from "../../pages/Loader";
import { useTranslation } from "../../i18n";
import { BorderHeader, formatDateTime, formatInr } from "./branchLiveHelpers";

const getStatusBadgeClass = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "PENDING":
      return "bg-warning-subtle text-warning border border-warning-subtle";
    case "IN_PROGRESS":
      return "bg-info-subtle text-info border border-info-subtle";
    case "COMPLETED":
      return "bg-success-subtle text-success border border-success-subtle";
    case "DELIVERED":
      return "bg-dark text-white";
    default:
      return "bg-secondary-subtle text-secondary border border-secondary-subtle";
  }
};

const formatDeviceName = (brand, model) => {
  if (brand && model && !model.toLowerCase().startsWith(brand.toLowerCase())) {
    return `${brand} ${model}`;
  }
  return model || brand || "-";
};

export default function RepairDeviceList() {
  const { t } = useTranslation();
  const ownerId = Cookies.get("secretCode");
  const dispatch = useDispatch();

  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [repairsDevices, setRepairsDevices] = useState([]);
  const [previousIndex, setPreviousIndex] = useState(0);
  const [startIndex, setStartIndex] = useState(0);
  const [maxRecords] = useState(10);
  const [loading, setLoading] = useState(false);

  const debounceDelayRef = useRef(0);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const delay = debounceDelayRef.current;
    debounceDelayRef.current = 0;

    if (delay <= 0) {
      loadRepairs(startIndex);
      return undefined;
    }
    const timer = setTimeout(() => {
      loadRepairs(startIndex);
    }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startIndex, statusFilter, searchKeyword]);

  const loadRepairs = (offset) => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    API.searchRepaire(dispatch, {
      status: statusFilter,
      searchKeyword: searchKeyword.trim() || null,
      userId: ownerId,
      startIndex: offset,
      maxRecords,
    })
      .then((res) => {
        if (reqId !== requestSeqRef.current) return;
        const deviceList = res?.payload?.data?.devices || res?.data?.devices || [];
        setRepairsDevices(Array.isArray(deviceList) ? deviceList : []);
      })
      .catch((err) => {
        if (reqId !== requestSeqRef.current) return;
        console.error("Repair search error:", err);
        fail("Failed to load repair records");
        setRepairsDevices([]);
      })
      .finally(() => {
        if (reqId === requestSeqRef.current) setLoading(false);
      });
  };

  const handleSearchChange = (value) => {
    debounceDelayRef.current = 250;
    setSearchKeyword(value);
    setPreviousIndex(0);
    setStartIndex(0);
  };

  const handleStatusChange = (value) => {
    debounceDelayRef.current = 0;
    setStatusFilter(value);
    setPreviousIndex(0);
    setStartIndex(0);
  };

  const resetFilter = () => {
    debounceDelayRef.current = 0;
    setSearchKeyword("");
    setStatusFilter("");
    setPreviousIndex(0);
    setStartIndex(0);
  };

  const handlePagination = (pageIndex) => {
    if (pageIndex < 0) return;
    debounceDelayRef.current = 0;
    setPreviousIndex(pageIndex);
    setStartIndex(pageIndex * maxRecords);
  };

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header
        title="Branch Management"
        subTitle="View branch repair device records"
        dashboard="2"
      />

      <BorderHeader message={t("Repair List", "Repair List")} />

      {/* Search & Status Filter Card */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <div className="row g-2 align-items-end">
            <div className="col-12 col-md-5">
              <label className="form-label small fw-semibold text-muted mb-1">
                {t("Search", "Search")}
              </label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Search customer, mobile, invoice, device, serial..."
                value={searchKeyword}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-6 col-md-4">
              <label className="form-label small fw-semibold text-muted mb-1">
                {t("Status", "Status Filter")}
              </label>
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="DELIVERED">DELIVERED</option>
              </select>
            </div>

            <div className="col-12 col-sm-6 col-md-3 d-flex gap-2">
              <button
                type="button"
                className="btn btn-primary btn-sm flex-fill"
                onClick={() => loadRepairs(startIndex)}
              >
                {t("Refresh", "Refresh")}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm flex-fill"
                onClick={resetFilter}
              >
                {t("Reset", "Reset")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Read-Only Repair List Card */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span className="fw-semibold small text-dark">
            {t("Repair Devices", "Repair Devices")}
          </span>
          <span className="badge bg-light text-secondary border fw-normal">
            {repairsDevices.length > 0 ? (
              <span key="range">
                Showing {startIndex + 1} - {startIndex + repairsDevices.length}
              </span>
            ) : (
              <span key="empty">0 records on this page</span>
            )}
          </span>
        </div>

        <div className="card-body p-0">
          {/* Desktop & Tablet Table */}
          <div className="table-responsive d-none d-md-block">
            <table className="table table-hover table-bordered align-middle mb-0">
              <thead className="table-light text-nowrap small">
                <tr>
                  <th>#</th>
                  <th>Customer</th>
                  <th>Mobile</th>
                  <th>Device &amp; Issue</th>
                  <th>Status</th>
                  <th className="text-end">Total</th>
                  <th className="text-end">Advance</th>
                  <th className="text-end">Pending</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {repairsDevices.length > 0 ? (
                  repairsDevices.map((item, index) => (
                    <tr key={item.id || index}>
                      <td>{startIndex + index + 1}</td>
                      <td>
                        <div className="fw-semibold text-dark">{item.customerName || "-"}</div>
                        <small className="text-muted">
                          {item.invoiceNumber ? `${item.invoiceNumber} • ` : ""}
                          ID: {item.custumberId || "-"}
                        </small>
                      </td>
                      <td className="text-nowrap">{item.mobileNumber || "-"}</td>
                      <td>
                        <div className="fw-medium text-dark">
                          {formatDeviceName(item.brand, item.deviceModelName)}
                        </div>
                        {item.serialNumber && (
                          <small className="text-muted d-block">Serial: {item.serialNumber}</small>
                        )}
                        {item.defectDescription && (
                          <small className="text-secondary d-block text-truncate" style={{ maxWidth: 260 }} title={item.defectDescription}>
                            {item.defectDescription}
                          </small>
                        )}
                      </td>
                      <td className="text-nowrap">
                        <span className={`badge rounded-pill ${getStatusBadgeClass(item.deviceStatus)}`}>
                          {item.deviceStatus || "PENDING"}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">{formatInr(item.totalAmount ?? 0)}</td>
                      <td className="text-end text-success text-nowrap">{formatInr(item.advanceAmount ?? 0)}</td>
                      <td className="text-end fw-bold text-danger text-nowrap">{formatInr(item.pendingAmount ?? 0)}</td>
                      <td className="text-nowrap small text-muted">{formatDateTime(item.createdAt)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="text-center text-muted py-4">
                      {loading ? "Loading repair records..." : "No Repair Records Found"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (<768px) */}
          <div className="d-md-none p-2 p-sm-3">
            {repairsDevices.length === 0 ? (
              <div className="text-center text-muted py-4 small">
                {loading ? "Loading repair records..." : "No Repair Records Found"}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {repairsDevices.map((item, index) => (
                  <div key={item.id || index} className="border rounded-3 p-3 bg-white">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div style={{ minWidth: 0 }}>
                        <div className="fw-bold text-dark text-break">
                          #{startIndex + index + 1} • {item.customerName || "-"}
                        </div>
                        <small className="text-muted d-block">
                          {item.invoiceNumber ? `${item.invoiceNumber} • ` : ""}
                          {item.mobileNumber || "-"}
                        </small>
                      </div>
                      <span className={`badge rounded-pill flex-shrink-0 ${getStatusBadgeClass(item.deviceStatus)}`}>
                        {item.deviceStatus || "PENDING"}
                      </span>
                    </div>

                    <div className="small fw-semibold text-primary mb-1">
                      {formatDeviceName(item.brand, item.deviceModelName)}
                    </div>
                    {item.serialNumber && (
                      <div className="small text-muted mb-1">Serial: {item.serialNumber}</div>
                    )}
                    {item.defectDescription && (
                      <div className="small text-secondary mb-2 text-break">
                        Issue: {item.defectDescription}
                      </div>
                    )}

                    <div className="row g-2 text-center border-top pt-2 mt-2 small">
                      <div className="col-4 text-break">
                        <div className="text-muted" style={{ fontSize: "11px" }}>Total</div>
                        <div className="fw-semibold text-dark" style={{ fontSize: "clamp(0.75rem, 3.2vw, 0.875rem)" }}>{formatInr(item.totalAmount ?? 0)}</div>
                      </div>
                      <div className="col-4 text-break">
                        <div className="text-muted" style={{ fontSize: "11px" }}>Advance</div>
                        <div className="fw-semibold text-success" style={{ fontSize: "clamp(0.75rem, 3.2vw, 0.875rem)" }}>{formatInr(item.advanceAmount ?? 0)}</div>
                      </div>
                      <div className="col-4 text-break">
                        <div className="text-muted" style={{ fontSize: "11px" }}>Pending</div>
                        <div className="fw-bold text-danger" style={{ fontSize: "clamp(0.75rem, 3.2vw, 0.875rem)" }}>{formatInr(item.pendingAmount ?? 0)}</div>
                      </div>
                    </div>

                    <div className="small text-muted mt-2 pt-2 border-top">
                      Created: {formatDateTime(item.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Backend Pagination */}
        <nav aria-label="Repair list pagination" className="py-3 border-top">
          <ul className="pagination pagination-sm justify-content-center mb-0">
            <li className={`page-item ${previousIndex === 0 ? "disabled" : ""}`}>
              <button
                type="button"
                className="page-link"
                disabled={previousIndex === 0}
                onClick={() => handlePagination(previousIndex - 1)}
              >
                {t("Previous", "Previous")}
              </button>
            </li>
            {(() => {
              const start = Math.max(0, previousIndex - 1);
              return [start, start + 1, start + 2].map((pageIndex) => {
                const isFutureBeyondEnd = pageIndex > previousIndex && repairsDevices.length < maxRecords;
                return (
                  <li
                    key={pageIndex}
                    className={`page-item ${previousIndex === pageIndex ? "active" : ""} ${
                      isFutureBeyondEnd ? "disabled" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="page-link"
                      disabled={isFutureBeyondEnd}
                      onClick={() => handlePagination(pageIndex)}
                    >
                      {pageIndex + 1}
                    </button>
                  </li>
                );
              });
            })()}
            <li className={`page-item ${repairsDevices.length < maxRecords ? "disabled" : ""}`}>
              <button
                type="button"
                className="page-link"
                disabled={repairsDevices.length < maxRecords}
                onClick={() => handlePagination(previousIndex + 1)}
              >
                {t("Next", "Next")}
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {loading && <Loader isOpen={true} progress={95} />}
    </div>
  );
}
