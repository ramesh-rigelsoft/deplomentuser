import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ENDPOINT, BASE_URL } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import QunicLogo from "../components/QunicLogo";
import SeoHead from "../components/SeoHead";
import {
  SITE_META,
  STATIC_SEO_PAGES,
  getBreadcrumbSchema,
  getOrganizationSchema,
} from "../seo/seoHelpers";
import { printOrderSlip, downloadOrderSlipPdf } from "../components/orderSlipHelper";

const resolveProductImageUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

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
  const [previewGallery, setPreviewGallery] = useState(null); // { title, images, index }
  const [catalogFilter, setCatalogFilter] = useState("ALL"); // ALL, HARDWARE, SOFTWARE
  const [cardPhotoIdx, setCardPhotoIdx] = useState({});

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
  const otherSoftwareProducts = products.filter(
    (p) =>
      p.productType === "SOFTWARE" &&
      !["SOFTWARE_DESKTOP", "SOFTWARE_MOBILE_ANDROID", "SOFTWARE_MOBILE_IOS"].includes(p.productCode)
  );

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

  const renderProductShowcase = (prod, badgeText = "PRODUCT") => {
    const imgs = Array.isArray(prod?.images) ? prod.images.filter(Boolean).slice(0, 5) : [];
    const activeIdx = Math.min(cardPhotoIdx[prod.productCode] || 0, Math.max(0, imgs.length - 1));
    if (imgs.length === 0) {
      return (
        <div
          className="position-relative d-flex flex-column align-items-center justify-content-center rounded-3 mb-3"
          style={{
            height: "120px",
            background:
              prod.productType === "HARDWARE"
                ? "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)"
                : "linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)",
            border: "1px solid #e2e8f0",
          }}
        >
          <i
            className={`fa ${prod.productType === "HARDWARE" ? "fa-print" : "fa-laptop"}`}
            style={{
              fontSize: "2rem",
              color: prod.productType === "HARDWARE" ? "#2563eb" : "#0891b2",
            }}
          />
          <span
            className="badge mt-2"
            style={{
              backgroundColor: "#ffffff",
              color: "#334155",
              border: "1px solid #cbd5e1",
              fontSize: "0.68rem",
              letterSpacing: "0.4px",
            }}
          >
            {badgeText}
          </span>
        </div>
      );
    }

    return (
      <div className="mb-3" onClick={(e) => e.stopPropagation()}>
        <div
          className="position-relative rounded-3 overflow-hidden bg-light border"
          style={{ height: "170px", cursor: "pointer" }}
          onClick={() =>
            setPreviewGallery({
              title: prod.productName || "Product Photos",
              images: imgs,
              index: activeIdx,
            })
          }
          title="Click to zoom product photo"
        >
          <img
            src={resolveProductImageUrl(imgs[activeIdx])}
            alt={`${prod.productName || "Product"} photo ${activeIdx + 1}`}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <span
            style={{
              position: "absolute",
              top: "8px",
              left: "8px",
              backgroundColor: "rgba(15, 23, 42, 0.72)",
              color: "#ffffff",
              fontSize: "0.68rem",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
            }}
          >
            {badgeText}
          </span>
          <span
            style={{
              position: "absolute",
              bottom: "8px",
              right: "8px",
              backgroundColor: "rgba(15, 23, 42, 0.72)",
              color: "#ffffff",
              fontSize: "0.7rem",
              padding: "2px 8px",
              borderRadius: "999px",
            }}
          >
            <i className="fa fa-search-plus me-1" />
            {imgs.length > 1 ? `${activeIdx + 1}/${imgs.length}` : "Zoom"}
          </span>
        </div>
        {imgs.length > 1 && (
          <div className="d-flex gap-2 mt-2 flex-wrap">
            {imgs.map((imgUrl, idx) => (
              <img
                key={`${prod.productCode}-thumb-${idx}`}
                src={resolveProductImageUrl(imgUrl)}
                alt={`${prod.productName || "Product"} thumbnail ${idx + 1}`}
                onClick={() => setCardPhotoIdx((p) => ({ ...p, [prod.productCode]: idx }))}
                style={{
                  width: "42px",
                  height: "42px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  cursor: "pointer",
                  border: idx === activeIdx ? "2px solid #2563eb" : "1px solid #cbd5e1",
                  opacity: idx === activeIdx ? 1 : 0.75,
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderProductThumbnails = (prod) => {
    const imgs = Array.isArray(prod?.images) ? prod.images.filter(Boolean) : [];
    if (imgs.length === 0) return null;
    return (
      <div
        className="d-flex flex-wrap align-items-center gap-2 mt-2"
        onClick={(e) => e.stopPropagation()}
      >
        {imgs.slice(0, 5).map((imgUrl, idx) => (
          <img
            key={`${prod.productCode}-img-${idx}`}
            src={resolveProductImageUrl(imgUrl)}
            alt={`${prod.productName || "Product"} preview ${idx + 1}`}
            onClick={() =>
              setPreviewGallery({
                title: prod.productName || "Product Photos",
                images: imgs,
                index: idx,
              })
            }
            title="Click to zoom photo"
            style={{
              width: "46px",
              height: "46px",
              objectFit: "cover",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              cursor: "pointer",
              backgroundColor: "#f8fafc",
            }}
          />
        ))}
      </div>
    );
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

  const storeSeo = STATIC_SEO_PAGES["/book-order"];

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #eff6ff 0%, #f8fafc 35%, #f1f5f9 100%)", overflowX: "hidden" }}>
      <SeoHead
        title={storeSeo.title}
        description={storeSeo.description}
        canonicalPath="/book-order"
        ogImage={SITE_META.defaultOgImage}
        schemas={[
          getOrganizationSchema(),
          getBreadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Order Hardware & Software", path: "/book-order" },
          ]),
        ]}
      />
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
                Official Hardware &amp; Software Store
              </small>
            </div>
          </Link>
          <Link to="/" className="btn btn-outline-secondary btn-sm px-3 rounded-pill">
            ← Back to Home
          </Link>
        </div>
      </header>

      <div className="container py-4 px-3">
        <div className="row justify-content-center mb-3">
          <div className="col-12 col-lg-11">
            <h1 className="h4 fw-bold text-dark mb-1">
              Order Mobile Shop POS Hardware &amp; Software Licenses
            </h1>
            <p className="text-muted small mb-0">
              Select barcode printers, thermal billing printers, and QunicApp subscriptions for your store.
            </p>
          </div>
        </div>
        {/* Stepper */}
        <div className="row justify-content-center mb-4">
          <div className="col-12 col-lg-11">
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
            <div className="col-12 col-lg-11">
              <div className="d-flex gap-2 flex-wrap mb-3">
                {[
                  { id: "ALL", label: "All Products" },
                  { id: "HARDWARE", label: `Hardware (${hardwareProducts.length})` },
                  { id: "SOFTWARE", label: "Software" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCatalogFilter(tab.id)}
                    className="btn btn-sm fw-semibold rounded-pill px-3"
                    style={{
                      backgroundColor: catalogFilter === tab.id ? "#2563eb" : "#ffffff",
                      color: catalogFilter === tab.id ? "#ffffff" : "#334155",
                      border: catalogFilter === tab.id ? "1px solid #2563eb" : "1px solid #cbd5e1",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {loadingCatalog ? (
                <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                  <div className="spinner-border text-primary mx-auto" role="status" />
                  <p className="text-muted mt-3 mb-0">Loading products and pricing...</p>
                </div>
              ) : (
                <>
                  {/* HARDWARE SECTION */}
                  {(catalogFilter === "ALL" || catalogFilter === "HARDWARE") && hardwareProducts.length > 0 && (
                    <div className="mb-4">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <div>
                          <span className="badge bg-primary bg-opacity-10 text-primary mb-1">HARDWARE</span>
                          <h5 className="fw-bold mb-0">POS &amp; Printing Hardware</h5>
                        </div>
                        <small className="text-muted">Pick your Brand &amp; Model directly on any product card</small>
                      </div>
                      <div className="row g-3">
                        {hardwareProducts.map((prod) => {
                          const sel = selections[prod.productCode] || { selected: false, quantity: 1 };
                          const brands = prod.variants?.brands ? Object.keys(prod.variants.brands) : [];
                          const activeBrand = sel.brand || brands[0] || "";
                          const models = activeBrand && prod.variants?.brands ? prod.variants.brands[activeBrand] || [] : [];
                          const activeModel = sel.model || models[0] || "";
                          const discountedPrice =
                            (prod.unitPrice || 0) * (1 - ((prod.discountPercent || 0) / 100));

                          return (
                            <div key={prod.productCode} className="col-12 col-md-6">
                              <div
                                className="card h-100 rounded-4 shadow-sm"
                                style={{
                                  border: sel.selected ? "2px solid #2563eb" : "1px solid #e2e8f0",
                                  backgroundColor: sel.selected ? "#f8fbff" : "#ffffff",
                                  transition: "all 0.2s ease",
                                }}
                              >
                                <div className="card-body d-flex flex-column p-3 p-md-4">
                                  {renderProductShowcase(prod, "HARDWARE")}

                                  {/* Title & Price */}
                                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                    <div>
                                      <h5 className="fw-bold text-dark mb-1">{prod.productName}</h5>
                                      <p className="text-muted small mb-0">{prod.description}</p>
                                    </div>
                                    <div className="text-end flex-shrink-0">
                                      <div className="fw-bold text-primary" style={{ fontSize: "1.15rem" }}>
                                        {formatINR(discountedPrice)}
                                      </div>
                                      {prod.discountPercent > 0 && (
                                        <div className="small">
                                          <span className="text-muted text-decoration-line-through me-1">
                                            {formatINR(prod.unitPrice)}
                                          </span>
                                          <span className="badge bg-success bg-opacity-10 text-success">
                                            {prod.discountPercent}% OFF
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Tax / Delivery Chips */}
                                  <div className="d-flex flex-wrap gap-1 mb-3">
                                    <span className="badge bg-light text-secondary border" style={{ fontSize: "0.72rem" }}>
                                      +{prod.gstPercent ?? 18}% GST
                                    </span>
                                    <span className="badge bg-light text-secondary border" style={{ fontSize: "0.72rem" }}>
                                      {Number(prod.deliveryCharge || 0) > 0
                                        ? `Delivery ${formatINR(prod.deliveryCharge)}`
                                        : "Free Delivery"}
                                    </span>
                                  </div>

                                  {/* Always-Visible Brand & Model Selector */}
                                  {brands.length > 0 && (
                                    <div
                                      className="rounded-3 p-2 p-md-3 mb-3"
                                      style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0" }}
                                    >
                                      <div className="mb-2">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                          <span className="small fw-bold text-dark">
                                            <i className="fa fa-tag text-primary me-1" /> Brand
                                          </span>
                                          {activeBrand && (
                                            <span className="small fw-semibold text-primary">{activeBrand}</span>
                                          )}
                                        </div>
                                        <div className="d-flex flex-wrap gap-1">
                                          {brands.map((b) => {
                                            const isChosen = activeBrand === b;
                                            return (
                                              <button
                                                key={b}
                                                type="button"
                                                onClick={() => updateVariantField(prod.productCode, "brand", b, prod)}
                                                className="btn btn-sm rounded-pill fw-semibold"
                                                style={{
                                                  fontSize: "0.78rem",
                                                  padding: "0.22rem 0.72rem",
                                                  backgroundColor: isChosen ? "#2563eb" : "#ffffff",
                                                  color: isChosen ? "#ffffff" : "#334155",
                                                  border: isChosen ? "1px solid #2563eb" : "1px solid #cbd5e1",
                                                }}
                                              >
                                                {b}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>

                                      {models.length > 0 && (
                                        <div>
                                          <div className="d-flex justify-content-between align-items-center mb-1">
                                            <span className="small fw-bold text-dark">
                                              <i className="fa fa-microchip text-primary me-1" /> Model
                                            </span>
                                            {activeModel && (
                                              <span className="small fw-semibold text-primary">{activeModel}</span>
                                            )}
                                          </div>
                                          <div className="d-flex flex-wrap gap-1">
                                            {models.map((m) => {
                                              const isModelChosen = activeModel === m;
                                              return (
                                                <button
                                                  key={m}
                                                  type="button"
                                                  onClick={() => updateVariantField(prod.productCode, "model", m, prod)}
                                                  className="btn btn-sm rounded-3 fw-semibold"
                                                  style={{
                                                    fontSize: "0.76rem",
                                                    padding: "0.2rem 0.62rem",
                                                    backgroundColor: isModelChosen ? "#dbeafe" : "#ffffff",
                                                    color: isModelChosen ? "#1d4ed8" : "#475569",
                                                    border: isModelChosen ? "1px solid #3b82f6" : "1px solid #cbd5e1",
                                                  }}
                                                >
                                                  {m}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Selected Controls (Config + Qty) */}
                                  {sel.selected && (
                                    <div className="row g-2 mb-3">
                                      <div className="col-12 col-sm-7">
                                        <label className="form-label small fw-bold mb-1">
                                          Configuration Note (Optional)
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
                                  )}

                                  {/* Add / Remove Action Footer */}
                                  <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                                    <div className="small text-muted">
                                      {activeBrand ? (
                                        <span>
                                          Variant: <strong className="text-dark">{activeBrand}{activeModel ? ` • ${activeModel}` : ""}</strong>
                                        </span>
                                      ) : (
                                        <span>Ready to order</span>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => toggleProduct(prod.productCode)}
                                      className={`btn btn-sm fw-bold rounded-pill px-3 ${
                                        sel.selected ? "btn-success" : "btn-outline-primary"
                                      }`}
                                    >
                                      {sel.selected ? (
                                        <>
                                          <i className="fa fa-check me-1" /> Selected
                                        </>
                                      ) : (
                                        <>
                                          <i className="fa fa-plus me-1" /> Add to Order
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SOFTWARE SECTION */}
                  {(catalogFilter === "ALL" || catalogFilter === "SOFTWARE") && (
                    <div className="mb-4">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <div>
                          <span className="badge bg-info bg-opacity-10 text-info mb-1">SOFTWARE</span>
                          <h5 className="fw-bold mb-0">QunicApp Software Licenses</h5>
                        </div>
                        <small className="text-muted">Instant activation • Zero delivery charges</small>
                      </div>
                      <div className="row g-3">
                        {/* Software Desktop */}
                        {desktopProduct && (
                          <div className="col-12 col-md-6">
                            <div
                              className="card h-100 rounded-4 shadow-sm"
                              style={{
                                border: selections.SOFTWARE_DESKTOP?.selected ? "2px solid #2563eb" : "1px solid #e2e8f0",
                                backgroundColor: selections.SOFTWARE_DESKTOP?.selected ? "#f8fbff" : "#ffffff",
                              }}
                            >
                              <div className="card-body d-flex flex-column p-3 p-md-4">
                                {renderProductShowcase(desktopProduct, "DESKTOP SOFTWARE")}
                                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                  <div>
                                    <h5 className="fw-bold mb-1">Software Desktop</h5>
                                    <p className="text-muted small mb-0">{desktopProduct.description}</p>
                                  </div>
                                  <div className="text-end flex-shrink-0">
                                    <div className="fw-bold text-primary" style={{ fontSize: "1.1rem" }}>
                                      {formatINR(desktopProduct.unitPrice)}
                                    </div>
                                    {desktopProduct.discountPercent > 0 && (
                                      <small className="badge bg-success bg-opacity-10 text-success">
                                        {desktopProduct.discountPercent}% OFF
                                      </small>
                                    )}
                                  </div>
                                </div>

                                {selections.SOFTWARE_DESKTOP?.selected && (
                                  <div className="mt-2 mb-3 rounded-3 p-2 bg-light border d-flex justify-content-between align-items-center">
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

                                <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                                  <span className="badge bg-light text-secondary border">Windows 10/11</span>
                                  <button
                                    type="button"
                                    onClick={() => toggleProduct("SOFTWARE_DESKTOP")}
                                    className={`btn btn-sm fw-bold rounded-pill px-3 ${
                                      selections.SOFTWARE_DESKTOP?.selected ? "btn-success" : "btn-outline-primary"
                                    }`}
                                  >
                                    {selections.SOFTWARE_DESKTOP?.selected ? "✓ Selected" : "+ Add License"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Software Mobile (Android / iOS) */}
                        {(androidProduct || iosProduct) && (
                          <div className="col-12 col-md-6">
                            <div
                              className="card h-100 rounded-4 shadow-sm"
                              style={{
                                border: softwareMobileEnabled ? "2px solid #2563eb" : "1px solid #e2e8f0",
                                backgroundColor: softwareMobileEnabled ? "#f8fbff" : "#ffffff",
                              }}
                            >
                              <div className="card-body d-flex flex-column p-3 p-md-4">
                                <div
                                  className="position-relative d-flex flex-column align-items-center justify-content-center rounded-3 mb-3"
                                  style={{
                                    height: "120px",
                                    background: "linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)",
                                    border: "1px solid #e2e8f0",
                                  }}
                                >
                                  <i className="fa fa-mobile" style={{ fontSize: "2.4rem", color: "#0891b2" }} />
                                  <span
                                    className="badge mt-2"
                                    style={{
                                      backgroundColor: "#ffffff",
                                      color: "#334155",
                                      border: "1px solid #cbd5e1",
                                      fontSize: "0.68rem",
                                    }}
                                  >
                                    ANDROID &amp; IOS MOBILE APPS
                                  </span>
                                </div>

                                <div className="mb-2">
                                  <h5 className="fw-bold mb-1">Software Mobile</h5>
                                  <p className="text-muted small mb-0">
                                    Choose Android and/or iOS mobile app licenses for your staff &amp; owners.
                                  </p>
                                </div>

                                {softwareMobileEnabled && (
                                  <div className="mb-3 d-flex flex-column gap-2">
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
                                          {renderProductThumbnails(mob)}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                                  <span className="badge bg-light text-secondary border">Android / iOS</span>
                                  <button
                                    type="button"
                                    onClick={handleToggleSoftwareMobile}
                                    className={`btn btn-sm fw-bold rounded-pill px-3 ${
                                      softwareMobileEnabled ? "btn-success" : "btn-outline-primary"
                                    }`}
                                  >
                                    {softwareMobileEnabled ? "✓ Configured" : "+ Choose Platform"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {otherSoftwareProducts.map((swProd) => {
                          const sel = selections[swProd.productCode] || { selected: false, quantity: 1 };
                          return (
                            <div key={swProd.productCode} className="col-12 col-md-6">
                              <div
                                className="card h-100 rounded-4 shadow-sm"
                                style={{
                                  border: sel.selected ? "2px solid #2563eb" : "1px solid #e2e8f0",
                                  backgroundColor: sel.selected ? "#f8fbff" : "#ffffff",
                                }}
                              >
                                <div className="card-body d-flex flex-column p-3 p-md-4">
                                  {renderProductShowcase(
                                    swProd,
                                    swProd.platform && swProd.platform !== "NONE"
                                      ? `${swProd.platform} SOFTWARE`
                                      : "SOFTWARE"
                                  )}
                                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                    <div>
                                      <h5 className="fw-bold mb-1">
                                        {swProd.productName}
                                        {swProd.platform && swProd.platform !== "NONE" ? ` (${swProd.platform})` : ""}
                                      </h5>
                                      <p className="text-muted small mb-0">{swProd.description}</p>
                                    </div>
                                    <div className="text-end flex-shrink-0">
                                      <div className="fw-bold text-primary" style={{ fontSize: "1.1rem" }}>
                                        {formatINR(swProd.unitPrice)}
                                      </div>
                                      {swProd.discountPercent > 0 && (
                                        <small className="badge bg-success bg-opacity-10 text-success">
                                          {swProd.discountPercent}% OFF
                                        </small>
                                      )}
                                    </div>
                                  </div>

                                  {sel.selected && (
                                    <div className="mt-2 mb-3 rounded-3 p-2 bg-light border d-flex justify-content-between align-items-center">
                                      <span className="small fw-bold">Quantity (Licenses)</span>
                                      <div className="input-group input-group-sm" style={{ width: "120px" }}>
                                        <button
                                          type="button"
                                          className="btn btn-outline-secondary fw-bold"
                                          onClick={() => updateQty(swProd.productCode, -1)}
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
                                          onClick={() => updateQty(swProd.productCode, 1)}
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                                    <span className="badge bg-light text-secondary border">
                                      {swProd.platform && swProd.platform !== "NONE" ? swProd.platform : "Digital License"}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => toggleProduct(swProd.productCode)}
                                      className={`btn btn-sm fw-bold rounded-pill px-3 ${
                                        sel.selected ? "btn-success" : "btn-outline-primary"
                                      }`}
                                    >
                                      {sel.selected ? "✓ Selected" : "+ Add License"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Selected Items Bottom Action Bar */}
                  <div className="card border-0 shadow rounded-4 p-3 p-md-4 bg-white">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                      <div>
                        <div className="small fw-bold text-uppercase text-muted">
                          Selected Items ({getSelectedItemsPayload().length})
                        </div>
                        {getSelectedItemsPayload().length === 0 ? (
                          <div className="text-muted small">
                            Select at least one hardware product or software license to continue.
                          </div>
                        ) : (
                          <div className="d-flex flex-wrap gap-1 mt-1">
                            {products
                              .filter((p) => selections[p.productCode]?.selected)
                              .map((p) => {
                                const s = selections[p.productCode];
                                const variantLabel =
                                  p.productType === "HARDWARE" && (s.brand || s.model)
                                    ? ` (${[s.brand, s.model].filter(Boolean).join(" • ")})`
                                    : "";
                                return (
                                  <span
                                    key={`bar-${p.productCode}`}
                                    className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25"
                                    style={{ fontSize: "0.78rem" }}
                                  >
                                    {p.productName}
                                    {variantLabel} × {s.quantity || 1}
                                  </span>
                                );
                              })}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary px-4 py-2 fw-bold rounded-pill shadow-sm"
                        style={{ minHeight: "46px" }}
                        onClick={handleNextFromStep1}
                      >
                        Continue to Customer Details →
                      </button>
                    </div>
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

      {/* Product Photo Gallery Lightbox */}
      {previewGallery && Array.isArray(previewGallery.images) && previewGallery.images.length > 0 && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1080,
            backgroundColor: "rgba(15, 23, 42, 0.82)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => setPreviewGallery(null)}
        >
          <div
            className="bg-white rounded-4 p-3 shadow-lg"
            style={{ maxWidth: "620px", width: "100%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold mb-0">
                {previewGallery.title} ({previewGallery.index + 1} / {previewGallery.images.length})
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => setPreviewGallery(null)}
              >
                &times;
              </button>
            </div>
            <div
              className="text-center bg-light rounded-3 p-2 mb-2"
              style={{ maxHeight: "60vh", overflow: "hidden" }}
            >
              <img
                src={resolveProductImageUrl(previewGallery.images[previewGallery.index])}
                alt={`${previewGallery.title} ${previewGallery.index + 1}`}
                style={{ maxWidth: "100%", maxHeight: "56vh", objectFit: "contain", borderRadius: "8px" }}
              />
            </div>
            {previewGallery.images.length > 1 && (
              <div className="d-flex justify-content-center gap-2 flex-wrap">
                {previewGallery.images.map((imgUrl, idx) => (
                  <img
                    key={`gallery-thumb-${idx}`}
                    src={resolveProductImageUrl(imgUrl)}
                    alt={`Thumb ${idx + 1}`}
                    onClick={() => setPreviewGallery((g) => ({ ...g, index: idx }))}
                    style={{
                      width: "56px",
                      height: "56px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      cursor: "pointer",
                      border: idx === previewGallery.index ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineOrderPage;
