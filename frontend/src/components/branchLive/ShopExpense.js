import React, { useState, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { enUS } from "date-fns/locale";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import { ENDPOINT } from "../../redux/config";
import { success, fail } from "../../redux/WebTostar";
import Cookies from "js-cookie";
import Header from "../Header";
import Loader from "../../pages/Loader";
import { BorderHeader, exportRowsToExcel, formatInr } from "./branchLiveHelpers";
import { useTranslation } from "../../i18n";

const ShopExpense = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const secret2 = Cookies.get("secretCode");
  const [expenses, setExpenses] = useState([]);
  const [previousIndex, setPreviousIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const [criteria, setCriteria] = useState({
    startIndex: 0,
    maxRecords: 10,
    year: new Date().getFullYear(),
    month: 0,
    scope: "",
    type: "",
    startDate: null,
    endDate: null,
    userId: secret2,
  });

  const expenseCategories = [
    {
      label: "Shop Expenses",
      options: [
        { value: "Rent", label: "Shop Rent" },
        { value: "Electricity", label: "Shop Electricity" },
        { value: "Water", label: "Shop Water" },
        { value: "Internet", label: "Internet" },
        { value: "Maintenance", label: "Maintenance" },
      ],
    },
    {
      label: "Employee",
      options: [
        { value: "Salary", label: "Salary" },
        { value: "Bonus", label: "Bonus" },
        { value: "Commission", label: "Commission" },
      ],
    },
    {
      label: "Transport",
      options: [
        { value: "Traveling", label: "Traveling" },
        { value: "Courier", label: "Courier Charge" },
        { value: "Fuel", label: "Fuel" },
      ],
    },
    {
      label: "Other",
      options: [
        { value: "Marketing", label: "Marketing" },
        { value: "Repair", label: "Repair" },
        { value: "Other", label: "Other" },
      ],
    },
  ];

  useEffect(() => {
    searchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criteria]);

  const clearFilter = () => {
    setPreviousIndex(0);
    setCriteria({
      startIndex: 0,
      maxRecords: 10,
      year: new Date().getFullYear(),
      month: 0,
      scope: "",
      type: "",
      startDate: null,
      endDate: null,
      userId: secret2,
    });
  };

  const searchExpenses = () => {
    setLoading(true);
    API.expenseListAndSearch(dispatch, criteria)
      .then((res) => {
        setExpenses(res?.payload?.data?.expenses || []);
      })
      .catch(() => {
        fail("Please contact Service Provider");
      })
      .finally(() => setLoading(false));
  };

  const handleChange = (field, value) => {
    setPreviousIndex(0);
    setCriteria((prev) => ({
      ...prev,
      startIndex: 0,
      [field]: value,
    }));
  };

  const totalAmount = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const viewBill = (fileName) => {
    if (!fileName) return;
    const url = `${ENDPOINT.VIEW_FILE}?path=expense&fileName=${encodeURIComponent(fileName)}&type=1`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handlePagination = (index) => {
    if (index < 0) return;
    setPreviousIndex(index);
    setCriteria((prev) => ({
      ...prev,
      startIndex: index * prev.maxRecords,
    }));
  };

  const exportExcel = () => {
    if (!expenses.length) {
      fail("No expense records to export");
      return;
    }
    const rows = expenses.map((e, idx) => ({
      "#": criteria.startIndex + idx + 1,
      Type: e.type || "-",
      Scope: e.scope || "-",
      Description: e.description || "-",
      Amount: Number(e.amount || 0),
      Date: e.expenseDate ? new Date(e.expenseDate).toLocaleDateString("en-IN") : "-",
    }));
    exportRowsToExcel(rows, "branch-expenses.xlsx", "Expenses");
    success("Excel file downloaded successfully.");
  };

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header
        title="Branch Management"
        subTitle="Manage branch expenses"
        dashboard="2"
      />

      <BorderHeader message={t("Shop Expense", "Shop Expense")} />

      <div className="card border-0 shadow-sm">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="mb-0 fw-bold">{t("Expense List", "Expense List")}</h5>
            <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle fs-6 px-3 py-2">
              {t("Total", "Total")}: {formatInr(totalAmount)}
            </span>
          </div>

          {/* Responsive Bootstrap Filters */}
          <div className="row g-2 mb-3 align-items-end">
            <div className="col-6 col-sm-4 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Year", "Year")}</label>
              <input
                type="number"
                className="form-control form-control-sm"
                placeholder="Year"
                value={criteria.year}
                onChange={(e) => handleChange("year", e.target.value ? Number(e.target.value) : 0)}
              />
            </div>

            <div className="col-6 col-sm-4 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Month", "Month")}</label>
              <select
                className="form-select form-select-sm"
                value={criteria.month}
                onChange={(e) => handleChange("month", e.target.value ? Number(e.target.value) : 0)}
              >
                <option value={0}>All Months</option>
                {[
                  "January", "February", "March", "April",
                  "May", "June", "July", "August",
                  "September", "October", "November", "December",
                ].map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-sm-4 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Expense Type", "Expense Type")}</label>
              <select
                className="form-select form-select-sm"
                value={criteria.type}
                onChange={(e) => handleChange("type", e.target.value)}
              >
                <option value="">All Types</option>
                {expenseCategories.map((cat) => (
                  <optgroup key={cat.label} label={cat.label}>
                    {cat.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="col-6 col-sm-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("Start Date", "Start Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                locale={enUS}
                dateFormat="yyyy-MM-dd"
                placeholderText="Start Date"
                selected={criteria.startDate}
                maxDate={criteria.endDate}
                onChange={(date) => handleChange("startDate", date)}
              />
            </div>

            <div className="col-6 col-sm-6 col-md-2">
              <label className="form-label small fw-semibold text-muted mb-1">{t("End Date", "End Date")}</label>
              <DatePicker
                wrapperClassName="w-100"
                className="form-control form-control-sm w-100"
                locale={enUS}
                dateFormat="yyyy-MM-dd"
                placeholderText="End Date"
                selected={criteria.endDate}
                minDate={criteria.startDate}
                onChange={(date) => handleChange("endDate", date)}
              />
            </div>

            <div className="col-12 col-md-2 d-flex gap-2">
              <button type="button" className="btn btn-primary btn-sm flex-fill" onClick={exportExcel}>
                {t("Excel", "Excel")}
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm flex-fill" onClick={clearFilter}>
                {t("Clear", "Clear")}
              </button>
            </div>
          </div>

          {/* Responsive Table */}
          <div className="table-responsive">
            <table className="table table-bordered table-hover align-middle mb-0">
              <thead className="table-light text-nowrap">
                <tr>
                  <th>#</th>
                  <th>{t("Type", "Type")}</th>
                  <th>{t("Scope", "Scope")}</th>
                  <th>{t("Description", "Description")}</th>
                  <th className="text-end">{t("Amount", "Amount")}</th>
                  <th>{t("Date", "Date")}</th>
                  <th>{t("Bill", "Bill")}</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {loading ? "Loading expenses..." : t("No Data Found", "No Data Found")}
                    </td>
                  </tr>
                ) : (
                  expenses.map((e, i) => (
                    <tr key={e.id || i}>
                      <td>{criteria.startIndex + i + 1}</td>
                      <td>
                        <span className="badge bg-primary bg-opacity-10 text-primary">{e.type || "-"}</span>
                      </td>
                      <td>{e.scope || "-"}</td>
                      <td>{e.description || "-"}</td>
                      <td className="text-end fw-semibold text-nowrap">{formatInr(e.amount)}</td>
                      <td className="text-nowrap">
                        {e.expenseDate
                          ? new Date(e.expenseDate).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </td>
                      <td className="text-nowrap">
                        {e.proof ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => viewBill(e.proof)}
                          >
                            {t("View Bill", "View Bill")}
                          </button>
                        ) : (
                          <span className="text-muted small">{t("No Bill", "No Bill")}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <nav aria-label="Page navigation" className="mt-3">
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
              <li className={`page-item ${expenses.length < criteria.maxRecords ? "disabled" : ""}`}>
                <button type="button" className="page-link" onClick={() => handlePagination(previousIndex + 1)}>
                  {t("Next", "Next")}
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      {loading && <Loader isOpen={true} progress={95} />}
    </div>
  );
};

export default ShopExpense;
