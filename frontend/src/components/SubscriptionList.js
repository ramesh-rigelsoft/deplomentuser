import React, { useEffect, useState } from "react";
import axios from "axios";
import API from "../redux/API";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import Cookies from "js-cookie";
import { useDispatch } from "react-redux";
import Header from "./Header";
import { useTranslation } from "../i18n";
import {
  printPaymentSlip,
  computeSlipTaxBreakup,
  DEFAULT_COMPANY_GSTIN,
  DEFAULT_SERVICE_SAC,
  DEFAULT_GST_PERCENT,
  DEFAULT_SUPPLIER,
} from "../utils/printPaymentSlip";

/* =========================================================
   STYLES (scoped under .sp-root, no global side effects)
   ========================================================= */
const SP_CSS = `
.sp-root {
  --sp-ink: #12263a;
  --sp-ink-2: #4a5b6d;
  --sp-ink-3: #7b8a9a;
  --sp-line: #dce3ea;
  --sp-line-2: #eaeff4;
  --sp-surface: #ffffff;
  --sp-bg: #f4f6f9;
  --sp-brand: #1f4e79;
  --sp-brand-dark: #173c5e;
  --sp-brand-soft: #e8f0f8;
  --sp-ok: #0f766e;
  --sp-ok-soft: #e3f4f1;
  --sp-warn: #b45309;
  --sp-warn-soft: #fdf1dc;
  --sp-bad: #b42318;
  --sp-bad-soft: #fdecea;
  --sp-info: #1d4ed8;
  --sp-info-soft: #e8eefc;
  color: var(--sp-ink);
  font-feature-settings: "tnum" 1, "lnum" 1;
  padding-bottom: 48px;
}
.sp-root * { box-sizing: border-box; }

/* ---------- panels ---------- */
.sp-panel {
  background: var(--sp-surface);
  border: 1px solid var(--sp-line);
  border-radius: 10px;
  margin-bottom: 20px;
  overflow: hidden;
}
.sp-panel__head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap;
  padding: 16px 20px;
  border-bottom: 1px solid var(--sp-line-2);
}
.sp-panel__title { margin: 0; font-size: 1.05rem; font-weight: 650; color: var(--sp-ink); }
.sp-panel__sub { margin: 2px 0 0; font-size: 0.82rem; color: var(--sp-ink-3); }
.sp-panel__body { padding: 20px; }

/* ---------- buttons ---------- */
.sp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 8px 16px; border-radius: 7px; border: 1px solid transparent;
  font-size: 0.86rem; font-weight: 600; line-height: 1.2; cursor: pointer;
  transition: background-color .15s, border-color .15s, color .15s;
  white-space: nowrap;
}
.sp-btn:focus-visible { outline: 3px solid rgba(31,78,121,.35); outline-offset: 2px; }
.sp-btn:disabled { cursor: not-allowed; opacity: .6; }
.sp-btn--primary { background: var(--sp-brand); color: #fff; }
.sp-btn--primary:hover:not(:disabled) { background: var(--sp-brand-dark); }
.sp-btn--success { background: var(--sp-ok); color: #fff; }
.sp-btn--success:hover:not(:disabled) { background: #0b5f59; }
.sp-btn--warn { background: var(--sp-warn); color: #fff; }
.sp-btn--warn:hover:not(:disabled) { background: #92400e; }
.sp-btn--ghost { background: #fff; color: var(--sp-ink); border-color: var(--sp-line); }
.sp-btn--ghost:hover:not(:disabled) { background: var(--sp-bg); }
.sp-btn--muted { background: var(--sp-bg); color: var(--sp-ink-3); border-color: var(--sp-line); }
.sp-btn--block { width: 100%; padding: 11px 16px; font-size: 0.95rem; }
.sp-btn--sm { padding: 5px 11px; font-size: 0.8rem; }

/* ---------- chips ---------- */
.sp-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 3px 10px; border-radius: 999px;
  font-size: 0.76rem; font-weight: 600; white-space: nowrap;
}
.sp-chip::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.sp-chip--ok { background: var(--sp-ok-soft); color: var(--sp-ok); }
.sp-chip--warn { background: var(--sp-warn-soft); color: var(--sp-warn); }
.sp-chip--bad { background: var(--sp-bad-soft); color: var(--sp-bad); }
.sp-chip--info { background: var(--sp-info-soft); color: var(--sp-info); }
.sp-chip--plain { background: var(--sp-bg); color: var(--sp-ink-2); }
.sp-chip--plain::before { display: none; }

/* ---------- current plan (validity meter) ---------- */
.sp-current { display: grid; grid-template-columns: 1.1fr 1.4fr; gap: 0; }
.sp-current__id { padding: 22px 24px; border-right: 1px solid var(--sp-line-2); }
.sp-current__name { margin: 8px 0 4px; font-size: 1.35rem; font-weight: 700; letter-spacing: -0.01em; }
.sp-current__meta { margin: 0; font-size: 0.85rem; color: var(--sp-ink-2); }
.sp-current__meter { padding: 22px 24px; display: flex; flex-direction: column; justify-content: center; gap: 12px; }
.sp-meter__top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 12px; }
.sp-meter__days { font-size: 2rem; font-weight: 700; line-height: 1; letter-spacing: -0.02em; }
.sp-meter__days small { font-size: 0.85rem; font-weight: 500; color: var(--sp-ink-2); margin-left: 6px; letter-spacing: 0; }
.sp-meter__track { height: 10px; border-radius: 999px; background: var(--sp-line-2); overflow: hidden; }
.sp-meter__fill { height: 100%; border-radius: 999px; background: var(--sp-ok); transition: width .6s ease; }
.sp-meter__fill--warn { background: var(--sp-warn); }
.sp-meter__fill--bad { background: var(--sp-bad); }
.sp-meter__dates { display: flex; flex-wrap: wrap; justify-content: space-between; font-size: 0.78rem; color: var(--sp-ink-3); gap: 12px; }
.sp-notice {
  display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap;
  padding: 14px 20px; border-top: 1px solid var(--sp-line-2); font-size: 0.85rem;
}
.sp-notice--ok { background: var(--sp-ok-soft); color: #0b4f4a; }
.sp-notice--bad { background: var(--sp-bad-soft); color: #7a1a12; border: 1px solid #f4c7c2; border-radius: 10px; margin-bottom: 20px; }
.sp-notice strong { font-weight: 650; }

/* ---------- plan cards ---------- */
.sp-plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 16px; padding: 20px; }
.sp-plan {
  display: flex; flex-direction: column;
  border: 1px solid var(--sp-line); border-radius: 10px; padding: 20px; background: #fff;
}
.sp-plan--current { border-color: var(--sp-brand); box-shadow: 0 0 0 1px var(--sp-brand); }
.sp-plan__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.sp-plan__name { margin: 0; font-size: 1.05rem; font-weight: 650; }
.sp-plan__code { margin: 2px 0 0; font-size: 0.78rem; color: var(--sp-ink-3); }
.sp-plan__price { margin: 18px 0 2px; font-size: 2rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
.sp-plan__price small { font-size: 0.85rem; font-weight: 500; color: var(--sp-ink-2); letter-spacing: 0; }
.sp-plan__gst { margin: 0; font-size: 0.82rem; color: var(--sp-ink-2); }
.sp-plan__facts { list-style: none; margin: 18px 0; padding: 14px 0 0; border-top: 1px solid var(--sp-line-2); display: grid; gap: 9px; flex: 1; }
.sp-plan__facts li { display: flex; justify-content: space-between; gap: 12px; font-size: 0.86rem; }
.sp-plan__facts span:first-child { color: var(--sp-ink-2); }
.sp-plan__facts span:last-child { font-weight: 600; text-align: right; }

/* ---------- tables ---------- */
.sp-table-wrap { overflow-x: auto; }
.sp-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.sp-table th {
  text-align: left; padding: 11px 16px; font-size: 0.78rem; font-weight: 600;
  color: var(--sp-ink-2); background: var(--sp-bg); border-bottom: 1px solid var(--sp-line); white-space: nowrap;
}
.sp-table td { padding: 13px 16px; border-bottom: 1px solid var(--sp-line-2); vertical-align: middle; }
.sp-table tr:last-child td { border-bottom: 0; }
.sp-table__strong { font-weight: 650; }
.sp-table__sub { display: block; font-size: 0.76rem; color: var(--sp-ink-3); margin-top: 2px; }
.sp-table__coupon { display: block; font-size: 0.76rem; color: var(--sp-ok); font-weight: 600; margin-top: 2px; }
.sp-empty { padding: 36px 20px; text-align: center; color: var(--sp-ink-3); font-size: 0.9rem; }

/* ---------- checkout ---------- */
.sp-checkout { display: grid; grid-template-columns: 1.5fr 1fr; }
.sp-checkout__main { padding: 22px 24px; border-right: 1px solid var(--sp-line-2); display: grid; gap: 22px; align-content: start; }
.sp-checkout__side { padding: 22px 24px; background: var(--sp-bg); display: flex; flex-direction: column; gap: 14px; }
.sp-field label, .sp-label { display: block; margin-bottom: 6px; font-size: 0.84rem; font-weight: 600; color: var(--sp-ink); }
.sp-input, .sp-select {
  width: 100%; padding: 9px 12px; border-radius: 7px; border: 1px solid var(--sp-line);
  background: #fff; color: var(--sp-ink); font-size: 0.9rem;
}
.sp-input:focus, .sp-select:focus { outline: 3px solid rgba(31,78,121,.25); border-color: var(--sp-brand); }
.sp-input:disabled { background: var(--sp-bg); color: var(--sp-ink-2); }
.sp-input--code { text-transform: uppercase; letter-spacing: .04em; }
.sp-inline { display: flex; flex-wrap: wrap; gap: 8px; }
.sp-hint { margin: 6px 0 0; font-size: 0.8rem; }
.sp-hint--bad { color: var(--sp-bad); }
.sp-hint--ok { color: var(--sp-ok); font-weight: 600; }
.sp-coupons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.sp-coupon {
  display: inline-flex; align-items: center; gap: 8px; padding: 7px 12px; border-radius: 8px;
  border: 1px dashed var(--sp-brand); background: var(--sp-brand-soft); color: var(--sp-brand-dark);
  font-size: 0.8rem; cursor: pointer;
}
.sp-coupon:hover:not(:disabled) { background: #d8e6f4; }
.sp-coupon:disabled { cursor: default; opacity: .75; }
.sp-coupon--applied { border-style: solid; border-color: var(--sp-ok); background: var(--sp-ok-soft); color: var(--sp-ok); }
.sp-coupon:focus-visible { outline: 3px solid rgba(31,78,121,.35); outline-offset: 2px; }
.sp-summary { display: grid; gap: 10px; }
.sp-summary__row { display: flex; justify-content: space-between; gap: 12px; font-size: 0.88rem; color: var(--sp-ink-2); }
.sp-summary__row strong { color: var(--sp-ink); font-weight: 600; }
.sp-summary__row--discount strong { color: var(--sp-ok); }
.sp-summary__total {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
  padding-top: 14px; margin-top: 4px; border-top: 1px solid var(--sp-line);
}
.sp-summary__total span { font-size: 0.9rem; font-weight: 600; }
.sp-summary__total strong { font-size: 1.7rem; font-weight: 700; letter-spacing: -0.02em; }
.sp-fineprint { margin: 0; font-size: 0.78rem; color: var(--sp-ink-3); line-height: 1.5; }

/* ---------- detail ---------- */
.sp-detail { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: 20px 24px; padding: 20px; }
.sp-detail dt { font-size: 0.78rem; color: var(--sp-ink-3); font-weight: 500; margin-bottom: 3px; }
.sp-detail dd { margin: 0; font-size: 0.92rem; font-weight: 600; word-break: break-word; }
.sp-detail__wide { grid-column: 1 / -1; }
.sp-detail__perm { font-weight: 400 !important; background: var(--sp-bg); border-radius: 8px; padding: 10px 12px; white-space: pre-wrap; font-size: 0.85rem !important; }

/* ---------- receipt slip modal ---------- */
.sp-modal-backdrop {
  position: fixed; inset: 0; z-index: 1060;
  background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(2px);
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.sp-modal {
  width: 100%; max-width: 620px; max-height: 92vh; overflow-y: auto;
  background: #ffffff; border: 1px solid var(--sp-line); border-radius: 12px;
  box-shadow: 0 24px 48px rgba(15, 23, 42, 0.25);
}
.sp-modal__head {
  background: #0f172a; color: #ffffff; padding: 18px 22px;
  display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;
}
.sp-modal__gstin {
  display: inline-block; margin-top: 6px; padding: 3px 9px; border-radius: 6px;
  background: rgba(16, 185, 129, 0.18); border: 1px solid rgba(52, 211, 153, 0.45);
  color: #a7f3d0; font-family: monospace; font-size: 0.78rem; font-weight: 700;
}
.sp-modal__body { padding: 20px 22px; display: grid; gap: 16px; }
.sp-modal__foot {
  padding: 14px 22px; border-top: 1px solid var(--sp-line-2); background: var(--sp-bg);
  display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;
}

/* ---------- responsive ---------- */
@media (max-width: 860px) {
  .sp-current, .sp-checkout { grid-template-columns: 1fr; }
  .sp-current__id, .sp-checkout__main { border-right: 0; border-bottom: 1px solid var(--sp-line-2); }
}
@media (max-width: 575.98px) {
  .sp-panel__head, .sp-panel__body, .sp-plans, .sp-detail,
  .sp-current__id, .sp-current__meter, .sp-checkout__main, .sp-checkout__side { padding: 14px; }
  .sp-plan { padding: 15px; }
  .sp-plan__price, .sp-meter__days { font-size: 1.55rem; }
  .sp-inline { flex-direction: column; }
  .sp-inline .sp-btn { width: 100%; }
  .sp-modal__head, .sp-modal__body, .sp-modal__foot { padding: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .sp-meter__fill, .sp-btn { transition: none; }
}
`;

