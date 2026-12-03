import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import QunicLogo from "../components/QunicLogo";
import { printOrderSlip, downloadOrderSlipPdf } from "../components/orderSlipHelper";

const generateUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "ord_" + Date.now() + "_" + Math.random().toString(36).substring(2, 10);
};

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const INITIAL_CUSTOMER = {
  customerName: "",
  companyName: "",
  mobile: "",
  whatsapp: "",
  email: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstNumber: "",
  additionalRequirement: "",
};

const OnlineOrderPage = () => {
  const [step, setStep] = useState(1); // 1: Products, 2: Customer, 3: Summary, 4: Confirmation
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [products, setProducts] = useState([]);

  // Product selections keyed by productCode
  const [selections, setSelections] = useState({});
  const [softwareMobileEnabled, setSoftwareMobileEnabled] = useState(false);

  // Customer details
  const [customer, setCustomer] = useState(INITIAL_CUSTOMER);
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [errors, setErrors] = useState({});

  // Server-computed order quote & created order
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quote, setQuote] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(generateUuid);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [paymentFailedMsg, setPaymentFailedMsg] = useState("");
  const [mockCheckoutData, setMockCheckoutData] = useState(null);

  useEffect(() => {
    fetchCatalog();
  }, []);

  const fetchCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const res = await axios.get(ENDPOINT.ONLINE_PRODUCTS);
      const list = res?.data?.data?.products || [];
      setProducts(list);

      const initialSel = {};
      list.forEach((p) => {
        const brandKeys = p.variants?.brands ? Object.keys(p.variants.brands) : [];
        const firstBrand = brandKeys[0] || "";
        const firstModel = firstBrand && p.variants.brands[firstBrand]?.[0] ? p.variants.brands[firstBrand][0] : "";
        initialSel[p.productCode] = {
          selected: false,
          quantity: 1,
          brand: firstBrand,
          model: firstModel,
          configuration: "",
        };
      });
      setSelections(initialSel);
    } catch (err) {
      fail("Unable to load product catalog. Please refresh.");
    } finally {
      setLoadingCatalog(false);
    }
  };

  const hardwareProducts = products.filter((p) => p.productType === "HARDWARE");
  const desktopProduct = products.find((p) => p.productCode === "SOFTWARE_DESKTOP");
  const androidProduct = products.find((p) => p.productCode === "SOFTWARE_MOBILE_ANDROID");
  const iosProduct = products.find((p) => p.productCode === "SOFTWARE_MOBILE_IOS");

  const toggleProduct = (code) => {
    setSelections((prev) => ({
      ...prev,
      [code]: {
        ...prev[code],
        selected: !prev[code]?.selected,
        quantity: Math.max(1, prev[code]?.quantity || 1),
      },
    }));
  };

  const updateQty = (code, delta) => {
    setSelections((prev) => {
      const curr = prev[code]?.quantity || 1;
      const next = Math.max(1, curr + delta);
      return {
        ...prev,
        [code]: { ...prev[code], quantity: next },
      };
    });
  };

  const updateVariantField = (code, field, value, product) => {
    setSelections((prev) => {
      const next = { ...prev[code], [field]: value };
      if (field === "brand" && product?.variants?.brands) {
        const models = product.variants.brands[value] || [];
        next.model = models[0] || "";
      }
      return { ...prev, [code]: next };
    });
  };

  const handleToggleSoftwareMobile = () => {
    const nextEnabled = !softwareMobileEnabled;
    setSoftwareMobileEnabled(nextEnabled);
    if (!nextEnabled) {
      setSelections((prev) => ({
        ...prev,
        SOFTWARE_MOBILE_ANDROID: { ...prev.SOFTWARE_MOBILE_ANDROID, selected: false },
        SOFTWARE_MOBILE_IOS: { ...prev.SOFTWARE_MOBILE_IOS, selected: false },
      }));
    } else if (androidProduct && !selections.SOFTWARE_MOBILE_ANDROID?.selected && !selections.SOFTWARE_MOBILE_IOS?.selected) {
      setSelections((prev) => ({
        ...prev,
        SOFTWARE_MOBILE_ANDROID: { ...prev.SOFTWARE_MOBILE_ANDROID, selected: true, quantity: 1 },
      }));
    }
  };

  const getSelectedItemsPayload = () => {
    return products
      .filter((p) => selections[p.productCode]?.selected)
      .map((p) => {
        const sel = selections[p.productCode];
        return {
          productId: p.id,
          productCode: p.productCode,
          brand: p.productType === "HARDWARE" ? sel.brand || "" : "",
          model: p.productType === "HARDWARE" ? sel.model || "" : "",
          configuration: sel.configuration || "",
          quantity: Math.max(1, sel.quantity || 1),
        };
      });
  };

  const hasHardwareSelected = products.some(
    (p) => p.productType === "HARDWARE" && selections[p.productCode]?.selected
  );

  const handleCustomerChange = (e) => {
    const { name, value } = e.target;
    let nextVal = value;
    if (name === "mobile" || name === "whatsapp") {
      nextVal = value.replace(/\D/g, "").slice(0, 10);
    } else if (name === "pincode") {
      nextVal = value.replace(/\D/g, "").slice(0, 6);
    } else if (name === "gstNumber") {
      nextVal = value.toUpperCase().slice(0, 15);
    }

    setCustomer((prev) => {
      const updated = { ...prev, [name]: nextVal };
      if (name === "mobile" && sameAsMobile) {
        updated.whatsapp = nextVal;
      }
      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleNextFromStep1 = () => {
    const items = getSelectedItemsPayload();
    if (items.length === 0) {
      fail("Please select at least one product or software option.");
      return;
    }
    if (softwareMobileEnabled && !selections.SOFTWARE_MOBILE_ANDROID?.selected && !selections.SOFTWARE_MOBILE_IOS?.selected) {
      fail("Please choose Android and/or iOS under Mobile Software.");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateCustomer = () => {
    const nextErr = {};
    if (!customer.customerName.trim()) nextErr.customerName = "Full Name is required";
    if (!/^[6-9]\d{9}$/.test(customer.mobile.trim())) {
      nextErr.mobile = "Enter a valid 10-digit mobile number";
    }
    if (customer.whatsapp && !/^[6-9]\d{9}$/.test(customer.whatsapp.trim())) {
      nextErr.whatsapp = "Enter a valid 10-digit WhatsApp number";
    }
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
      nextErr.email = "Enter a valid email address";
    }
    if (hasHardwareSelected) {
      if (!customer.address.trim()) nextErr.address = "Delivery address is required for hardware";
      if (!/^[1-9][0-9]{5}$/.test(customer.pincode.trim())) {
        nextErr.pincode = "Valid 6-digit pincode is required for hardware";
      }
    } else if (customer.pincode && !/^[1-9][0-9]{5}$/.test(customer.pincode.trim())) {
      nextErr.pincode = "Enter a valid 6-digit pincode";
    }
    if (
      customer.gstNumber &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(customer.gstNumber.trim())
    ) {
      nextErr.gstNumber = "Enter a valid 15-character GST number";
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const handleNextToSummary = async () => {
    if (!validateCustomer()) return;

    setQuoteLoading(true);
    try {
      const items = getSelectedItemsPayload();
      const res = await axios.post(ENDPOINT.ONLINE_ORDERS_CALCULATE, { items });
      setQuote(res?.data?.data || null);
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      fail(err?.response?.data?.message || "Failed to calculate order summary.");
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (submittingPayment) return;
    setSubmittingPayment(true);
    setPaymentFailedMsg("");

    try {
      let orderInfo = createdOrder;
      if (!orderInfo) {
        const orderPayload = {
          idempotencyKey,
          ...customer,
          whatsapp: sameAsMobile ? customer.mobile : customer.whatsapp,
          items: getSelectedItemsPayload(),
        };
        const orderRes = await axios.post(ENDPOINT.ONLINE_ORDERS_CREATE, orderPayload);
        orderInfo = orderRes?.data?.data;
        setCreatedOrder(orderInfo);
      }

      const payRes = await axios.post(`${ENDPOINT.ONLINE_ORDER_PAYMENT}/${orderInfo.orderId}/payment`);
      const payData = payRes?.data?.data;

      if (payData?.mockMode) {
        setMockCheckoutData({ orderInfo, payData });
        setSubmittingPayment(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        fail("Unable to load Razorpay payment gateway. Please check your connection.");
        setSubmittingPayment(false);
        return;
      }

      const options = {
        key: payData.keyId,
        amount: payData.amountInPaise,
        currency: payData.currency || "INR",
        name: "QunicApp",
        description: `Online Order ${payData.orderNumber}`,
        order_id: payData.razorpayOrderId,
        handler: async function (response) {
          await verifyBackendPayment({
            orderId: orderInfo.orderId,
            razorpayOrderId: response.razorpay_order_id || payData.razorpayOrderId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: function () {
            setSubmittingPayment(false);
          },
        },
        prefill: {
          name: customer.customerName,
          email: customer.email || "",
          contact: customer.mobile,
        },
        theme: { color: "#2563eb" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", async function (resp) {
        const reason = resp?.error?.description || "Payment declined";
        await handlePaymentFailure(orderInfo.orderId, payData.razorpayOrderId, resp?.error?.metadata?.payment_id, reason);
      });
      rzp.open();
    } catch (err) {
      fail(err?.response?.data?.message || "Error creating payment order.");
      setSubmittingPayment(false);
    }
  };

  const verifyBackendPayment = async (verifyPayload) => {
    setSubmittingPayment(true);
    try {
      const res = await axios.post(ENDPOINT.ONLINE_PAYMENT_VERIFY, verifyPayload);
      const data = res?.data?.data;
      setConfirmedOrder(data);
      setMockCheckoutData(null);
      setStep(4);
      success("Payment verified and order confirmed!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg = err?.response?.data?.message || "Payment verification failed.";
      setPaymentFailedMsg(msg);
      fail(msg);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handlePaymentFailure = async (orderId, razorpayOrderId, razorpayPaymentId, reason) => {
    try {
      await axios.post(ENDPOINT.ONLINE_PAYMENT_FAIL, {
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
        reason,
      });
    } catch (ignored) {}
    setMockCheckoutData(null);
    setPaymentFailedMsg(reason || "Payment failed. Please retry.");
    fail("Payment failed: " + reason);
    setSubmittingPayment(false);
  };

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(val || 0);

  return (
    <div style={{ minHeight: "100vh", background: "#f5f9ff", overflowX: "hidden" }}>
      {/* Top Navbar */}
      <header className="bg-white border-bottom shadow-sm sticky-top">
        <div className="container py-2 py-md-3 d-flex justify-content-between align-items-center">
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none">
            <QunicLogo size={40} />
            <div>
              <div className="fw-bold text-dark" style={{ fontSize: "18px", letterSpacing: "0.5px" }}>
                Qunic<span style={{ color: "#2563eb" }}>App</span>
              </div>
              <small className="text-muted d-none d-sm-block" style={{ fontSize: "11px" }}>
                Online Product &amp; Software Order
              </small>
            </div>
          </Link>
          <Link to="/" className="btn btn-outline-secondary btn-sm px-3">
            ← Back to Home
          </Link>
        </div>
      </header>

      <div className="container py-4 px-3">
        {/* Stepper */}
        <div className="row justify-content-center mb-4">
          <div className="col-12 col-lg-10">
            <div className="card border-0 shadow-sm p-3 rounded-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                {[
                  { num: 1, label: "Select Products" },
                  { num: 2, label: "Customer Details" },
                  { num: 3, label: "Order Summary" },
                  { num: 4, label: "Confirmation" },
                ].map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <div
                      key={s.num}
                      className="d-flex align-items-center gap-2"
                      style={{ opacity: active || done ? 1 : 0.55 }}
                    >
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold"
                        style={{
                          width: "30px",
                          height: "30px",
                          fontSize: "13px",
                          backgroundColor: done ? "#16a34a" : active ? "#2563eb" : "#e2e8f0",
                          color: done || active ? "#ffffff" : "#475569",
                        }}
                      >
                        {done ? "✓" : s.num}
                      </span>
                      <span className={`small fw-semibold ${active ? "text-primary" : "text-dark"}`}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* STEP 1: PRODUCT SELECTION */}
        {step === 1 && (
          <div className="row justify-content-center">
            <div className="col-12 col-lg-10">
              {loadingCatalog ? (
                <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                  <div className="spinner-border text-primary mx-auto" role="status" />
                  <p className="text-muted mt-3 mb-0">Loading products and pricing...</p>
                </div>
              ) : (
                <>
                  {/* HARDWARE SECTION */}
                  <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
                    <div className="card-header bg-white border-bottom py-3 px-4">
                      <span className="badge bg-primary bg-opacity-10 text-primary mb-1">HARDWARE</span>
                      <h5 className="fw-bold mb-0">POS &amp; Printing Hardware</h5>
                    </div>
                    <div className="card-body p-3 p-md-4">
                      <div className="row g-3">
                        {hardwareProducts.map((prod) => {
                          const sel = selections[prod.productCode] || { selected: false, quantity: 1 };
                          const brands = prod.variants?.brands ? Object.keys(prod.variants.brands) : [];
                          const models = sel.brand && prod.variants?.brands ? prod.variants.brands[sel.brand] || [] : [];
                          return (
                            <div key={prod.productCode} className="col-12 col-md-6">
                              <div
                                className={`border rounded-4 p-3 h-100 ${
                                  sel.selected ? "border-primary bg-primary bg-opacity-10" : "bg-white"
                                }`}
                                style={{ transition: "all 0.2s" }}
                              >
                                <div
                                  className="d-flex justify-content-between align-items-start gap-2 mb-2"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => toggleProduct(prod.productCode)}
                                >
                                  <div className="d-flex align-items-start gap-2">
                                    <input
                                      type="checkbox"
                                      className="form-check-input mt-1"
                                      checked={!!sel.selected}
                                      onChange={() => {}}
                                      style={{ width: "20px", height: "20px", cursor: "pointer" }}
                                    />
                                    <div>
                                      <h6 className="fw-bold mb-1">{prod.productName}</h6>
                                      <p className="text-muted small mb-0">{prod.description}</p>
                                    </div>
                                  </div>
                                  <div className="text-end flex-shrink-0">
                                    <span className="fw-bold text-primary">{formatINR(prod.unitPrice)}</span>
                                    {prod.discountPercent > 0 && (
                                      <small className="d-block text-success" style={{ fontSize: "11px" }}>
                                        {prod.discountPercent}% OFF
                                      </small>
                                    )}
                                  </div>
                                </div>

                                {sel.selected && (
                                  <div className="mt-3 pt-3 border-top bg-white rounded-3 p-3">
                                    <div className="row g-2">
                                      {brands.length > 0 && (
                                        <div className="col-12 col-sm-6">
                                          <label className="form-label small fw-bold mb-1">Brand</label>
                                          <select
                                            className="form-select form-select-sm"
                                            value={sel.brand || ""}
                                            onChange={(e) =>
                                              updateVariantField(prod.productCode, "brand", e.target.value, prod)
                                            }
                                          >
                                            {brands.map((b) => (
                                              <option key={b} value={b}>{b}</option>
                                            ))}
                                          </select>
                                        </div>
                                      )}
                                      {models.length > 0 && (
                                        <div className="col-12 col-sm-6">
                                          <label className="form-label small fw-bold mb-1">Model</label>
                                          <select
                                            className="form-select form-select-sm"
                                            value={sel.model || ""}
                                            onChange={(e) =>
                                              updateVariantField(prod.productCode, "model", e.target.value, prod)
                                            }
                                          >
                                            {models.map((m) => (
                                              <option key={m} value={m}>{m}</option>
                                            ))}
                                          </select>
                                        </div>
                                      )}
                                      <div className="col-12 col-sm-7">
                                        <label className="form-label small fw-bold mb-1">
                                          Optional Configuration
                                        </label>
                                        <input
                                          type="text"
                                          className="form-control form-control-sm"
                                          placeholder="e.g. USB + WiFi / Label rolls"
                                          value={sel.configuration || ""}
                                          onChange={(e) =>
                                            updateVariantField(prod.productCode, "configuration", e.target.value, prod)
                                          }
                                        />
                                      </div>
                                      <div className="col-12 col-sm-5">
                                        <label className="form-label small fw-bold mb-1">Quantity</label>
                                        <div className="input-group input-group-sm">
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary fw-bold"
                                            onClick={() => updateQty(prod.productCode, -1)}
                                            disabled={(sel.quantity || 1) <= 1}
                                          >
                                            -
                                          </button>
                                          <input
                                            type="text"
                                            readOnly
                                            className="form-control text-center fw-bold bg-white"
                                            value={sel.quantity || 1}
                                          />
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary fw-bold"
                                            onClick={() => updateQty(prod.productCode, 1)}
                                          >
                                            +
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* SOFTWARE SECTION */}
                  <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
                    <div className="card-header bg-white border-bottom py-3 px-4">
                      <span className="badge bg-info bg-opacity-10 text-info mb-1">SOFTWARE</span>
                      <h5 className="fw-bold mb-0">QunicApp Software Licenses</h5>
                    </div>
                    <div className="card-body p-3 p-md-4">
                      <div className="row g-3">
                        {/* Software Desktop */}
                        {desktopProduct && (
                          <div className="col-12 col-md-6">
                            <div
                              className={`border rounded-4 p-3 h-100 ${
                                selections.SOFTWARE_DESKTOP?.selected
                                  ? "border-primary bg-primary bg-opacity-10"
                                  : "bg-white"
                              }`}
                            >
                              <div
                                className="d-flex justify-content-between align-items-start gap-2"
                                style={{ cursor: "pointer" }}
                                onClick={() => toggleProduct("SOFTWARE_DESKTOP")}
                              >
                                <div className="d-flex align-items-start gap-2">
                                  <input
                                    type="checkbox"
                                    className="form-check-input mt-1"
                                    checked={!!selections.SOFTWARE_DESKTOP?.selected}
                                    onChange={() => {}}
                                    style={{ width: "20px", height: "20px", cursor: "pointer" }}
                                  />
                                  <div>
                                    <h6 className="fw-bold mb-1">Software Desktop</h6>
                                    <p className="text-muted small mb-0">{desktopProduct.description}</p>
                                  </div>
                                </div>
                                <div className="text-end flex-shrink-0">
                                  <span className="fw-bold text-primary">{formatINR(desktopProduct.unitPrice)}</span>
                                  {desktopProduct.discountPercent > 0 && (
                                    <small className="d-block text-success" style={{ fontSize: "11px" }}>
                                      {desktopProduct.discountPercent}% OFF
                                    </small>
                                  )}
                                </div>
                              </div>

                              {selections.SOFTWARE_DESKTOP?.selected && (
                                <div className="mt-3 pt-3 border-top bg-white rounded-3 p-3 d-flex justify-content-between align-items-center">
                                  <span className="small fw-bold">Quantity (Licenses)</span>
                                  <div className="input-group input-group-sm" style={{ width: "120px" }}>
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary fw-bold"
                                      onClick={() => updateQty("SOFTWARE_DESKTOP", -1)}
                                      disabled={(selections.SOFTWARE_DESKTOP?.quantity || 1) <= 1}
                                    >
                                      -
                                    </button>
                                    <input
                                      type="text"
                                      readOnly
                                      className="form-control text-center fw-bold bg-white"
                                      value={selections.SOFTWARE_DESKTOP?.quantity || 1}
                                    />
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary fw-bold"
                                      onClick={() => updateQty("SOFTWARE_DESKTOP", 1)}
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Software Mobile (Android / iOS) */}
                        {(androidProduct || iosProduct) && (
                          <div className="col-12 col-md-6">
                            <div
                              className={`border rounded-4 p-3 h-100 ${
                                softwareMobileEnabled ? "border-primary bg-primary bg-opacity-10" : "bg-white"
                              }`}
                            >
                              <div
                                className="d-flex justify-content-between align-items-start gap-2"
                                style={{ cursor: "pointer" }}
                                onClick={handleToggleSoftwareMobile}
                              >
                                <div className="d-flex align-items-start gap-2">
                                  <input
                                    type="checkbox"
                                    className="form-check-input mt-1"
                                    checked={softwareMobileEnabled}
                                    onChange={() => {}}
                                    style={{ width: "20px", height: "20px", cursor: "pointer" }}
                                  />
                                  <div>
                                    <h6 className="fw-bold mb-1">Software Mobile</h6>
                                    <p className="text-muted small mb-0">
                                      Choose Android and/or iOS mobile app licenses for your staff &amp; owners.
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {softwareMobileEnabled && (
                                <div className="mt-3 pt-3 border-top d-flex flex-column gap-2">
                                  {[androidProduct, iosProduct].filter(Boolean).map((mob) => {
                                    const sel = selections[mob.productCode] || { selected: false, quantity: 1 };
                                    return (
                                      <div
                                        key={mob.productCode}
                                        className={`bg-white border rounded-3 p-2 px-3 ${
                                          sel.selected ? "border-primary" : ""
                                        }`}
                                      >
                                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                          <div
                                            className="d-flex align-items-center gap-2"
                                            style={{ cursor: "pointer" }}
                                            onClick={() => toggleProduct(mob.productCode)}
                                          >
                                            <input
                                              type="checkbox"
                                              className="form-check-input"
                                              checked={!!sel.selected}
                                              onChange={() => {}}
                                              style={{ width: "18px", height: "18px", cursor: "pointer" }}
                                            />
                                            <span className="fw-bold small">
                                              {mob.platform === "ANDROID" ? "Android" : "iOS"}
                                            </span>
                                            <span className="badge bg-light text-dark border">
                                              {formatINR(mob.unitPrice)}
                                            </span>
                                          </div>

                                          {sel.selected && (
                                            <div className="input-group input-group-sm" style={{ width: "110px" }}>
                                              <button
                                                type="button"
                                                className="btn btn-outline-secondary fw-bold"
                                                onClick={() => updateQty(mob.productCode, -1)}
                                                disabled={(sel.quantity || 1) <= 1}
                                              >
                                                -
                                              </button>
                                              <input
                                                type="text"
                                                readOnly
                                                className="form-control text-center fw-bold bg-white"
                                                value={sel.quantity || 1}
                                              />
                                              <button
                                                type="button"
                                                className="btn btn-outline-secondary fw-bold"
                                                onClick={() => updateQty(mob.productCode, 1)}
                                              >
                                                +
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="d-flex justify-content-end">
                    <button
                      type="button"
                      className="btn btn-primary px-4 py-2 fw-semibold"
                      style={{ minHeight: "46px" }}
                      onClick={handleNextFromStep1}
                    >
                      Continue to Customer Details →
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: CUSTOMER DETAILS */}
        {step === 2 && (
          <div className="row justify-content-center">
            <div className="col-12 col-lg-8">
              <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div className="card-header bg-white border-bottom py-3 px-4">
                  <h5 className="fw-bold mb-0">Customer &amp; Billing Details</h5>
                  <small className="text-muted">
                    {hasHardwareSelected
                      ? "Delivery address and pincode are required for hardware shipping."
                      : "Provide your details for order confirmation and software activation."}
                  </small>
                </div>
                <div className="card-body p-3 p-md-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Full Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        name="customerName"
                        className={`form-control form-control-sm ${errors.customerName ? "is-invalid" : ""}`}
                        value={customer.customerName}
                        onChange={handleCustomerChange}
                        placeholder="Enter full name"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.customerName && <div className="invalid-feedback">{errors.customerName}</div>}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">Company / Shop Name</label>
                      <input
                        type="text"
                        name="companyName"
                        className="form-control form-control-sm"
                        value={customer.companyName}
                        onChange={handleCustomerChange}
                        placeholder="Enter company or shop name"
                        style={{ minHeight: "40px" }}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">
                        Mobile Number <span className="text-danger">*</span>
                      </label>
                      <input
                        type="tel"
                        name="mobile"
                        inputMode="numeric"
                        maxLength={10}
                        className={`form-control form-control-sm ${errors.mobile ? "is-invalid" : ""}`}
                        value={customer.mobile}
                        onChange={handleCustomerChange}
                        placeholder="10-digit mobile number"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
                    </div>

                    <div className="col-12 col-md-6">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="form-label small fw-bold mb-0">WhatsApp Number</label>
                        <label className="small text-muted d-flex align-items-center gap-1" style={{ cursor: "pointer", fontSize: "11px" }}>
                          <input
                            type="checkbox"
                            checked={sameAsMobile}
                            onChange={(e) => {
                              setSameAsMobile(e.target.checked);
                              if (e.target.checked) {
                                setCustomer((prev) => ({ ...prev, whatsapp: prev.mobile }));
                              }
                            }}
                          />
                          Same as Mobile
                        </label>
                      </div>
                      <input
                        type="tel"
                        name="whatsapp"
                        inputMode="numeric"
                        maxLength={10}
                        disabled={sameAsMobile}
                        className={`form-control form-control-sm ${errors.whatsapp ? "is-invalid" : ""}`}
                        value={customer.whatsapp}
                        onChange={handleCustomerChange}
                        placeholder="10-digit WhatsApp number"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.whatsapp && <div className="invalid-feedback">{errors.whatsapp}</div>}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">Email</label>
                      <input
                        type="email"
                        name="email"
                        className={`form-control form-control-sm ${errors.email ? "is-invalid" : ""}`}
                        value={customer.email}
                        onChange={handleCustomerChange}
                        placeholder="email@example.com"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold mb-1">GST Number (Optional)</label>
                      <input
                        type="text"
                        name="gstNumber"
                        maxLength={15}
                        className={`form-control form-control-sm ${errors.gstNumber ? "is-invalid" : ""}`}
                        value={customer.gstNumber}
                        onChange={handleCustomerChange}
                        placeholder="15-character GSTIN"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.gstNumber && <div className="invalid-feedback">{errors.gstNumber}</div>}
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold mb-1">
                        Address {hasHardwareSelected && <span className="text-danger">*</span>}
                      </label>
                      <textarea
                        name="address"
                        rows={2}
                        className={`form-control form-control-sm ${errors.address ? "is-invalid" : ""}`}
                        value={customer.address}
                        onChange={handleCustomerChange}
                        placeholder="Street address, shop no., landmark"
                      />
                      {errors.address && <div className="invalid-feedback">{errors.address}</div>}
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small fw-bold mb-1">City</label>
                      <input
                        type="text"
                        name="city"
                        className="form-control form-control-sm"
                        value={customer.city}
                        onChange={handleCustomerChange}
                        placeholder="City"
                        style={{ minHeight: "40px" }}
                      />
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small fw-bold mb-1">State</label>
                      <input
                        type="text"
                        name="state"
                        className="form-control form-control-sm"
                        value={customer.state}
                        onChange={handleCustomerChange}
                        placeholder="State"
                        style={{ minHeight: "40px" }}
                      />
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small fw-bold mb-1">
                        Pincode {hasHardwareSelected && <span className="text-danger">*</span>}
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        inputMode="numeric"
                        maxLength={6}
                        className={`form-control form-control-sm ${errors.pincode ? "is-invalid" : ""}`}
                        value={customer.pincode}
                        onChange={handleCustomerChange}
                        placeholder="6-digit pincode"
                        style={{ minHeight: "40px" }}
                      />
                      {errors.pincode && <div className="invalid-feedback">{errors.pincode}</div>}
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold mb-1">Additional Requirement</label>
                      <textarea
                        name="additionalRequirement"
                        rows={2}
                        className="form-control form-control-sm"
                        value={customer.additionalRequirement}
                        onChange={handleCustomerChange}
                        placeholder="Any special delivery instructions or setup notes..."
                      />
                    </div>
                  </div>

                  <div className="d-flex justify-content-between mt-4 flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary px-4"
                      onClick={() => setStep(1)}
                      style={{ minHeight: "44px" }}
                    >
                      ← Back to Products
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary px-4 fw-semibold"
                      onClick={handleNextToSummary}
                      disabled={quoteLoading}
                      style={{ minHeight: "44px" }}
                    >
                      {quoteLoading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Calculating...
                        </>
                      ) : (
                        "Review Order Summary →"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: ORDER SUMMARY */}
        {step === 3 && quote && (
          <div className="row justify-content-center">
            <div className="col-12 col-lg-8">
              <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div
                  className="card-header text-white py-3 px-4"
                  style={{ background: "linear-gradient(135deg, #0f172a, #1d4ed8)" }}
                >
                  <h5 className="fw-bold mb-0">ORDER SUMMARY</h5>
                  <small className="opacity-75">Prices and taxes verified from server</small>
                </div>

                <div className="card-body p-3 p-md-4">
                  {paymentFailedMsg && (
                    <div className="alert alert-danger small mb-3">
                      <strong>Payment Issue:</strong> {paymentFailedMsg}
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="table-responsive mb-3">
                    <table className="table table-sm align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Product / Service</th>
                          <th className="text-center">Qty</th>
                          <th className="text-end">Unit Price</th>
                          <th className="text-end">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(quote.items || []).map((item, idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="fw-semibold">{item.productName}</div>
                              <small className="text-muted">
                                {item.platform && item.platform !== "NONE" ? `Platform: ${item.platform} ` : ""}
                                {item.brand ? `${item.brand} ${item.model || ""}` : ""}
                                {item.configuration ? ` • ${item.configuration}` : ""}
                              </small>
                            </td>
                            <td className="text-center fw-bold">x {item.quantity}</td>
                            <td className="text-end">{formatINR(item.unitPrice)}</td>
                            <td className="text-end fw-semibold">{formatINR(item.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Price Breakdown */}
                  <div className="bg-light rounded-3 p-3 mb-4">
                    <div className="d-flex justify-content-between mb-2 small">
                      <span className="text-muted">Subtotal</span>
                      <span className="fw-semibold">{formatINR(quote.subtotal)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2 small">
                      <span className="text-muted">Discount</span>
                      <span className="text-success fw-semibold">- {formatINR(quote.discount)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2 small">
                      <span className="text-muted">Tax / GST</span>
                      <span className="fw-semibold">{formatINR(quote.tax)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2 small">
                      <span className="text-muted">Delivery / Service Charges</span>
                      <span className="fw-semibold">{formatINR(quote.deliveryCharge)}</span>
                    </div>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-between align-items-center">
                      <strong className="fs-6">TOTAL</strong>
                      <strong className="fs-4 text-primary">{formatINR(quote.totalAmount)}</strong>
                    </div>
                  </div>

                  {/* Customer Review */}
                  <div className="border rounded-3 p-3 mb-4 small">
                    <div className="fw-bold text-dark mb-1">Billing &amp; Shipping To:</div>
                    <div>
                      <strong>{customer.customerName}</strong>
                      {customer.companyName ? ` (${customer.companyName})` : ""}
                    </div>
                    <div className="text-muted">
                      Mobile: {customer.mobile} | WhatsApp: {sameAsMobile ? customer.mobile : customer.whatsapp}
                      {customer.email ? ` | ${customer.email}` : ""}
                    </div>
                    {customer.address && (
                      <div className="text-muted">
                        {customer.address}, {customer.city} {customer.state} {customer.pincode}
                      </div>
                    )}
                    {customer.gstNumber && <div className="text-muted">GSTIN: {customer.gstNumber}</div>}
                  </div>

                  <div className="d-flex justify-content-between flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary px-4"
                      disabled={submittingPayment}
                      onClick={() => {
                        setCreatedOrder(null);
                        setIdempotencyKey(generateUuid());
                        setStep(1);
                      }}
                      style={{ minHeight: "46px" }}
                    >
                      Edit Order
                    </button>
                    <button
                      type="button"
                      className="btn btn-success px-4 fw-semibold"
                      disabled={submittingPayment}
                      onClick={handleProceedToPayment}
                      style={{ minHeight: "46px", minWidth: "210px" }}
                    >
                      {submittingPayment ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Processing Payment...
                        </>
                      ) : (
                        "Proceed to Payment →"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: ORDER CONFIRMATION */}
        {step === 4 && confirmedOrder && (
          <div className="row justify-content-center">
            <div className="col-12 col-lg-8">
              <div id="bill" className="card border-0 shadow-sm rounded-4 p-4 p-md-5 text-center">
                <div
                  className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: "74px", height: "74px", background: "#dcfce7", color: "#16a34a", fontSize: "34px" }}
                >
                  ✓
                </div>
                <h3 className="fw-bold text-dark">Order Confirmed!</h3>
                <p className="text-muted">
                  Thank you, <strong>{confirmedOrder.customerName}</strong>. Your payment has been verified on our server.
                </p>

                <div className="row g-3 text-start my-3">
                  <div className="col-12 col-sm-4">
                    <div className="p-3 bg-light rounded-3">
                      <small className="text-muted d-block">Order Number</small>
                      <strong className="text-primary">{confirmedOrder.orderNumber}</strong>
                    </div>
                  </div>
                  <div className="col-12 col-sm-4">
                    <div className="p-3 bg-light rounded-3">
                      <small className="text-muted d-block">Payment ID</small>
                      <strong className="text-dark text-break">{confirmedOrder.paymentId || "-"}</strong>
                    </div>
                  </div>
                  <div className="col-12 col-sm-4">
                    <div className="p-3 bg-light rounded-3">
                      <small className="text-muted d-block">Total Paid</small>
                      <strong className="text-success">{formatINR(confirmedOrder.totalAmount)}</strong>
                    </div>
                  </div>
                </div>

                {(confirmedOrder.address || confirmedOrder.city || confirmedOrder.gstNumber || confirmedOrder.email) && (
                  <div className="text-start bg-light rounded-3 p-3 mb-3 small">
                    <div className="row g-2">
                      {(confirmedOrder.address || confirmedOrder.city) && (
                        <div className="col-12 col-md-7">
                          <span className="text-muted d-block">Billing / Delivery Address</span>
                          <span className="fw-semibold text-dark">
                            {[confirmedOrder.address, confirmedOrder.city, confirmedOrder.state, confirmedOrder.pincode]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </div>
                      )}
                      <div className="col-12 col-md-5">
                        {confirmedOrder.email && (
                          <div>
                            <span className="text-muted">Email:</span>{" "}
                            <span className="fw-semibold text-dark">{confirmedOrder.email}</span>
                          </div>
                        )}
                        {confirmedOrder.gstNumber && (
                          <div>
                            <span className="text-muted">GSTIN:</span>{" "}
                            <span className="fw-semibold text-dark">{confirmedOrder.gstNumber}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-start border rounded-3 p-3 mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong className="small">Items Ordered</strong>
                    <span className="badge bg-success">{confirmedOrder.orderStatus}</span>
                  </div>
                  {(confirmedOrder.items || []).map((item, idx) => (
                    <div key={idx} className="d-flex justify-content-between small py-1 border-top">
                      <span>
                        {item.productName}
                        {item.platform && item.platform !== "NONE" ? ` (${item.platform})` : ""} x {item.quantity}
                      </span>
                      <span className="fw-semibold">{formatINR(item.totalPrice)}</span>
                    </div>
                  ))}
                  <div className="d-flex justify-content-between small py-1 border-top mt-1 text-muted">
                    <span>Subtotal</span>
                    <span>{formatINR(confirmedOrder.subtotal)}</span>
                  </div>
                  {Number(confirmedOrder.discount || 0) > 0 && (
                    <div className="d-flex justify-content-between small py-1 text-success">
                      <span>Discount</span>
                      <span>- {formatINR(confirmedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between small py-1 text-muted">
                    <span>Tax / GST</span>
                    <span>{formatINR(confirmedOrder.tax)}</span>
                  </div>
                  {Number(confirmedOrder.deliveryCharge || 0) > 0 && (
                    <div className="d-flex justify-content-between small py-1 text-muted">
                      <span>Delivery / Service Charge</span>
                      <span>{formatINR(confirmedOrder.deliveryCharge)}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between fw-bold pt-2 mt-1 border-top">
                    <span>Total Paid</span>
                    <span className="text-success">{formatINR(confirmedOrder.totalAmount)}</span>
                  </div>
                </div>

                <div className="d-flex justify-content-center gap-2 flex-wrap d-print-none">
                  <button
                    type="button"
                    className="btn btn-outline-primary px-4"
                    onClick={() => printOrderSlip(confirmedOrder)}
                  >
                    Print Slip
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-success px-4"
                    onClick={() => downloadOrderSlipPdf(confirmedOrder)}
                  >
                    Download PDF Slip
                  </button>
                  <Link to="/" className="btn btn-primary px-4">
                    Return to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Test / Mock Razorpay Checkout Modal (only when backend razorpay.mock-mode=true) */}
      {mockCheckoutData && (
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
          <div className="bg-white rounded-4 shadow-lg p-4" style={{ maxWidth: "420px", width: "100%" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <span className="badge bg-warning text-dark mb-1">RAZORPAY TEST / MOCK GATEWAY</span>
                <h5 className="fw-bold mb-0">QunicApp Checkout</h5>
              </div>
              <strong className="text-primary fs-5">{formatINR(mockCheckoutData.payData.amount)}</strong>
            </div>
            <p className="small text-muted mb-3">
              Order: <code>{mockCheckoutData.payData.orderNumber}</code>
              <br />
              Gateway Order: <code>{mockCheckoutData.payData.razorpayOrderId}</code>
            </p>
            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-success fw-semibold"
                disabled={submittingPayment}
                onClick={() =>
                  verifyBackendPayment({
                    orderId: mockCheckoutData.orderInfo.orderId,
                    razorpayOrderId: mockCheckoutData.payData.razorpayOrderId,
                    razorpayPaymentId: "pay_mock_" + Date.now(),
                    razorpaySignature: "mock_signature",
                  })
                }
              >
                {submittingPayment ? "Verifying..." : "✓ Simulate Payment Success"}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger"
                disabled={submittingPayment}
                onClick={() =>
                  handlePaymentFailure(
                    mockCheckoutData.orderInfo.orderId,
                    mockCheckoutData.payData.razorpayOrderId,
                    "pay_fail_" + Date.now(),
                    "Customer simulated payment failure"
                  )
                }
              >
                ✕ Simulate Payment Failure
              </button>
              <button
                type="button"
                className="btn btn-light border"
                onClick={() => {
                  setMockCheckoutData(null);
                  setSubmittingPayment(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineOrderPage;
