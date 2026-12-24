import React, { useState, useEffect, useRef } from "react";
import { Row, Col, Card, Badge, ButtonGroup, Button, Form, Collapse, OverlayTrigger, Tooltip as BsTooltip } from "react-bootstrap";
import { Bar, Line, Doughnut } from "react-chartjs-2";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import { fail } from "../../redux/WebTostar";
import Header from "../Header";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { enUS } from "date-fns/locale";
import Cookies from "js-cookie";
import { useTranslation } from "../../i18n";

const labelMap = {
  Day: "Daily",
  Month: "Monthly",
  Year: "Yearly",
};

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

const InventoryDashboardAdvanced = () => {
  const { t } = useTranslation();
  const divRef = useRef();

  const secret = Cookies.get("secretCode");
  const dispatch = useDispatch();
  const [period, setPeriod] = useState("Day");
  const [graphType, setGraphType] = useState("bar");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [dashboard, setDashboard] = useState(null);

  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchData(secret, period, startDate, endDate, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const searchFilter = () => {
    if (startDate !== null && endDate !== null) {
      setPeriod("Period");
      fetchData(secret, "Period", startDate, endDate, search);
    } else {
      fail("Select the date range filter");
    }
  };

  const clearFilter = () => {
    setEndDate(null);
    setStartDate(null);
    setSearch("");
    setPeriod("Day");
  };

  const fetchData = (userId, cycle, fromDate, toDate, query) => {
    API.fetchDashboardData(dispatch, {
      userId,
      cycle,
      startDate: fromDate,
      endDate: toDate,
      searchKeyWords: query || null,
    })
      .then((res) => {
        setDashboard(res?.payload?.data?.dashboard || null);
      })
      .catch((err) => {
        console.log("Error:", err);
      });
  };

  const filteredInventory = dashboard?.itemSalesCompare?.filter((i) => {
    if (search) {
      return i.name?.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  const filterPeriod = (cycle) => {
    return cycle !== "Period" ? cycle.includes(period) : true;
  };

  const barData = {
    labels: filteredInventory?.filter((i) => filterPeriod(i.cycle)).map((i) => i.name),
    datasets: [
      {
        label: `${t("Current", "Current")} ${t(labelMap[period] || period, period)} ${t("Sales", "Sales")}`,
        data: filteredInventory
          ?.filter((i) => filterPeriod(i.cycle))
          .map((i) =>
            i.cycle !== "Period"
              ? i.cycle.includes("Day")
                ? i.day
                : i.cycle.includes("Month")
                ? i.month
                : i.year
              : i.selectedFilter
          ),
        backgroundColor: "#2563eb",
        borderRadius: 4,
      },
      {
        label: `${t("Previous", "Previous")} ${t(labelMap[period] || period, period)} ${t("Sales", "Sales")}`,
        data: filteredInventory
          ?.filter((i) => filterPeriod(i.cycle))
          .map((i) =>
            i.cycle !== "Period"
              ? i.cycle.includes("Day")
                ? i.previousDay
                : i.cycle.includes("Month")
                ? i.previousMonth
                : i.previousYear
              : i.previousSelectedFilter
          ),
        backgroundColor: "#a855f7",
        borderRadius: 4,
      },
      {
        label: t("dashboard.currentStock", "Current Stock"),
        data: filteredInventory?.filter((i) => filterPeriod(i.cycle)).map((i) => i.qty),
        backgroundColor: "#10b981",
        borderRadius: 4,
      },
    ],
  };

  const lineData = {
    labels: filteredInventory?.filter((i) => filterPeriod(i.cycle)).map((i) => i.name),
    datasets: [
      {
        label: `${t("Current", "Current")} ${t(labelMap[period] || period, period)} ${t("Sales", "Sales")}`,
        data: filteredInventory
          ?.filter((i) => filterPeriod(i.cycle))
          .map((i) =>
            i.cycle !== "Period"
              ? i.cycle.includes("Day")
                ? i.day
                : i.cycle.includes("Month")
                ? i.month
                : i.year
              : i.selectedFilter
          ),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37,99,235,0.3)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
      },
      {
        label: `${t("Previous", "Previous")} ${t(labelMap[period] || period, period)} ${t("Sales", "Sales")}`,
        data: filteredInventory
          ?.filter((i) => filterPeriod(i.cycle))
          .map((i) =>
            i.cycle !== "Period"
              ? i.cycle.includes("Day")
                ? i.previousDay
                : i.cycle.includes("Month")
                ? i.previousMonth
                : i.previousYear
              : i.previousSelectedFilter
          ),
        borderColor: "#a855f7",
        backgroundColor: "rgba(168,85,247,0.3)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
      },
      {
        label: t("dashboard.currentStock", "Current Stock"),
        data: filteredInventory?.filter((i) => filterPeriod(i.cycle)).map((i) => i.qty),
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.3)",
        fill: true,
        tension: 0.4,
        pointRadius: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", labels: { boxWidth: 12, fontSize: 11 } },
      title: {
        display: true,
        text: graphType === "bar" ? `📊 ${t("dashboard.salesComparison", "Sales Comparison")}` : `📈 ${t("dashboard.salesAreaTrend", "Sales Area Trend")}`,
        padding: { top: 0, bottom: 5 },
      },
    },
    scales: { y: { beginAtZero: true } },
  };

  const donutData = {
    labels: [t("dashboard.lowStock", "Low Stock"), t("dashboard.goodStock", "Good Stock")],
    datasets: [
      {
        label: t("dashboard.productStockStatus", "Product Stock Status"),
        data: [dashboard?.lowStock || 0, (filteredInventory?.length || 0) - (dashboard?.lowStock || 0)],
        backgroundColor: ["#ef4444", "#22c55e"],
        borderColor: "#fff",
        borderWidth: 2,
        cutout: "70%",
      },
    ],
  };

  const cardStyle = {
    borderRadius: "6px",
    padding: "8px 12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
    textAlign: "left",
  };

  const displayProfit = Math.max(0, Number(dashboard?.profit) || 0);

  // -10000 -> "-₹10,000" , 10000 -> "₹10,000"
  const formatSignedINR = (value) => {
    const n = Number(value) || 0;
    const abs = Math.abs(n).toLocaleString("en-IN");
    return n < 0 ? `-₹${abs}` : `₹${abs}`;
  };

  return (
    <div ref={divRef} className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header
        title="Sales Dashboard"
        subTitle="View branch sales analytics and performance"
        dashboard="2"
      />

      {/* 🌟 HEADER & FILTER BAR */}
      <Card className="border-0 shadow-sm mb-3 rounded-3 overflow-hidden">
        <div
          style={{ background: "linear-gradient(90deg, #1D4ED8, #4338CA)" }}
          className="text-white px-3 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2 fw-semibold"
        >
          <span>{t("dashboard.title", "Inventory Sales Dashboard")}</span>
          <Badge bg="light" text="primary" className="px-2 py-1 rounded-pill">
            {period === "Period" ? t("dashboard.customRange", "Custom Range") : t(labelMap[period], labelMap[period])} {t("dashboard.mode", "Mode")}
          </Badge>
        </div>

        {/* CYCLE TOGGLE BAR */}
        <div className="px-3 py-2 bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="fw-bold text-muted small">{t("dashboard.cycle", "CYCLE")}:</span>
            <ButtonGroup size="sm" className="shadow-sm">
              {["Day", "Month", "Year"].map((p) => (
                <Button
                  key={p}
                  variant={period === p ? "primary" : "outline-primary"}
                  className="px-3 fw-semibold py-1"
                  onClick={() => {
                    setPeriod(p);
                    setStartDate(null);
                    setEndDate(null);
                    setSearch("");
                  }}
                >
                  {t(labelMap[p], labelMap[p])}
                </Button>
              ))}
            </ButtonGroup>
          </div>

          <Button
            size="sm"
            variant={showFilters ? "primary" : "outline-primary"}
            className="rounded-pill px-3 py-1 shadow-sm d-flex align-items-center gap-1 fw-semibold"
            onClick={() => setShowFilters(!showFilters)}
          >
            <span>{t("dashboard.advancedFilters", "Advanced Filters")}</span>
            <span className="ms-1">{showFilters ? "▲" : "▼"}</span>
          </Button>
        </div>

        {/* COLLAPSIBLE ADVANCED FILTERS */}
        <Collapse in={showFilters}>
          <div>
            <div className="p-3 bg-light border-top">
              <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={4} lg={2}>
                  <Form.Group>
                    <Form.Label className="small fw-bold text-muted mb-1">{t("dashboard.chartType", "Chart Type")}</Form.Label>
                    <Form.Select
                      size="sm"
                      value={graphType}
                      onChange={(e) => setGraphType(e.target.value)}
                    >
                      <option value="bar">{t("Bar Chart", "Bar Chart")}</option>
                      <option value="line">{t("Area Line Chart", "Area Line Chart")}</option>
                    </Form.Select>
                  </Form.Group>
                </Col>

                <Col xs={12} sm={6} md={4} lg={3}>
                  <Form.Group>
                    <Form.Label className="small fw-bold text-muted mb-1">{t("dashboard.searchItem", "Search Item")}</Form.Label>
                    <Form.Control
                      size="sm"
                      placeholder={t("dashboard.searchPlaceholder", "Category, Product...")}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </Form.Group>
                </Col>

                <Col xs={12} sm={6} md={4} lg={2}>
                  <Form.Group>
                    <Form.Label className="small fw-bold text-muted mb-1">{t("labels.fromDate", "From Date")}</Form.Label>
                    <DatePicker
                      wrapperClassName="w-100"
                      className="form-control form-control-sm w-100"
                      locale={enUS}
                      popperPlacement="bottom-start"
                      dateFormat="yyyy-MM-dd"
                      placeholderText={t("labels.fromDate", "From")}
                      selected={startDate}
                      onChange={(date) => setStartDate(date)}
                    />
                  </Form.Group>
                </Col>

                <Col xs={12} sm={6} md={4} lg={2}>
                  <Form.Group>
                    <Form.Label className="small fw-bold text-muted mb-1">{t("labels.toDate", "To Date")}</Form.Label>
                    <DatePicker
                      wrapperClassName="w-100"
                      className="form-control form-control-sm w-100"
                      locale={enUS}
                      popperPlacement="bottom-start"
                      dateFormat="yyyy-MM-dd"
                      placeholderText={t("labels.toDate", "To")}
                      selected={endDate}
                      onChange={(date) => setEndDate(date)}
                    />
                  </Form.Group>
                </Col>

                <Col xs={12} md={8} lg={3}>
                  <div className="d-flex gap-2">
                    <Button size="sm" onClick={searchFilter} className="w-50" variant="primary">
                      {t("common.apply", "Apply")}
                    </Button>
                    <Button size="sm" onClick={clearFilter} className="w-50" variant="secondary">
                      {t("common.reset", "Reset")}
                    </Button>
                  </div>
                </Col>
              </Row>
            </div>
          </div>
        </Collapse>
      </Card>

      {/* 📊 SUMMARY CARDS */}
      <Row className="g-2 g-md-3 mb-3">
        <Col xs={6} sm={4} md={3} xl>
          <Card style={cardStyle} className="border-0 shadow-sm h-100">
            <span className="text-muted small">{t("dashboard.totalStock", "Total Stock")}</span>
            <div className="fs-6 fw-bold text-dark">{dashboard?.totalStock || 0}</div>
          </Card>
        </Col>
        <Col xs={6} sm={4} md={3} xl>
          <Card style={cardStyle} className="border-0 shadow-sm h-100">
            <span className="text-muted small">{t("dashboard.totalValue", "Total Stock Value")}</span>
            <div className="fs-6 fw-bold text-dark">{formatINR(dashboard?.totalValue || 0)}</div>
          </Card>
        </Col>
        <Col xs={6} sm={4} md={3} xl>
          <Card style={cardStyle} className="border-0 shadow-sm h-100">
            <span className="text-muted small">{t("dashboard.expense", "Expense")}</span>
            <div className="fs-6 fw-bold text-danger">{formatINR(dashboard?.totalExpense || 0)}</div>
          </Card>
        </Col>
        <Col xs={6} sm={4} md={3} xl>
          <Card style={cardStyle} className="border-0 shadow-sm h-100">
            <span className="text-muted small">{t("dashboard.sold", "Sold")}</span>
            <div className="fs-6 fw-bold text-primary">{formatINR(dashboard?.totalSalesAmount || 0)}</div>
          </Card>
        </Col>
        <Col xs={6} sm={4} md={3} xl>
          <Card style={cardStyle} className="border-0 shadow-sm h-100">
            <span className="text-muted small">{t("dashboard.profit", "Profit")}</span>
            <div className="fs-6 fw-bold text-success">{formatINR(displayProfit)}</div>
          </Card>
        </Col>
        <Col xs={6} sm={4} md={3} xl>
          <Card style={{ ...cardStyle, position: "relative" }} className="border-0 shadow-sm h-100 mt-2 mt-xl-0">
            <span className="badge bg-secondary" style={{ position: "absolute", top: "-9px", left: "10px", fontSize: "10px" }}>
              Payment
            </span>
            <div className="d-flex justify-content-between align-items-center small">
              <span className="text-muted">Received</span>
              <span className="fw-bold text-success">₹{Number(dashboard?.totalPaidAmount ?? 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center small">
              <span className="text-muted">Due</span>
              <span className="fw-bold text-primary">₹{Number(dashboard?.totalPendingAmount ?? 0).toLocaleString("en-IN")}</span>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6} md={6} xl>
          <Card style={{ ...cardStyle, position: "relative" }} className="border-0 shadow-sm h-100 mt-2 mt-xl-0">
            <OverlayTrigger
              placement="top"
              overlay={
                <BsTooltip id="payment-mode-tip">
                  <div className="text-start">
                    <div><strong>+</strong> Credit: amount received</div>
                    <div><strong>−</strong> Debit: refund paid out</div>
                  </div>
                </BsTooltip>
              }
            >
              <span className="badge bg-secondary" style={{ position: "absolute", top: "-9px", left: "10px", fontSize: "10px", cursor: "help" }}>
                Mode ⓘ
              </span>
            </OverlayTrigger>
            <div className="d-flex justify-content-between align-items-center small">
              <span className="text-muted">Cash</span>
              <span className="fw-bold text-success">{formatSignedINR(dashboard?.cashPayment)}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center small">
              <span className="text-muted">Online</span>
              <span className="fw-bold text-primary">{formatSignedINR(dashboard?.onlinePayment)}</span>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 📈 CHARTS */}
      <Row className="g-3 pb-3">
        <Col xs={12} lg={8}>
          <Card style={{ height: "clamp(260px, 45vh, 360px)" }} className="border-0 shadow-sm p-2 p-sm-3">
            <div className="w-100 h-100">
              {graphType === "bar" ? (
                <Bar data={barData} options={chartOptions} />
              ) : (
                <Line data={lineData} options={chartOptions} />
              )}
            </div>
          </Card>
        </Col>
        <Col xs={12} lg={4}>
          <Card style={{ height: "clamp(260px, 45vh, 360px)" }} className="border-0 shadow-sm p-2 p-sm-3 d-flex align-items-center justify-content-center">
            <div className="w-100 h-100">
              <Doughnut data={donutData} options={{ maintainAspectRatio: false }} />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default InventoryDashboardAdvanced;