const money = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const SubscriptionPlanList = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const ownerId = parseInt(Cookies.get("secretCode"));

  const [plans, setPlans] = useState([]);
  const [branches, setBranches] = useState([]);

  // My subscribed plans
  const [mySubscriptions, setMySubscriptions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [branchLoading, setBranchLoading] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] =
    useState(false);

  // Selected subscription
  const [selectedPlan, setSelectedPlan] = useState(null);

  // Selected subscribed plan for View
  const [viewSubscription, setViewSubscription] =
    useState(null);

  // Subscription form
  const [subscriptionCode, setSubscriptionCode] =
    useState("");

  const [branchCode, setBranchCode] = useState("");
  const [isQueueSelected, setIsQueueSelected] = useState(false);
  const [subscriptionFilter, setSubscriptionFilter] = useState("ALL");
  const [showOnlyActivePlans, setShowOnlyActivePlans] = useState(true);

  // Discount Coupon states
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  // Custom Service Offers states
  const [customOffers, setCustomOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [offerBranchCode, setOfferBranchCode] = useState("");
  const [payingOffer, setPayingOffer] = useState(false);

  // Company Billing Info (Supplier + Owner details) & Printable Tax Invoice state
  const [companyBilling, setCompanyBilling] = useState({
    ...DEFAULT_SUPPLIER,
    customer: null,
  });
  const [receiptSlip, setReceiptSlip] = useState(null);

  useEffect(() => {
    const token = Cookies.get("token");
    const url = ownerId ? `${ENDPOINT.COMPANY_BILLING_INFO}?ownerId=${ownerId}` : ENDPOINT.COMPANY_BILLING_INFO;
    axios
      .get(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      .then((res) => {
        const info = res?.data?.data;
        if (info) {
          setCompanyBilling({
            legalName: info.legalName || info.companyName || DEFAULT_SUPPLIER.legalName,
            brandLine: info.brandLine || DEFAULT_SUPPLIER.brandLine,
            gstin: info.gstin || DEFAULT_COMPANY_GSTIN,
            address: info.address || DEFAULT_SUPPLIER.address,
            state: info.state || DEFAULT_SUPPLIER.state,
            stateCode: info.stateCode || DEFAULT_SUPPLIER.stateCode,
            email: info.email || DEFAULT_SUPPLIER.email,
            phone: info.phone || DEFAULT_SUPPLIER.phone,
            customer: info.customer || null,
          });
        }
      })
      .catch(() => {});
  }, [ownerId]);

  const getOwnerDisplayInfo = () => {
    const rawName = companyBilling.customer?.name || Cookies.get("name") || Cookies.get("userName") || "Business Owner";
    const rawEmail = companyBilling.customer?.email || Cookies.get("username") || Cookies.get("userEmail") || "";
    const rawMobile = companyBilling.customer?.mobile || Cookies.get("userMobile") || "";
    const cleanEmail = String(rawEmail).split("|")[0].trim();
    const cleanMobile = String(rawMobile).split("|")[0].trim();
    return { ownerName: rawName, ownerEmail: cleanEmail, ownerMobile: cleanMobile };
  };

  const getBranchByCode = (code) => {
    if (!code) return null;
    return (
      branches.find(
        (b) => String(b.branchCode || "").trim().toUpperCase() === String(code).trim().toUpperCase()
      ) || null
    );
  };

  const getBranchName = (code) => {
    return getBranchByCode(code)?.branchName || "";
  };

  const buildSubscriptionSlip = (sub, extra = {}) => {
    const { ownerName, ownerEmail, ownerMobile } = getOwnerDisplayInfo();
    const bCode = sub?.branchCode || extra.branchCode || "";
    const br = getBranchByCode(bCode) || branches[0] || null;
    const displayBranchCode = bCode || br?.branchCode || "-";
    const months = sub?.subscriptionDuration || sub?.month || extra.month || 1;
    const startDt = sub?.subscriptionStartAt || extra.startDate || new Date().toISOString();
    const expDt = getSubscriptionExpiryDate({ ...sub, subscriptionStartAt: startDt, month: months }) || extra.expiryDate;
    const invDate = sub?.invoiceDate || extra.invoiceDate || startDt;
    const invNo = sub?.invoiceNumber || extra.invoiceNumber || "";
    return {
      supplier: {
        legalName: companyBilling.legalName || DEFAULT_SUPPLIER.legalName,
        brandLine: companyBilling.brandLine || DEFAULT_SUPPLIER.brandLine,
        gstin: companyBilling.gstin || DEFAULT_COMPANY_GSTIN,
        address: companyBilling.address || DEFAULT_SUPPLIER.address,
        state: companyBilling.state || DEFAULT_SUPPLIER.state,
        stateCode: companyBilling.stateCode || DEFAULT_SUPPLIER.stateCode,
        email: companyBilling.email || DEFAULT_SUPPLIER.email,
        phone: companyBilling.phone || DEFAULT_SUPPLIER.phone,
      },
      companyName: companyBilling.legalName || DEFAULT_SUPPLIER.legalName,
      companyGstin: companyBilling.gstin || DEFAULT_COMPANY_GSTIN,
      companyEmail: companyBilling.email || DEFAULT_SUPPLIER.email,
      type: "Subscription Plan",
      status: sub?.isQueued || extra.isQueued ? "PAID (QUEUED)" : "PAID",
      invoiceNumber: invNo,
      invoiceDate: invDate,
      receiptNo: invNo || extra.razorpayPaymentId || sub?.razorpayPaymentId || (sub?.id ? `SUB-${sub.id}` : ""),
      paymentId: extra.razorpayPaymentId || sub?.razorpayPaymentId || (Number(sub?.totalAmount || 0) <= 0 ? "COUPON-FREE" : "-"),
      orderId: extra.razorpayOrderId || sub?.razorpayOrderId || sub?.subscriptionCode || "-",
      paidAt: invDate,
      ownerName,
      ownerEmail,
      ownerMobile,
      branchCode: displayBranchCode,
      branchName: br?.branchName || "",
      customer: {
        name: ownerName,
        branchName: br?.branchName || "",
        email: ownerEmail,
        mobile: ownerMobile,
        address: br?.address || "",
        city: br?.city || "",
        state: br?.state || "",
        pincode: br?.pincode || "",
        gstin: br?.gstNumber || "",
      },
      title: sub?.subscriptionName || extra.subscriptionName || "Subscription Plan",
      code: sub?.subscriptionCode || extra.subscriptionCode || "-",
      hsnSac: DEFAULT_SERVICE_SAC,
      durationText: `${months} ${Number(months) === 1 ? "month" : "months"}`,
      month: months,
      amountPerMonth: sub?.amountPerMonth ?? extra.amountPerMonth ?? 0,
      validityText: expDt ? `${formatDay(startDt)} to ${formatDay(expDt)}` : "",
      gstPercent: DEFAULT_GST_PERCENT,
      gstAmount: sub?.gst ?? extra.gst ?? 0,
      originalAmount: sub?.originalAmount ?? extra.originalAmount ?? sub?.totalAmount ?? 0,
      couponCode: sub?.couponCode || extra.couponCode || "",
      discountAmount: sub?.discountAmount ?? extra.discountAmount ?? 0,
      amountPaid: sub?.totalAmount ?? extra.amountPaid ?? 0,
    };
  };

  const buildCustomOfferSlip = (offer, extra = {}) => {
    const { ownerName, ownerEmail, ownerMobile } = getOwnerDisplayInfo();
    const bCode = offer?.branchCode || extra.branchCode || offer?.assignedBranchCode || "-";
    const br = getBranchByCode(bCode);
    const invDate = offer?.invoiceDate || extra.invoiceDate || offer?.paidAt || new Date().toISOString();
    const invNo = offer?.invoiceNumber || extra.invoiceNumber || "";
    return {
      supplier: {
        legalName: companyBilling.legalName || DEFAULT_SUPPLIER.legalName,
        brandLine: companyBilling.brandLine || DEFAULT_SUPPLIER.brandLine,
        gstin: companyBilling.gstin || DEFAULT_COMPANY_GSTIN,
        address: companyBilling.address || DEFAULT_SUPPLIER.address,
        state: companyBilling.state || DEFAULT_SUPPLIER.state,
        stateCode: companyBilling.stateCode || DEFAULT_SUPPLIER.stateCode,
        email: companyBilling.email || DEFAULT_SUPPLIER.email,
        phone: companyBilling.phone || DEFAULT_SUPPLIER.phone,
      },
      companyName: companyBilling.legalName || DEFAULT_SUPPLIER.legalName,
      companyGstin: companyBilling.gstin || DEFAULT_COMPANY_GSTIN,
      companyEmail: companyBilling.email || DEFAULT_SUPPLIER.email,
      type: "Custom Service Offer",
      status: "PAID",
      invoiceNumber: invNo,
      invoiceDate: invDate,
      receiptNo: invNo || offer?.razorpayPaymentId || extra.razorpayPaymentId || offer?.offerCode || "",
      paymentId: offer?.razorpayPaymentId || extra.razorpayPaymentId || "-",
      orderId: offer?.razorpayOrderId || extra.razorpayOrderId || offer?.offerCode || "-",
      paidAt: invDate,
      ownerName,
      ownerEmail,
      ownerMobile,
      branchCode: displayBranchCode,
      branchName: br?.branchName || "",
      customer: {
        name: ownerName,
        branchName: br?.branchName || "",
        email: ownerEmail,
        mobile: ownerMobile,
        address: br?.address || "",
        city: br?.city || "",
        state: br?.state || "",
        pincode: br?.pincode || "",
        gstin: br?.gstNumber || "",
      },
      title: offer?.serviceName || extra.serviceName || "Custom Service Offer",
      description: offer?.description || extra.description || "",
      code: offer?.offerCode || extra.offerCode || "-",
      durationText: "One-time service",
      hsnSac: DEFAULT_SERVICE_SAC,
      gstPercent: DEFAULT_GST_PERCENT,
      amountPaid: offer?.amount ?? extra.amount ?? 0,
    };
  };

  const openAndPrintSlip = (slip, autoPrint = true) => {
    setReceiptSlip(slip);
    if (autoPrint) {
      setTimeout(() => {
        printPaymentSlip(slip);
      }, 120);
    }
  };

  // Date and Remaining Days helpers
  const getSubscriptionExpiryDate = (sub) => {
    if (!sub) return null;
    if (sub.subscriptionEndAt) {
      return new Date(sub.subscriptionEndAt);
    }
    if (sub.subscriptionStartAt) {
      const d = new Date(sub.subscriptionStartAt);
      const months = sub.subscriptionDuration || sub.month || 1;
      d.setMonth(d.getMonth() + months);
      return d;
    }
    return null;
  };

  const getDaysLeft = (sub) => {
    const expiry = getSubscriptionExpiryDate(sub);
    if (!expiry || isNaN(expiry.getTime())) return null;
    const now = new Date();
    const diffMs = expiry.getTime() - now.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const isSubscriptionExpired = (sub) => {
    if (!sub) return true;
    if (sub.isQueued || sub.queueStatus === "QUEUED") return false;
    const days = getDaysLeft(sub);
    if (days !== null && days <= 0) return true;
    return sub.active === false || sub.status === false;
  };

  // Percentage of the subscription period still remaining (for the meter)
  const getRemainingPercent = (sub) => {
    const expiry = getSubscriptionExpiryDate(sub);
    const start = sub?.subscriptionStartAt ? new Date(sub.subscriptionStartAt) : null;
    if (!expiry || !start || isNaN(expiry.getTime()) || isNaN(start.getTime())) return 0;
    const total = expiry.getTime() - start.getTime();
    if (total <= 0) return 0;
    const left = expiry.getTime() - Date.now();
    return Math.min(100, Math.max(0, (left / total) * 100));
  };

  // =========================================
  // GET SUBSCRIPTION PLANS
  // =========================================

  useEffect(() => {
    subscriptionPlanList();
  }, []);

  const subscriptionPlanList = () => {
    setLoading(true);

    API.fetchSubscriptionPlan(dispatch, {})
      .then((res) => {
        console.log(
          "Subscription Response:",
          res
        );

        const list =
          res?.payload?.data
            ?.subscriptionPlanList || [];

        setPlans(list);
      })
      .catch((err) => {
        console.error(err);

        fail(
          "Unable to fetch subscription plans."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  };

  // =========================================
  // GET MY SUBSCRIBED PLAN LIST
  // =========================================

  useEffect(() => {
    if (!ownerId) return;

    fetchMySubscriptions();
    fetchOwnerCustomOffers();
  }, [ownerId]);

  const fetchOwnerCustomOffers = () => {
    if (!ownerId) return;
    setOffersLoading(true);
    API.fetchCustomOffers(dispatch, { ownerId })
      .then((res) => {
        const list = res?.payload?.data?.offers || [];
        const safeList = Array.isArray(list) ? list : [];
        setCustomOffers(safeList);
        const firstPending = safeList.find((o) => o.status === "PENDING" && !o.isExpired);
        if (firstPending && !selectedOfferId) {
          setSelectedOfferId(String(firstPending.id));
        } else if (!firstPending) {
          setSelectedOfferId("");
        }
      })
      .catch(() => {
        setCustomOffers([]);
      })
      .finally(() => {
        setOffersLoading(false);
      });
  };

  const fetchMySubscriptions = () => {
    if (!ownerId) return;

    setSubscriptionLoading(true);

    API.fetchUserSubscription(dispatch, {
      ownerId,
    })
      .then((res) => {
        console.log(
          "My Subscription Response:",
          res
        );

        const list =
          res?.payload?.data
            ?.mysubscriptionList || [];

        setMySubscriptions(list);
      })
      .catch((err) => {
        console.error(
          "My Subscription Error:",
          err
        );

        setMySubscriptions([]);

        fail(
          "Unable to fetch your subscribed plans."
        );
      })
      .finally(() => {
        setSubscriptionLoading(false);
      });
  };

  // =========================================
  // GET BRANCH LIST
  // =========================================

  useEffect(() => {
    if (!ownerId) return;

    setBranchLoading(true);

    API.fetchOfficeBranch(dispatch, {
      ownerId,
    })
      .then((res) => {
        console.log(
          "Branch Response:",
          res
        );

        const list =
          res?.payload?.data?.branchList || [];

        setBranches(list);
      })
      .catch((err) => {
        console.error(err);

        fail(
          "Unable to fetch branch list."
        );
      })
      .finally(() => {
        setBranchLoading(false);
      });
  }, [ownerId, dispatch]);

  // =========================================
  // SUBSCRIBE BUTTON
  // =========================================

  const fetchAvailableCouponsForPlan = (planCode) => {
    if (!ownerId || !planCode) return;
    API.fetchAvailableCoupons(dispatch, {
      ownerId,
      subscriptionCode: planCode,
    })
      .then((res) => {
        const list = res?.payload?.data?.coupons || [];
        setAvailableCoupons(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setAvailableCoupons([]);
      });
  };

  const handleApplyCoupon = (codeOverride) => {
    const code = (typeof codeOverride === "string" ? codeOverride : couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }
    if (!subscriptionCode) {
      setCouponError("Please select a subscription plan first.");
      return;
    }
    setCouponInput(code);
    setCouponLoading(true);
    setCouponError("");
    API.validateCoupon(dispatch, {
      ownerId,
      subscriptionCode,
      couponCode: code,
    })
      .then((res) => {
        const calc = res?.payload?.data;
        if (calc?.valid) {
          setAppliedCoupon(calc);
          success(res?.payload?.message || `Coupon ${calc.couponCode} applied!`);
        } else {
          setAppliedCoupon(null);
          const msg = res?.payload?.message || "Invalid coupon code.";
          setCouponError(msg);
          fail(msg);
        }
      })
      .catch((err) => {
        setAppliedCoupon(null);
        const msg = err?.response?.data?.message || err?.message || "Invalid or inapplicable coupon code.";
        setCouponError(msg);
        fail(msg);
      })
      .finally(() => {
        setCouponLoading(false);
      });
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  const handleSubscribe = (plan) => {
    setViewSubscription(null);

    setSelectedPlan(plan);

    setSubscriptionCode(
      plan.subscriptionCode || ""
    );

    setBranchCode("");
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setAvailableCoupons([]);
    fetchAvailableCouponsForPlan(plan.subscriptionCode || "");

    setTimeout(() => {
      document
        .getElementById(
          "subscription-section"
        )
        ?.scrollIntoView({
          behavior: "smooth",
        });
    }, 100);
  };

  // =========================================
  // CANCEL
  // =========================================

  const handleCancel = () => {
    setSelectedPlan(null);

    setSubscriptionCode("");

    setBranchCode("");
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setAvailableCoupons([]);
  };

  // =========================================
  // VIEW MY SUBSCRIPTION
  // =========================================

  const handleViewSubscription = (
    subscription
  ) => {
    setSelectedPlan(null);

    setViewSubscription(subscription);

    setTimeout(() => {
      document
        .getElementById(
          "my-subscription-detail"
        )
        ?.scrollIntoView({
          behavior: "smooth",
        });
    }, 100);
  };

  // =========================================
  // CLOSE VIEW
  // =========================================

  const handleCloseView = () => {
    setViewSubscription(null);
  };

  // =========================================
  // PAY
  // =========================================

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

  const handlePay = () => {
    if (!selectedPlan) {
      fail("Please select a subscription plan.");
      return;
    }

    if (!subscriptionCode) {
      fail("Subscription code is required.");
      return;
    }

    const paymentData = {
      ownerId,
      subscriptionCode: subscriptionCode,
      isQueued: isQueueSelected,
      ...(appliedCoupon?.couponCode ? { couponCode: appliedCoupon.couponCode } : {}),
    };

    const planSnapshot = {
      subscriptionName: selectedPlan.subscriptionName,
      subscriptionCode: subscriptionCode,
      branchCode: branches[0]?.branchCode || "",
      month: selectedPlan.month,
      amountPerMonth: selectedPlan.amountPerMonth,
      gst: selectedPlan.gst,
      originalAmount: selectedPlan.totalAmount,
      couponCode: appliedCoupon?.couponCode || "",
      discountAmount: appliedCoupon?.discountAmount || 0,
      amountPaid: payable,
    };

    API.paySubscription(dispatch, paymentData)
      .then(async (res) => {
        const orderData = res?.payload?.data;

        // Handle Razorpay Payment flow
        if (orderData?.paymentRequired || orderData?.orderId) {
          const isLoaded = await loadRazorpayScript();
          if (!isLoaded && !orderData.mockMode) {
            fail("Unable to load Razorpay payment gateway. Please check your internet connection.");
            return;
          }

          if (orderData.mockMode || !window.Razorpay) {
            const proceed = window.confirm(
              `Razorpay Test/Mock Mode: Complete payment of ₹${orderData.amount} for ${orderData.subscriptionName}?`
            );
            if (proceed) {
              completeVerification({
                ...paymentData,
                razorpayOrderId: orderData.orderId,
                razorpayPaymentId: "pay_mock_" + Date.now(),
                razorpaySignature: "mock_signature",
              }, planSnapshot);
            }
            return;
          }

          const options = {
            key: orderData.keyId,
            amount: orderData.amountInPaise,
            currency: orderData.currency || "INR",
            name: "QunicApp",
            description: orderData.subscriptionName || "Subscription Plan",
            order_id: orderData.orderId,
            handler: function (response) {
              completeVerification({
                ...paymentData,
                razorpayOrderId: response.razorpay_order_id || orderData.orderId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }, planSnapshot);
            },
            prefill: {
              name: Cookies.get("userName") || "Business Owner",
              email: Cookies.get("userEmail") || "",
              contact: Cookies.get("userMobile") || "",
            },
            theme: {
              color: "#1f4e79",
            },
          };

          const rzp = new window.Razorpay(options);
          rzp.on("payment.failed", function (resp) {
            fail("Payment failed: " + (resp.error?.description || "Transaction declined"));
          });
          rzp.open();
          return;
        }

        if (
          res?.payload?.code === "201" ||
          res?.payload?.status === "CREATED"
        ) {
          success(res?.payload?.message || "Subscription activated successfully!");
          const respData = res?.payload?.data || {};
          const slip = buildSubscriptionSlip(respData.userSubscription || {}, {
            ...planSnapshot,
            invoiceNumber: respData.invoiceNumber,
            invoiceDate: respData.invoiceDate,
            startDate: respData.startDate,
            expiryDate: respData.expiryDate,
            isQueued: respData.isQueued,
            razorpayPaymentId: "COUPON-FREE",
          });
          setSelectedPlan(null);
          setSubscriptionCode("");
          setBranchCode("");
          setIsQueueSelected(false);
          setAppliedCoupon(null);
          setCouponInput("");
          setCouponError("");
          setAvailableCoupons([]);
          fetchMySubscriptions();
          openAndPrintSlip(slip, true);
        } else {
          fail(res?.payload?.message || "Subscription request failed.");
        }
      })
      .catch((err) => {
        fail(err?.response?.data?.message || err?.message || "Error initiating subscription payment.");
      });
  };

  const completeVerification = (verifyData, planSnapshot = {}) => {
    API.paySubscription(dispatch, verifyData)
      .then((res) => {
        if (
          res?.payload?.code === "201" ||
          res?.payload?.status === "CREATED"
        ) {
          success(res?.payload?.message || "Payment verified & subscription activated!");
          const respData = res?.payload?.data || {};
          const slip = buildSubscriptionSlip(respData.userSubscription || {}, {
            ...planSnapshot,
            invoiceNumber: respData.invoiceNumber,
            invoiceDate: respData.invoiceDate,
            branchCode: verifyData.branchCode,
            razorpayOrderId: verifyData.razorpayOrderId,
            razorpayPaymentId: verifyData.razorpayPaymentId,
            startDate: respData.startDate,
            expiryDate: respData.expiryDate,
            isQueued: respData.isQueued,
          });
          setSelectedPlan(null);
          setSubscriptionCode("");
          setBranchCode("");
          setIsQueueSelected(false);
          setAppliedCoupon(null);
          setCouponInput("");
          setCouponError("");
          setAvailableCoupons([]);
          fetchMySubscriptions();
          openAndPrintSlip(slip, true);
        } else {
          fail(res?.payload?.message || "Payment verification failed.");
        }
      })
      .catch((err) => {
        fail(err?.response?.data?.message || "Payment verification failed.");
      });
  };

  const handlePayCustomOffer = async () => {
    const activeOffer = customOffers.find((o) => String(o.id) === String(selectedOfferId));
    if (!activeOffer) {
      fail("Please select a service offer.");
      return;
    }
    if (!offerBranchCode) {
      fail("Please select a branch.");
      return;
    }
    if (
      activeOffer.assignedBranchCode &&
      activeOffer.assignedBranchCode.trim().toUpperCase() !== offerBranchCode.trim().toUpperCase()
    ) {
      fail(
        `This offer is assigned only to branch ${activeOffer.assignedBranchCode}. Please select branch ${activeOffer.assignedBranchCode} to pay.`
      );
      return;
    }

    setPayingOffer(true);
    try {
      const res = await API.payCustomOffer(dispatch, {
        ownerId,
        offerId: activeOffer.id,
        branchCode: offerBranchCode,
      });
      const orderData = res?.payload?.data;
      if (!orderData?.orderId) {
        fail(res?.payload?.message || "Could not initiate payment for offer.");
        setPayingOffer(false);
        return;
      }

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded && !orderData.mockMode) {
        fail("Unable to load Razorpay payment gateway. Please check your internet connection.");
        setPayingOffer(false);
        return;
      }

      const completeOfferVerification = (verifyPayload) => {
        API.verifyCustomOffer(dispatch, verifyPayload)
          .then((vRes) => {
            if (vRes?.payload?.code === "201" || vRes?.payload?.status === "CREATED") {
              success(vRes?.payload?.message || "Service offer payment completed!");
              const paidOfferObj = vRes?.payload?.data?.offer || activeOffer;
              const slip = buildCustomOfferSlip(paidOfferObj, verifyPayload);
              setOfferBranchCode("");
              setSelectedOfferId("");
              fetchOwnerCustomOffers();
              openAndPrintSlip(slip, true);
            } else {
              fail(vRes?.payload?.message || "Offer payment verification failed.");
            }
          })
          .catch((err) => {
            fail(err?.response?.data?.message || "Offer payment verification failed.");
          })
          .finally(() => {
            setPayingOffer(false);
          });
      };

      if (orderData.mockMode || !window.Razorpay) {
        const proceed = window.confirm(
          `Razorpay Test/Mock Mode: Complete payment of ${money(orderData.amount)} for ${orderData.serviceName}?`
        );
        if (proceed) {
          completeOfferVerification({
            ownerId,
            offerId: activeOffer.id,
            branchCode: offerBranchCode,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId: "pay_mock_" + Date.now(),
            razorpaySignature: "mock_signature",
          });
        } else {
          setPayingOffer(false);
        }
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amountInPaise,
        currency: orderData.currency || "INR",
        name: "QunicApp",
        description: orderData.serviceName || "Custom Service Offer",
        order_id: orderData.orderId,
        handler: function (response) {
          completeOfferVerification({
            ownerId,
            offerId: activeOffer.id,
            branchCode: offerBranchCode,
            razorpayOrderId: response.razorpay_order_id || orderData.orderId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: function () {
            setPayingOffer(false);
          },
        },
        prefill: {
          name: Cookies.get("userName") || "Business Owner",
          email: Cookies.get("userEmail") || "",
          contact: Cookies.get("userMobile") || "",
        },
        theme: {
          color: "#2563eb",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        fail("Payment failed: " + (resp.error?.description || "Transaction declined"));
        setPayingOffer(false);
      });
      rzp.open();
    } catch (err) {
      fail(err?.response?.data?.message || err?.message || "Error initiating offer payment.");
      setPayingOffer(false);
    }
  };

  // =========================================
  // DATE FORMAT
  // =========================================

  const formatDate = (date) => {
    if (!date) return "-";

    try {
      return new Date(date).toLocaleString(
        "en-IN"
      );
    } catch (error) {
      return date;
    }
  };

  const formatDay = (date) => {
    if (!date) return "-";
    try {
      const d = new Date(date);
      if (isNaN(d.getTime())) return "-";
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch (error) {
      return "-";
    }
  };

  // =========================================
  // BOOLEAN HELPER
  // =========================================

  const isMultipleBranch = (plan) => {
    return (
      plan?.multipleBranch === true ||
      plan?.isMultipleBranch === true
    );
  };

  const isMultipleUser = (plan) => {
    return (
      plan?.isAllowMultiUserLogin === true ||
      plan?.allowMultiUserLogin === true ||
      plan?.multipleUser === true ||
      plan?.isMultipleUser === true
    );
  };

  // =========================================
  // DERIVED VALUES
  // =========================================

  const isQueuedSub = (s) => s.isQueued || s.queueStatus === "QUEUED";

  const activeSub = mySubscriptions.find(
    (s) => !isSubscriptionExpired(s) && !isQueuedSub(s)
  );
  const queuedSub = mySubscriptions.find(
    (s) => s.status !== false && isQueuedSub(s)
  );
  const activeList = mySubscriptions.filter((s) => !isSubscriptionExpired(s));
  const visiblePlans = plans.filter((p) => p.status !== false);

  const activeDays = activeSub ? getDaysLeft(activeSub) : null;
  const activeExpiringSoon = activeDays !== null && activeDays <= 30;
  const activeRemaining = activeSub ? getRemainingPercent(activeSub) : 0;

  const planTotal = selectedPlan?.totalAmount || 0;
  const payable = appliedCoupon ? appliedCoupon.finalAmount : planTotal;
  const payableIsFree = appliedCoupon && Number(appliedCoupon.finalAmount) <= 0;

  const pendingOffers = customOffers.filter((o) => o.status === "PENDING" && !o.isExpired);
  const paidOffers = customOffers.filter((o) => o.status === "PAID");
  const selectedOffer = pendingOffers.find((o) => String(o.id) === String(selectedOfferId)) || null;
  const assignedOfferBranch = selectedOffer?.assignedBranchCode ? String(selectedOffer.assignedBranchCode).trim() : "";
  const offerBranchMismatch = Boolean(
    assignedOfferBranch &&
    offerBranchCode &&
    offerBranchCode.trim().toUpperCase() !== assignedOfferBranch.toUpperCase()
  );
  const canPaySelectedOffer = Boolean(
    selectedOffer &&
    offerBranchCode &&
    (!assignedOfferBranch || offerBranchCode.trim().toUpperCase() === assignedOfferBranch.toUpperCase())
  );

  const handleSelectCustomOffer = (nextOfferId) => {
    setSelectedOfferId(String(nextOfferId));
    const found = pendingOffers.find((o) => String(o.id) === String(nextOfferId));
    const reqBranch = found?.assignedBranchCode ? String(found.assignedBranchCode).trim() : "";
    if (reqBranch && offerBranchCode && offerBranchCode.trim().toUpperCase() !== reqBranch.toUpperCase()) {
      setOfferBranchCode("");
    }
  };

  const renderPlanAction = (plan) => {
    if (queuedSub) {
      return (
        <button
          type="button"
          className="sp-btn sp-btn--muted sp-btn--block"
          disabled
          title="Renewal already queued for this account"
        >
          Renewal queued
        </button>
      );
    }

    if (activeSub) {
      if (activeExpiringSoon) {
        return (
          <button
            type="button"
            className="sp-btn sp-btn--warn sp-btn--block"
            onClick={() => handleSubscribe(plan)}
          >
            Renew
          </button>
        );
      }
      return (
        <button
          type="button"
          className="sp-btn sp-btn--muted sp-btn--block"
          disabled
          title="Plan currently active. Renewal opens 30 days before expiry."
        >
          Plan active
        </button>
      );
    }

    if (plan.status) {
      return (
        <button
          type="button"
          className="sp-btn sp-btn--primary sp-btn--block"
          onClick={() => handleSubscribe(plan)}
        >
          Subscribe
        </button>
      );
    }

    return (
      <button type="button" className="sp-btn sp-btn--muted sp-btn--block" disabled>
        Inactive
      </button>
    );
  };

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-3 page-scroll sp-root">
      <style>{SP_CSS}</style>

      <Header
        title="Subscription Plans"
        subTitle="Choose the subscription plan that suits your business"
        dashboard="1"
      />

      {/* ========================================= */}
      {/* CURRENT PLAN OVERVIEW */}
      {/* ========================================= */}

      {activeSub && (
        <section className="sp-panel" aria-label="Current plan">
          <div className="sp-current">
            <div className="sp-current__id">
              <span className={`sp-chip ${activeExpiringSoon ? "sp-chip--warn" : "sp-chip--ok"}`}>
                {activeExpiringSoon ? "Expiring soon" : "Active"}
              </span>
              <h2 className="sp-current__name">{activeSub.subscriptionName}</h2>
              <p className="sp-current__meta">
                {activeSub.subscriptionType || "Subscription"} ·{" "}
                {activeSub.branchCount || 1}{" "}
                {(activeSub.branchCount || 1) === 1 ? "Branch" : "Branches"}
              </p>
              {activeExpiringSoon && (
                <div style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="sp-btn sp-btn--warn"
                    onClick={() => {
                      const p =
                        plans.find((x) => x.subscriptionCode === activeSub.subscriptionCode) ||
                        plans[0];
                      if (p) handleSubscribe(p);
                    }}
                  >
                    Renew now
                  </button>
                </div>
              )}
            </div>

            <div className="sp-current__meter">
              <div className="sp-meter__top">
                <div className="sp-meter__days">
                  {activeDays !== null ? activeDays : "-"}
                  <small>days left</small>
                </div>
              </div>
              <div
                className="sp-meter__track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(activeRemaining)}
                aria-label="Subscription time remaining"
              >
                <div
                  className={`sp-meter__fill ${activeExpiringSoon ? "sp-meter__fill--warn" : ""}`}
                  style={{ width: `${activeRemaining}%` }}
                />
              </div>
              <div className="sp-meter__dates">
                <span>Started {formatDay(activeSub.subscriptionStartAt)}</span>
                <span>Expires {formatDay(getSubscriptionExpiryDate(activeSub))}</span>
              </div>
            </div>
          </div>

          {queuedSub && (
            <div className="sp-notice sp-notice--ok">
              <div>
                <strong>
                  {t("Subscription Renewal Queued", "Subscription Renewal Queued")}:{" "}
                  {queuedSub.subscriptionName}
                </strong>
                <div>
                  {t(
                    "Your renewal is already confirmed. It will automatically activate on",
                    "Your renewal is already confirmed. It will automatically activate on"
                  )}{" "}
                  <strong>{formatDay(queuedSub.subscriptionStartAt)}</strong>.{" "}
                  {t(
                    "Multiple renewals or duplicate subscriptions are not allowed.",
                    "Multiple renewals or duplicate subscriptions are not allowed."
                  )}
                </div>
              </div>
              <span className="sp-chip sp-chip--ok">
                {t("Renewal Confirmed (1 Max)", "Renewal Confirmed (1 Max)")}
              </span>
            </div>
          )}
        </section>
      )}

      {!activeSub && queuedSub && (
        <div className="sp-notice sp-notice--ok" style={{ borderRadius: 10, marginBottom: 20 }}>
          <div>
            <strong>
              {t("Subscription Renewal Queued", "Subscription Renewal Queued")}:{" "}
              {queuedSub.subscriptionName}
            </strong>
            <div>
              {t(
                "Your renewal is already confirmed. It will automatically activate on",
                "Your renewal is already confirmed. It will automatically activate on"
              )}{" "}
              <strong>{formatDay(queuedSub.subscriptionStartAt)}</strong>.{" "}
              {t(
                "Multiple renewals or duplicate subscriptions are not allowed.",
                "Multiple renewals or duplicate subscriptions are not allowed."
              )}
            </div>
          </div>
          <span className="sp-chip sp-chip--ok">
            {t("Renewal Confirmed (1 Max)", "Renewal Confirmed (1 Max)")}
          </span>
        </div>
      )}

      {!activeSub && !queuedSub && mySubscriptions.length > 0 && (
        <div className="sp-notice sp-notice--bad" role="alert">
          <div>
            <strong>Your subscription has expired</strong>
            <div>Renew your plan or choose a new one below to restore full access.</div>
          </div>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={() => {
              const p = plans.find((x) => x.status !== false);
              if (p) handleSubscribe(p);
            }}
          >
            Subscribe now
          </button>
        </div>
      )}

      {/* ========================================= */}
      {/* CHECKOUT */}
      {/* ========================================= */}

      {selectedPlan && (
        <section id="subscription-section" className="sp-panel" aria-label="Checkout">
          <div className="sp-panel__head">
            <div>
              <h2 className="sp-panel__title">Complete your subscription</h2>
              <p className="sp-panel__sub">
                {selectedPlan.subscriptionName} · {subscriptionCode}
              </p>
            </div>
            <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" onClick={handleCancel}>
              Cancel
            </button>
          </div>

          <div className="sp-checkout">
            <div className="sp-checkout__main">
              <div className="sp-field">
                <label htmlFor="sp-coupon">Discount coupon</label>
                <div className="sp-inline">
                  <input
                    id="sp-coupon"
                    type="text"
                    className="sp-input sp-input--code"
                    placeholder="Enter coupon code"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError("");
                    }}
                    disabled={Boolean(appliedCoupon)}
                  />
                  {appliedCoupon ? (
                    <button type="button" className="sp-btn sp-btn--ghost" onClick={handleRemoveCoupon}>
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sp-btn sp-btn--primary"
                      disabled={couponLoading || !couponInput.trim()}
                      onClick={() => handleApplyCoupon()}
                    >
                      {couponLoading ? "Applying..." : "Apply"}
                    </button>
                  )}
                </div>
                {couponError && <p className="sp-hint sp-hint--bad">{couponError}</p>}
                {appliedCoupon && <p className="sp-hint sp-hint--ok">{appliedCoupon.message}</p>}

                {availableCoupons.length > 0 && (
                  <div className="sp-coupons" aria-label="Available coupons">
                    {availableCoupons.map((c) => {
                      const isApplied = appliedCoupon?.couponCode === c.couponCode;
                      return (
                        <button
                          key={c.couponId || c.couponCode}
                          type="button"
                          onClick={() => handleApplyCoupon(c.couponCode)}
                          disabled={couponLoading || isApplied}
                          className={`sp-coupon ${isApplied ? "sp-coupon--applied" : ""}`}
                        >
                          <strong>{c.couponCode}</strong>
                          <span>
                            {c.discountType === "PERCENTAGE"
                              ? `${c.discountValue}% off`
                              : `₹${c.discountValue} off`}
                          </span>
                          {c.estimatedDiscount !== undefined && (
                            <span>Save ₹{c.estimatedDiscount}</span>
                          )}
                          {c.isAssigned && <span className="sp-chip sp-chip--warn">Assigned</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="sp-fineprint">
                <strong>Note:</strong> Only 1 active subscription and 1 renewal can be held at a
                time. When you renew an active plan, the new plan is queued and starts automatically
                at expiry, so no days are lost.
              </p>
            </div>

            <div className="sp-checkout__side">
              <h3 className="sp-label" style={{ margin: 0, fontSize: "0.95rem" }}>
                Order summary
              </h3>
              <div className="sp-summary">
                <div className="sp-summary__row">
                  <span>Plan</span>
                  <strong>{selectedPlan.subscriptionName}</strong>
                </div>
                <div className="sp-summary__row">
                  <span>Duration</span>
                  <strong>{selectedPlan.month} month</strong>
                </div>
                <div className="sp-summary__row">
                  <span>Plan total (incl. GST)</span>
                  <strong>{money(planTotal)}</strong>
                </div>
                {appliedCoupon && (
                  <div className="sp-summary__row sp-summary__row--discount">
                    <span>Coupon {appliedCoupon.couponCode}</span>
                    <strong>-{money(appliedCoupon.discountAmount)}</strong>
                  </div>
                )}
              </div>
              <div className="sp-summary__total">
                <span>Payable now</span>
                <strong>{money(payable)}</strong>
              </div>
              <button
                type="button"
                className="sp-btn sp-btn--success sp-btn--block"
                onClick={handlePay}
              >
                {payableIsFree ? "Activate plan" : `Pay ${money(payable)}`}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ========================================= */}
      {/* SUBSCRIPTION DETAIL */}
      {/* ========================================= */}

      {viewSubscription && (
        <section id="my-subscription-detail" className="sp-panel" aria-label="Subscription details">
          <div className="sp-panel__head">
            <div>
              <h2 className="sp-panel__title">{viewSubscription.subscriptionName || "Subscription"}</h2>
              <p className="sp-panel__sub">Subscription details</p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {viewSubscription.status && viewSubscription.active ? (
                <span className="sp-chip sp-chip--ok">Active</span>
              ) : (
                <span className="sp-chip sp-chip--bad">Inactive</span>
              )}
              <button
                type="button"
                className="sp-btn sp-btn--primary sp-btn--sm"
                onClick={() => openAndPrintSlip(buildSubscriptionSlip(viewSubscription), true)}
              >
                Print Slip
              </button>
              <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" onClick={handleCloseView}>
                Close
              </button>
            </div>
          </div>

          <dl className="sp-detail">
            <div>
              <dt>Subscription code</dt>
              <dd>{viewSubscription.subscriptionCode || "-"}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{viewSubscription.subscriptionType || "-"}</dd>
            </div>
            <div>
              <dt>Max branches</dt>
              <dd>{viewSubscription.branchCount || 1}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>
                {viewSubscription.subscriptionDuration || viewSubscription.month || 0} month
              </dd>
            </div>
            <div>
              <dt>Amount per month</dt>
              <dd>{money(viewSubscription.amountPerMonth)}</dd>
            </div>
            <div>
              <dt>GST</dt>
              <dd>{viewSubscription.gst || 0}%</dd>
            </div>
            <div>
              <dt>Total amount</dt>
              <dd>
                {money(viewSubscription.totalAmount)}
                {viewSubscription.couponCode && (
                  <span className="sp-table__coupon">
                    Coupon {viewSubscription.couponCode}, saved{" "}
                    {money(viewSubscription.discountAmount)}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>Started</dt>
              <dd>{formatDate(viewSubscription.subscriptionStartAt)}</dd>
            </div>
            <div>
              <dt>Per branch users</dt>
              <dd>{viewSubscription.perBranchUser || 0}</dd>
            </div>
            <div>
              <dt>Multi user login</dt>
              <dd>{isMultipleUser(viewSubscription) ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Employee count</dt>
              <dd>{viewSubscription.employeeCount ?? 0}</dd>
            </div>
            <div className="sp-detail__wide">
              <dt>Allowed API List</dt>
              <dd className="sp-detail__perm">{viewSubscription.allowedApiList || "-"}</dd>
            </div>
            {Array.isArray(viewSubscription.tabId) && viewSubscription.tabId.length > 0 && (
              <div className="sp-detail__wide">
                <dt>Allowed Pages</dt>
                <dd style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                  {viewSubscription.tabId.map((entry, idx) => {
                    const pair = entry && typeof entry === "object" ? Object.entries(entry)[0] : null;
                    if (!pair) return null;
                    return (
                      <span
                        key={`${pair[0]}-${idx}`}
                        className="sp-chip sp-chip--info"
                      >
                        {pair[1]}
                      </span>
                    );
                  })}
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {/* ========================================= */}
      {/* CUSTOM SERVICE OFFERS */}
      {/* ========================================= */}

      {(pendingOffers.length > 0 || paidOffers.length > 0) && (
        <section className="sp-panel" aria-label="Custom service offers">
          <div className="sp-panel__head">
            <div>
              <h2 className="sp-panel__title">Custom Service Offers</h2>
              <p className="sp-panel__sub">
                Select a branch, choose your service offer from Super Admin, and complete payment
              </p>
            </div>
            <button
              type="button"
              className="sp-btn sp-btn--ghost sp-btn--sm"
              onClick={fetchOwnerCustomOffers}
              disabled={offersLoading}
            >
              {offersLoading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {pendingOffers.length > 0 && (
            <div className="sp-checkout">
              <div className="sp-checkout__main">
                <div className="sp-field">
                  <label htmlFor="sp-offer-branch">
                    Select Branch{" "}
                    {assignedOfferBranch && (
                      <span className="sp-chip sp-chip--warn" style={{ marginLeft: 6 }}>
                        Assigned: {assignedOfferBranch}
                      </span>
                    )}
                  </label>
                  <select
                    id="sp-offer-branch"
                    className="sp-select"
                    value={offerBranchCode}
                    onChange={(e) => setOfferBranchCode(e.target.value)}
                  >
                    <option value="">
                      {assignedOfferBranch
                        ? `Select assigned branch (${assignedOfferBranch})`
                        : "Select a branch"}
                    </option>
                    {branchLoading ? (
                      <option disabled>Loading branches...</option>
                    ) : (
                      branches.map((branch) => {
                        const isDisallowed = Boolean(
                          assignedOfferBranch &&
                          String(branch.branchCode || "").trim().toUpperCase() !== assignedOfferBranch.toUpperCase()
                        );
                        return (
                          <option
                            key={branch.id}
                            value={branch.branchCode}
                            disabled={isDisallowed}
                          >
                            {branch.branchCode} - {branch.branchName}
                            {isDisallowed ? " (Not assigned to this offer)" : ""}
                          </option>
                        );
                      })
                    )}
                  </select>
                  {offerBranchMismatch ? (
                    <p className="sp-hint sp-hint--bad">
                      This offer is assigned only to branch <strong>{assignedOfferBranch}</strong>. Please select that branch to pay.
                    </p>
                  ) : assignedOfferBranch && !offerBranchCode ? (
                    <p className="sp-hint" style={{ color: "var(--sp-ink-2)" }}>
                      Only assigned branch <strong>{assignedOfferBranch}</strong> can be selected for this offer.
                    </p>
                  ) : null}
                </div>

                <div className="sp-field">
                  <label htmlFor="sp-offer-select">Select Service Offer</label>
                  <select
                    id="sp-offer-select"
                    className="sp-select"
                    value={selectedOfferId}
                    onChange={(e) => handleSelectCustomOffer(e.target.value)}
                  >
                    <option value="">Choose an offer</option>
                    {pendingOffers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.serviceName} ({o.offerCode}) — {money(o.amount)}
                        {o.assignedBranchCode ? ` [Branch: ${o.assignedBranchCode}]` : ""}
                      </option>
                    ))}
                  </select>

                  <div className="sp-coupons" style={{ marginTop: 12 }} aria-label="Pending offers">
                    {pendingOffers.map((o) => {
                      const isSel = String(o.id) === String(selectedOfferId);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => handleSelectCustomOffer(o.id)}
                          className={`sp-coupon ${isSel ? "sp-coupon--applied" : ""}`}
                          style={{ textAlign: "left" }}
                        >
                          <div>
                            <strong>{o.serviceName}</strong>
                            <span style={{ display: "block", fontSize: "0.74rem", opacity: 0.85 }}>
                              {o.offerCode}
                              {o.assignedBranchCode ? ` · Branch: ${o.assignedBranchCode}` : " · Any Branch"}
                              {o.validUntil ? ` · Valid till ${formatDay(o.validUntil)}` : ""}
                            </span>
                            {o.description && (
                              <span style={{ display: "block", fontSize: "0.73rem", opacity: 0.85 }}>
                                {o.description}
                              </span>
                            )}
                          </div>
                          <span className="sp-chip sp-chip--ok">{money(o.amount)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="sp-checkout__side">
                <h3 className="sp-label" style={{ margin: 0, fontSize: "0.95rem" }}>
                  Offer summary
                </h3>
                {selectedOffer ? (
                  <>
                    <div className="sp-summary">
                      <div className="sp-summary__row">
                        <span>Service</span>
                        <strong>{selectedOffer.serviceName}</strong>
                      </div>
                      <div className="sp-summary__row">
                        <span>Offer Code</span>
                        <strong>{selectedOffer.offerCode}</strong>
                      </div>
                      {assignedOfferBranch && (
                        <div className="sp-summary__row">
                          <span>Assigned Branch</span>
                          <strong>{assignedOfferBranch}</strong>
                        </div>
                      )}
                      <div className="sp-summary__row">
                        <span>Selected Branch</span>
                        <strong>{offerBranchCode || "Not selected"}</strong>
                      </div>
                    </div>
                    <div className="sp-summary__total">
                      <span>Payable now</span>
                      <strong>{money(selectedOffer.amount)}</strong>
                    </div>
                    <button
                      type="button"
                      className="sp-btn sp-btn--success sp-btn--block"
                      disabled={payingOffer || !canPaySelectedOffer}
                      onClick={handlePayCustomOffer}
                    >
                      {payingOffer ? "Processing..." : `Pay ${money(selectedOffer.amount)}`}
                    </button>
                  </>
                ) : (
                  <p className="sp-fineprint">Choose an offer on the left to review and pay.</p>
                )}
              </div>
            </div>
          )}

          {paidOffers.length > 0 && (
            <div className="sp-table-wrap" style={{ borderTop: pendingOffers.length > 0 ? "1px solid var(--sp-line-2)" : 0 }}>
              <table className="sp-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service Name</th>
                    <th>Offer Code</th>
                    <th>Branch</th>
                    <th>Amount Paid</th>
                    <th>Payment ID</th>
                    <th>Paid On</th>
                    <th>Status</th>
                    <th>Slip</th>
                  </tr>
                </thead>
                <tbody>
                  {paidOffers.map((o, idx) => (
                    <tr key={o.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <span className="sp-table__strong">{o.serviceName}</span>
                        {o.description && <span className="sp-table__sub">{o.description}</span>}
                      </td>
                      <td>{o.offerCode}</td>
                      <td>{o.branchCode || "-"}</td>
                      <td><strong>{money(o.amount)}</strong></td>
                      <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{o.razorpayPaymentId || "-"}</td>
                      <td>{formatDay(o.paidAt)}</td>
                      <td><span className="sp-chip sp-chip--ok">Paid</span></td>
                      <td>
                        <button
                          type="button"
                          className="sp-btn sp-btn--ghost sp-btn--sm"
                          onClick={() => openAndPrintSlip(buildCustomOfferSlip(o), true)}
                        >
                          Print Slip
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ========================================= */}
      {/* MY SUBSCRIPTIONS */}
      {/* ========================================= */}

      <section className="sp-panel" aria-label="My subscriptions">
        <div className="sp-panel__head">
          <div>
            <h2 className="sp-panel__title">
              {t("My Active Subscriptions", "My Active Subscriptions")}
            </h2>
            <p className="sp-panel__sub">
              {t("Active & queued subscription details", "Active & queued subscription details")}
            </p>
          </div>
          <button
            type="button"
            className="sp-btn sp-btn--ghost sp-btn--sm"
            onClick={fetchMySubscriptions}
            disabled={subscriptionLoading}
          >
            {subscriptionLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <div className="sp-table-wrap">
          <table className="sp-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Plan</th>
                <th>Branches</th>
                <th>Amount</th>
                <th>Validity</th>
                <th>Days left</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {subscriptionLoading ? (
                <tr>
                  <td colSpan="8" className="sp-empty">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : activeList.length === 0 ? (
                <tr>
                  <td colSpan="8" className="sp-empty">
                    You have no active subscription. Choose a plan below to get started.
                  </td>
                </tr>
              ) : (
                activeList.map((subscription, index) => {
                  const expiryDate = getSubscriptionExpiryDate(subscription);
                  const daysLeft = getDaysLeft(subscription);
                  const isQueued = isQueuedSub(subscription);
                  const hasAnyQueued = mySubscriptions.some(
                    (s) => s.status !== false && isQueuedSub(s)
                  );
                  const isExpiringSoon =
                    !isQueued && !hasAnyQueued && daysLeft !== null && daysLeft <= 30;

                  return (
                    <tr key={subscription.id || index}>
                      <td>{index + 1}</td>

                      <td>
                        <span className="sp-table__strong">{subscription.subscriptionName}</span>
                        <span className="sp-table__sub">
                          {subscription.subscriptionCode}
                          {subscription.subscriptionType ? ` · ${subscription.subscriptionType}` : ""}
                          {" · "}
                          {subscription.subscriptionDuration || subscription.month || 0} month
                        </span>
                      </td>

                      <td>{subscription.branchCount || 1}</td>

                      <td>
                        {money(subscription.totalAmount)}
                        {subscription.couponCode && (
                          <span className="sp-table__coupon">
                            {subscription.couponCode} (-{money(subscription.discountAmount)})
                          </span>
                        )}
                      </td>

                      <td>
                        {formatDay(subscription.subscriptionStartAt)}
                        <span className="sp-table__sub">to {formatDay(expiryDate)}</span>
                      </td>

                      <td>
                        {isQueued ? (
                          <span className="sp-chip sp-chip--info">Queued</span>
                        ) : isExpiringSoon ? (
                          <span className="sp-chip sp-chip--warn">{daysLeft} days</span>
                        ) : (
                          <span className="sp-chip sp-chip--plain">
                            {daysLeft !== null ? `${daysLeft} days` : "Active"}
                          </span>
                        )}
                      </td>

                      <td>
                        {isQueued ? (
                          <span className="sp-chip sp-chip--info">Queued</span>
                        ) : (
                          <span className="sp-chip sp-chip--ok">Active</span>
                        )}
                      </td>

                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="sp-btn sp-btn--ghost sp-btn--sm"
                            onClick={() => handleViewSubscription(subscription)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="sp-btn sp-btn--ghost sp-btn--sm"
                            onClick={() => openAndPrintSlip(buildSubscriptionSlip(subscription), true)}
                          >
                            Print Slip
                          </button>

                          {isExpiringSoon && (
                            <button
                              type="button"
                              className="sp-btn sp-btn--warn sp-btn--sm"
                              onClick={() => {
                                const matchingPlan =
                                  plans.find(
                                    (p) =>
                                      p.subscriptionCode === subscription.subscriptionCode &&
                                      p.status !== false
                                  ) || plans.find((p) => p.status !== false);
                                if (matchingPlan) handleSubscribe(matchingPlan);
                              }}
                            >
                              Renew
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================= */}
      {/* AVAILABLE PLANS */}
      {/* ========================================= */}

      <section className="sp-panel" aria-label="Available plans">
        <div className="sp-panel__head">
          <div>
            <h2 className="sp-panel__title">
              {t("Subscription Plan List", "Subscription Plan List")}
            </h2>
            <p className="sp-panel__sub">
              {t("Active plans available to purchase", "Active plans available to purchase")}
            </p>
          </div>
          <button
            type="button"
            className="sp-btn sp-btn--ghost sp-btn--sm"
            onClick={subscriptionPlanList}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="sp-empty">Loading plans...</div>
        ) : visiblePlans.length === 0 ? (
          <div className="sp-empty">No active subscription plans found.</div>
        ) : (
          <div className="sp-plans">
            {visiblePlans.map((plan, index) => {
              const isCurrent =
                activeSub && activeSub.subscriptionCode === plan.subscriptionCode;
              return (
                <article
                  key={plan.id || index}
                  className={`sp-plan ${isCurrent ? "sp-plan--current" : ""}`}
                >
                  <div className="sp-plan__top">
                    <div>
                      <h3 className="sp-plan__name">{plan.subscriptionName}</h3>
                      <p className="sp-plan__code">{plan.subscriptionCode}</p>
                    </div>
                    {isCurrent ? (
                      <span className="sp-chip sp-chip--ok">Your plan</span>
                    ) : plan.subscriptionType ? (
                      <span className="sp-chip sp-chip--plain">{plan.subscriptionType}</span>
                    ) : null}
                  </div>

                  <p className="sp-plan__price">
                    {money(plan.amountPerMonth)}
                    <small> / month</small>
                  </p>
                  <p className="sp-plan__gst">+ {plan.gst || 0}% GST</p>

                  <ul className="sp-plan__facts">
                    <li>
                      <span>Duration</span>
                      <span>{plan.month} month</span>
                    </li>
                    <li>
                      <span>Total payable</span>
                      <span>{money(plan.totalAmount)}</span>
                    </li>
                    <li>
                      <span>Branches</span>
                      <span>{plan.branchCount ?? 1}</span>
                    </li>
                    <li>
                      <span>Multi user login</span>
                      <span>{isMultipleUser(plan) ? "Yes" : "No"}</span>
                    </li>
                    <li>
                      <span>Per branch user</span>
                      <span>{plan.perBranchUser ?? 1}</span>
                    </li>
                    <li>
                      <span>Employee count</span>
                      <span>{plan.employeeCount ?? 0}</span>
                    </li>
                  </ul>

                  {plan.features && (
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--sp-ink-2)",
                        margin: "0 0 14px",
                        lineHeight: 1.45,
                      }}
                    >
                      {plan.features}
                    </p>
                  )}

                  {renderPlanAction(plan)}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================= */}
      {/* PAYMENT RECEIPT SLIP MODAL */}
      {/* ========================================= */}

      {receiptSlip && (() => {
        const tax = computeSlipTaxBreakup(receiptSlip);
        const showPlanRate = tax.ratePerMonth > 0 && tax.months > 0;
        const hasDisc = tax.discountAmount > 0;
        const sup = receiptSlip.supplier || DEFAULT_SUPPLIER;
        const cust = receiptSlip.customer || {};
        const invNo = receiptSlip.invoiceNumber || receiptSlip.receiptNo || "-";
        return (
        <div
          className="sp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Tax Invoice"
          onClick={() => setReceiptSlip(null)}
        >
          <div className="sp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal__head">
              <div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                  {sup.legalName || "Rigel Automation"}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#93c5fd", fontWeight: 600 }}>
                  {sup.brandLine || "QunicApp - a product of Rigel Automation"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#e2e8f0", marginTop: 4 }}>
                  State: {tax.supplierState} ({tax.supplierStateCode}) · {sup.email} · {sup.phone}
                </div>
                <span className="sp-modal__gstin">
                  GSTIN: {sup.gstin || DEFAULT_COMPANY_GSTIN}
                </span>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1rem", fontWeight: 800, letterSpacing: "0.06em" }}>TAX INVOICE</div>
                <span className="sp-chip sp-chip--ok" style={{ marginTop: 4 }}>
                  Payment status: {receiptSlip.status || "PAID"}
                </span>
                <div style={{ fontSize: "0.78rem", color: "#e2e8f0", marginTop: 6, fontFamily: "monospace" }}>
                  Invoice No: <strong>{invNo}</strong>
                </div>
                <div style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>
                  Invoice Date: {formatDay(receiptSlip.invoiceDate || receiptSlip.paidAt)}
                </div>
              </div>
            </div>

            <div className="sp-modal__body">
              <dl className="sp-detail" style={{ padding: 0 }}>
                <div>
                  <dt>Billed to</dt>
                  <dd>
                    {cust.name || receiptSlip.ownerName || "Business Owner"}
                    {(cust.branchName || receiptSlip.branchName) ? ` — ${cust.branchName || receiptSlip.branchName}` : ""}
                  </dd>
                </div>
                <div>
                  <dt>Place of Supply</dt>
                  <dd>{tax.placeOfSupply}</dd>
                </div>
                <div>
                  <dt>Customer GSTIN</dt>
                  <dd style={{ fontFamily: "monospace", fontSize: "0.84rem" }}>
                    {cust.gstin ? cust.gstin : "Unregistered"}
                  </dd>
                </div>
                <div>
                  <dt>Email / Mobile</dt>
                  <dd style={{ fontSize: "0.84rem" }}>
                    {[cust.email || receiptSlip.ownerEmail, cust.mobile || receiptSlip.ownerMobile].filter(Boolean).join(" · ") || "-"}
                  </dd>
                </div>
                <div>
                  <dt>Payment Ref</dt>
                  <dd style={{ fontFamily: "monospace", fontSize: "0.82rem" }}>
                    {receiptSlip.paymentId || "-"}
                  </dd>
                </div>
                <div>
                  <dt>Order Ref</dt>
                  <dd style={{ fontFamily: "monospace", fontSize: "0.82rem" }}>
                    {receiptSlip.orderId || "-"}
                  </dd>
                </div>
                <div>
                  <dt>Item / Code / Duration</dt>
                  <dd>
                    {receiptSlip.title} ({receiptSlip.code || "-"}) · {receiptSlip.durationText || "-"}
                  </dd>
                </div>
                <div>
                  <dt>HSN / SAC &amp; Tax</dt>
                  <dd style={{ fontFamily: "monospace", fontSize: "0.84rem" }}>
                    {tax.hsnSac} · {tax.isIntraState ? `CGST ${tax.cgstRate}% + SGST ${tax.sgstRate}%` : `IGST ${tax.igstRate}%`}
                  </dd>
                </div>
              </dl>

              <div className="sp-summary" style={{ borderTop: "1px solid var(--sp-line-2)", paddingTop: 12 }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", color: "var(--sp-ink-3)", marginBottom: 4 }}>
                  Price &amp; GST Breakup
                </div>
                {showPlanRate && (
                  <div className="sp-summary__row">
                    <span>Plan Rate ({money(tax.ratePerMonth)} × {receiptSlip.durationText})</span>
                    <strong>{money(tax.ratePerMonth * tax.months)}</strong>
                  </div>
                )}
                {hasDisc && (
                  <>
                    <div className="sp-summary__row">
                      <span>Original Total (Incl. GST)</span>
                      <strong>{money(tax.originalAmount)}</strong>
                    </div>
                    <div className="sp-summary__row sp-summary__row--discount">
                      <span>Coupon ({receiptSlip.couponCode})</span>
                      <strong>-{money(tax.discountAmount)}</strong>
                    </div>
                  </>
                )}
                <div className="sp-summary__row">
                  <span>Taxable Value</span>
                  <strong>{money(tax.taxableAmount)}</strong>
                </div>
                {tax.isIntraState ? (
                  <>
                    <div className="sp-summary__row">
                      <span>CGST ({tax.cgstRate}%)</span>
                      <strong>{money(tax.cgstAmount)}</strong>
                    </div>
                    <div className="sp-summary__row">
                      <span>SGST ({tax.sgstRate}%)</span>
                      <strong>{money(tax.sgstAmount)}</strong>
                    </div>
                  </>
                ) : (
                  <div className="sp-summary__row">
                    <span>IGST ({tax.igstRate}%)</span>
                    <strong>{money(tax.igstAmount)}</strong>
                  </div>
                )}
                <div className="sp-summary__row">
                  <span>Total GST ({tax.gstPercent}%)</span>
                  <strong>{money(tax.gstAmount)}</strong>
                </div>
                <div className="sp-summary__total">
                  <span>Grand Total</span>
                  <strong>{money(tax.amountPaid)}</strong>
                </div>
                <div style={{ fontSize: "0.76rem", color: "var(--sp-ink-2)", marginTop: 4 }}>
                  <strong>Total in Words:</strong> {tax.amountInWords} · <strong>Reverse Charge:</strong> No
                </div>
              </div>
            </div>

            <div className="sp-modal__foot">
              <button
                type="button"
                className="sp-btn sp-btn--ghost"
                onClick={() => setReceiptSlip(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="sp-btn sp-btn--primary"
                onClick={() => printPaymentSlip(receiptSlip)}
              >
                Print Slip
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
};

export default SubscriptionPlanList;