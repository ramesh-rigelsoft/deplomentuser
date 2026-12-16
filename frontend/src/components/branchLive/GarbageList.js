import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import Cookies from "js-cookie";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { enUS } from "date-fns/locale";
import Header from "../Header";
import { useTranslation } from "../../i18n";
import {
  AccessoryBadgesRow,
  BorderHeader,
  ItemDetailsTooltip,
  formatDateTime,
  formatInr,
} from "./branchLiveHelpers";

export default function GarbageList() {
  const { t } = useTranslation();
  const ownerId = Cookies.get("secretCode");
  const dispatch = useDispatch();

  const [allItems, setAllItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("collected");
  const [previousIndex, setPreviousIndex] = useState(0);
  const [maxRecords] = useState(10);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [loading, setLoading] = useState(false);

  const [filterRequest, setFilterRequest] = useState({
    userId: parseInt(ownerId, 10) || 0,
    startIndex: 0,
    maxRecords,
    status: "collected",
    searchKeyword: null,
    startDate: null,
    endDate: null,
  });

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRequest]);

  const loadData = () => {
    setLoading(true);
    API.searchGarbage(dispatch, filterRequest)
      .then((res) => {
        setAllItems(res?.payload?.data?.garbageList || []);
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  };

  const handleKeywordSearch = (value) => {
    setSearchKeyword(value);
    setPreviousIndex(0);
    setFilterRequest((prev) => ({
      ...prev,
      searchKeyword: value || null,
      startIndex: 0,
    }));
  };

  const filterStatusReq = (status) => {
    setStatusFilter(status);
    setPreviousIndex(0);
    setFilterRequest((prev) => ({
      ...prev,
      status,
      startIndex: 0,
    }));
  };

  const handlePagination = (index) => {
    if (index < 0) return;
    setPreviousIndex(index);
    setFilterRequest((prev) => ({
      ...prev,
      startIndex: index * prev.maxRecords,
    }));
  };

  const clearFilter = () => {
    setSearchKeyword("");
    setPreviousIndex(0);
    setFilterRequest({
      userId: parseInt(ownerId, 10) || 0,
      startIndex: 0,
      maxRecords,
      status: statusFilter,
      searchKeyword: null,
      startDate: null,
      endDate: null,
    });
  };

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header
        title="Branch Management"
        subTitle="View returned and collected garbage items"
        dashboard="2"
      />

      <BorderHeader message={t("Garbage Collection", "Garbage Collection")} />

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <div className="row g-2 align-items-end">
            <div className="col-12 col-sm-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Status", "Status")}</label>
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => filterStatusReq(e.target.value)}
              >
                <option value="collected">{t("Collected", "Collected")}</option>
                <option value="returned">{t("Returned", "Returned")}</option>
              </select>
            </div>

            <div className="col-12 col-sm-6 col-md-4">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Search", "Search")}</label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder={t("Search item, vendor, customer, code...", "Search item, vendor, customer, code...")}
                value={searchKeyword}
                onChange={(e) => handleKeywordSearch(e.target.value)}
              />
            </div>

            <div className="col-6 col-sm-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("From Date", "From Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                locale={enUS}
                dateFormat="yyyy-MM-dd"
                placeholderText="Start date"
                selected={filterRequest.startDate}
                maxDate={filterRequest.endDate}
                onChange={(date) => setFilterRequest((prev) => ({ ...prev, startDate: date, startIndex: 0 }))}
              />
            </div>

            <div className="col-6 col-sm-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("To Date", "To Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                locale={enUS}
                dateFormat="yyyy-MM-dd"
                placeholderText="End date"
                selected={filterRequest.endDate}
                minDate={filterRequest.startDate}
                onChange={(date) => setFilterRequest((prev) => ({ ...prev, endDate: date, startIndex: 0 }))}
              />
            </div>

            <div className="col-12 col-md-2 d-flex gap-2">
              <button type="button" className="btn btn-primary btn-sm flex-fill" onClick={loadData}>
                {t("Filter", "Filter")}
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm flex-fill" onClick={clearFilter}>
                {t("Clear", "Clear")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="card shadow-sm border-0">
        <div className="card-body p-0 table-responsive">
          <table className="table table-hover align-middle mb-0 table-bordered">
            <thead className="table-light text-nowrap">
              <tr>
                <th>#</th>
                <th>{t("Vendor / Customer", "Vendor / Customer")}</th>
                <th>{t("Item Code", "Item Code")}</th>
                <th>{t("Garbage Reason", "Garbage Reason")}</th>
                <th>{t("Status", "Status")}</th>
                <th>{t("Product", "Product")}</th>
                <th>{t("Qty", "Qty")}</th>
                <th className="text-end">{t("Initial", "Initial")}</th>
                <th className="text-end">{t("Profit", "Profit")}</th>
                <th className="text-end">{t("Sold", "Sold")}</th>
                <th>{t("Return Date", "Return Date")}</th>
                <th>{t("Collected Date", "Collected Date")}</th>
              </tr>
            </thead>
            <tbody>
              {allItems.length === 0 ? (
                <tr>
                  <td colSpan="12" className="text-center text-muted py-4">
                    {loading ? "Loading garbage items..." : t("No Data Found", "No Data Found")}
                  </td>
                </tr>
              ) : (
                allItems.map((item, i) => (
                  <tr key={item.id || i}>
                    <td>{filterRequest.startIndex + i + 1}</td>
                    <td className="text-nowrap">
                      {(item.isVendor ?? item.isVerifiedVendor) === false ? (
                        <>
                          <div>
                            {item.custumberName || item.vendorName || "-"}
                            <span className="badge bg-secondary ms-1" style={{ fontSize: "10px" }}>Customer</span>
                          </div>
                          {item.custumberMobileNo && <div className="text-muted small">{item.custumberMobileNo}</div>}
                        </>
                      ) : (
                        <>
                          <div>{item.vendors?.companyName || item.vendorName || "-"}</div>
                          {item.vendors?.phone && <div className="text-muted small">{item.vendors.phone}</div>}
                        </>
                      )}
                    </td>
                    <td className="text-nowrap">
                      <ItemDetailsTooltip item={item} t={t} />
                    </td>
                    <td>{item.garbageReason || "-"}</td>
                    <td>
                      <span className={`badge ${item.garbageStatus === "collected" ? "bg-success" : "bg-warning text-dark"}`}>
                        {item.garbageStatus || "-"}
                      </span>
                    </td>
                    <td>
                      <div><b>{item.brand || ""}</b> {item.modelName || ""}</div>
                      <AccessoryBadgesRow item={item} compact={true} label={t("Accessories", "Accessories")} />
                    </td>
                    <td>{item.replaceCount ?? item.quantity ?? "-"}</td>
                    <td className="text-end text-nowrap">{formatInr(item.purchagePrice ?? item.initialPrice ?? 0)}</td>
                    <td className="text-end text-nowrap">{formatInr(item.profitAmount ?? 0)}</td>
                    <td className="text-end text-success fw-bold text-nowrap">{formatInr(item.soldPrice ?? 0)}</td>
                    <td className="text-warning fw-semibold text-nowrap">
                      {item.garbageStatus !== "collected" ? formatDateTime(item.updatedAt) : "-"}
                    </td>
                    <td className="text-primary fw-semibold text-nowrap">
                      {formatDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
            <li className={`page-item ${allItems.length < maxRecords ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => handlePagination(previousIndex + 1)}>
                {t("Next", "Next")}
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
