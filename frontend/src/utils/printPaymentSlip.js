export const DEFAULT_COMPANY_GSTIN = "03EQIPD8256B1Z5";
export const DEFAULT_SERVICE_SAC = "998314";
export const DEFAULT_GST_PERCENT = 18;

export const DEFAULT_SUPPLIER = {
  legalName: "Rigel Automation",
  brandLine: "QunicApp - a product of Rigel Automation",
  gstin: DEFAULT_COMPANY_GSTIN,
  address: "Sahibzada Ajit Singh Nagar, Mohali, Punjab - 160055, India",
  state: "Punjab",
  stateCode: "03",
  email: "support@qunicapp.com",
  phone: "+91 98729 04782",
};

const INDIAN_STATE_MAP = [
  { code: "01", name: "Jammu and Kashmir", aliases: ["jk", "j&k", "jammu & kashmir", "jammu and kashmir"] },
  { code: "02", name: "Himachal Pradesh", aliases: ["hp", "himachal pradesh"] },
  { code: "03", name: "Punjab", aliases: ["pb", "punjab"] },
  { code: "04", name: "Chandigarh", aliases: ["ch", "chandigarh"] },
  { code: "05", name: "Uttarakhand", aliases: ["uk", "ut", "uttarakhand", "uttaranchal"] },
  { code: "06", name: "Haryana", aliases: ["hr", "haryana"] },
  { code: "07", name: "Delhi", aliases: ["dl", "delhi", "new delhi", "nct of delhi"] },
  { code: "08", name: "Rajasthan", aliases: ["rj", "rajasthan"] },
  { code: "09", name: "Uttar Pradesh", aliases: ["up", "uttar pradesh"] },
  { code: "10", name: "Bihar", aliases: ["br", "bihar"] },
  { code: "11", name: "Sikkim", aliases: ["sk", "sikkim"] },
  { code: "12", name: "Arunachal Pradesh", aliases: ["ar", "arunachal pradesh"] },
  { code: "13", name: "Nagaland", aliases: ["nl", "nagaland"] },
  { code: "14", name: "Manipur", aliases: ["mn", "manipur"] },
  { code: "15", name: "Mizoram", aliases: ["mz", "mizoram"] },
  { code: "16", name: "Tripura", aliases: ["tr", "tripura"] },
  { code: "17", name: "Meghalaya", aliases: ["ml", "meghalaya"] },
  { code: "18", name: "Assam", aliases: ["as", "assam"] },
  { code: "19", name: "West Bengal", aliases: ["wb", "west bengal"] },
  { code: "20", name: "Jharkhand", aliases: ["jh", "jharkhand"] },
  { code: "21", name: "Odisha", aliases: ["od", "or", "odisha", "orissa"] },
  { code: "22", name: "Chhattisgarh", aliases: ["cg", "ct", "chhattisgarh", "chattisgarh"] },
  { code: "23", name: "Madhya Pradesh", aliases: ["mp", "madhya pradesh"] },
  { code: "24", name: "Gujarat", aliases: ["gj", "gujarat"] },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu", aliases: ["dn", "dd", "daman and diu", "dadra and nagar haveli"] },
  { code: "27", name: "Maharashtra", aliases: ["mh", "maharashtra"] },
  { code: "29", name: "Karnataka", aliases: ["ka", "karnataka"] },
  { code: "30", name: "Goa", aliases: ["ga", "goa"] },
  { code: "31", name: "Lakshadweep", aliases: ["ld", "lakshadweep"] },
  { code: "32", name: "Kerala", aliases: ["kl", "kerala"] },
  { code: "33", name: "Tamil Nadu", aliases: ["tn", "tamil nadu", "tamilnadu"] },
  { code: "34", name: "Puducherry", aliases: ["py", "puducherry", "pondicherry"] },
  { code: "35", name: "Andaman and Nicobar Islands", aliases: ["an", "andaman and nicobar", "andaman and nicobar islands"] },
  { code: "36", name: "Telangana", aliases: ["ts", "tg", "telangana"] },
  { code: "37", name: "Andhra Pradesh", aliases: ["ap", "andhra pradesh"] },
  { code: "38", name: "Ladakh", aliases: ["la", "ladakh"] },
];

export const resolveIndianState = (stateInput, gstinInput) => {
  const cleanState = String(stateInput || "").trim();
  const normState = cleanState.toLowerCase();
  if (normState) {
    const byName = INDIAN_STATE_MAP.find(
      (s) => s.name.toLowerCase() === normState || s.aliases.includes(normState)
    );
    if (byName) return { state: byName.name, stateCode: byName.code };
    const partial = INDIAN_STATE_MAP.find(
      (s) => normState.includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(normState)
    );
    if (partial) return { state: partial.name, stateCode: partial.code };
  }

  const cleanGstin = String(gstinInput || "").trim().toUpperCase();
  if (/^\d{2}/.test(cleanGstin)) {
    const code = cleanGstin.slice(0, 2);
    const byCode = INDIAN_STATE_MAP.find((s) => s.code === code);
    if (byCode) {
      return { state: cleanState || byCode.name, stateCode: byCode.code };
    }
    return { state: cleanState || "", stateCode: code };
  }

  return { state: cleanState, stateCode: "" };
};

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const twoDigitsToWords = (n) => {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
};

const intToIndianWords = (num) => {
  let n = Math.floor(Math.abs(Number(num || 0)));
  if (n === 0) return "Zero";
  const parts = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const hundred = Math.floor(n / 100);
  const rest = n % 100;

  if (crore > 0) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(" ");
};

export const amountToIndianRupeesWords = (amount) => {
  const val = round2(amount);
  const rupees = Math.floor(val);
  const paise = Math.round((val - rupees) * 100);
  if (rupees === 0 && paise === 0) {
    return "Indian Rupees Zero Only";
  }
  const rupeeWords = rupees > 0 ? `${intToIndianWords(rupees)}` : "Zero";
  if (paise > 0) {
    return `Indian Rupees ${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `Indian Rupees ${rupeeWords} Only`;
};

const round2 = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const escapeHtml = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const formatCurrency = (value) => {
  const num = round2(value);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDateOnly = (value) => {
  if (!value) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch (e) {
    return String(value);
  }
};

/**
 * Computes consistent GST (intra-state CGST+SGST vs inter-state IGST),
 * HSN/SAC, and base price breakup guaranteeing taxableAmount + totalGst === amountPaid.
 */
export const computeSlipTaxBreakup = (slip = {}) => {
  const hsnSac = slip.hsnSac || DEFAULT_SERVICE_SAC;
  const amountPaid = round2(slip.amountPaid);
  const discountAmount = round2(slip.discountAmount);
  const originalAmount = round2(slip.originalAmount > 0 ? slip.originalAmount : amountPaid);
  const ratePerMonth = round2(slip.amountPerMonth);
  const months = Number(slip.month || 0);
  const rawGstAmt = round2(slip.gstAmount);

  let gstPercent = DEFAULT_GST_PERCENT;
  if (ratePerMonth > 0 && months > 0 && rawGstAmt > 0) {
    const base = round2(ratePerMonth * months);
    if (base > 0 && Math.abs(base + rawGstAmt - originalAmount) <= 2) {
      gstPercent = round2((rawGstAmt / base) * 100);
    }
  } else if (Number(slip.gstPercent) > 0 && Number(slip.gstPercent) <= 100) {
    gstPercent = round2(slip.gstPercent);
  }

  let taxableAmount = 0;
  let gstAmount = 0;

  if (amountPaid <= 0) {
    taxableAmount = 0;
    gstAmount = 0;
  } else if (
    discountAmount <= 0 &&
    ratePerMonth > 0 &&
    months > 0 &&
    Math.abs(round2(ratePerMonth * months) + rawGstAmt - amountPaid) <= 1
  ) {
    taxableAmount = round2(ratePerMonth * months);
    gstAmount = round2(amountPaid - taxableAmount);
  } else {
    taxableAmount = round2(amountPaid / (1 + gstPercent / 100));
    gstAmount = round2(amountPaid - taxableAmount);
  }

  const supplierInputState = slip.supplier?.state || DEFAULT_SUPPLIER.state;
  const supplierInputGstin = slip.supplier?.gstin || slip.companyGstin || DEFAULT_SUPPLIER.gstin;
  const supplierResolved = resolveIndianState(supplierInputState, supplierInputGstin);
  const supplierState = supplierResolved.state || DEFAULT_SUPPLIER.state;
  const supplierStateCode = slip.supplier?.stateCode || supplierResolved.stateCode || DEFAULT_SUPPLIER.stateCode;

  const custRawState = slip.customer?.state || slip.branchState || "";
  const custRawGstin = slip.customer?.gstin || slip.customerGstin || "";
  const custResolved = resolveIndianState(custRawState, custRawGstin);
  const customerState = custResolved.state || supplierState;
  const customerStateCode = custResolved.stateCode || (custResolved.state ? "" : supplierStateCode);

  const isIntraState =
    supplierStateCode && customerStateCode
      ? supplierStateCode === customerStateCode
      : supplierState.trim().toLowerCase() === customerState.trim().toLowerCase();

  const halfRate = round2(gstPercent / 2);
  const cgstRate = isIntraState ? halfRate : 0;
  const sgstRate = isIntraState ? halfRate : 0;
  const igstRate = isIntraState ? 0 : gstPercent;
  const cgstAmount = isIntraState ? round2(gstAmount / 2) : 0;
  const sgstAmount = isIntraState ? round2(gstAmount - cgstAmount) : 0;
  const igstAmount = isIntraState ? 0 : gstAmount;

  return {
    hsnSac,
    gstPercent,
    halfRate,
    taxMode: isIntraState ? "INTRA" : "INTER",
    isIntraState,
    supplierState,
    supplierStateCode,
    customerState,
    customerStateCode,
    placeOfSupply: customerStateCode ? `${customerState} (${customerStateCode})` : customerState,
    taxableAmount,
    gstAmount,
    cgstRate,
    sgstRate,
    igstRate,
    cgstAmount,
    sgstAmount,
    igstAmount,
    amountPaid,
    discountAmount,
    originalAmount,
    ratePerMonth,
    months,
    amountInWords: amountToIndianRupeesWords(amountPaid),
  };
};

export const printPaymentSlip = (slip) => {
  if (!slip || typeof document === "undefined") return;

  const supplier = {
    ...DEFAULT_SUPPLIER,
    ...(slip.supplier || {}),
    gstin: slip.supplier?.gstin || slip.companyGstin || DEFAULT_SUPPLIER.gstin,
    email: slip.supplier?.email || slip.companyEmail || DEFAULT_SUPPLIER.email,
  };
  const tax = computeSlipTaxBreakup({ ...slip, supplier });

  const customerName = slip.customer?.name || slip.ownerName || "Business Owner";
  const customerBranch = slip.customer?.branchName || slip.branchName || "";
  const customerEmail = slip.customer?.email || slip.ownerEmail || "";
  const customerMobile = slip.customer?.mobile || slip.ownerMobile || "";
  const customerAddress = [
    slip.customer?.address,
    slip.customer?.city,
    slip.customer?.pincode ? `- ${slip.customer.pincode}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  const rawCustGstin = String(slip.customer?.gstin || slip.customerGstin || "").trim();
  const customerGstinDisplay = rawCustGstin || "Unregistered";

  const invoiceNo = String(slip.invoiceNumber || slip.receiptNo || slip.paymentId || `RA-${Date.now()}`).trim();
  const invoiceDateStr = formatDateOnly(slip.invoiceDate || slip.paidAt);
  const paymentRef = slip.paymentId || "-";
  const orderRef = slip.orderId || "-";
  const hasDiscount = tax.discountAmount > 0;
  const showSubscriptionRate = tax.ratePerMonth > 0 && tax.months > 0;
  const durationDisplay =
    slip.durationText || (tax.months > 0 ? `${tax.months} ${tax.months === 1 ? "month" : "months"}` : "-");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(invoiceNo)}</title>
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .invoice-page {
      width: 210mm;
      min-height: 296mm;
      padding: 12mm;
      margin: 0 auto;
      background: #ffffff;
    }
    .invoice-box {
      border: 1.5px solid #334155;
      border-radius: 6px;
      overflow: hidden;
      background: #ffffff;
    }
    .inv-head {
      background: #0f172a !important;
      color: #ffffff !important;
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .sup-name {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: #ffffff !important;
      line-height: 1.15;
    }
    .brand-line {
      font-size: 11.5px;
      font-weight: 600;
      color: #93c5fd !important;
      margin-top: 2px;
    }
    .sup-meta {
      margin-top: 6px;
      font-size: 10.5px;
      color: #e2e8f0 !important;
      line-height: 1.45;
    }
    .sup-gstin {
      display: inline-block;
      margin-top: 5px;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(16, 185, 129, 0.22) !important;
      border: 1px solid #34d399;
      color: #d1fae5 !important;
      font-family: monospace;
      font-size: 11px;
      font-weight: 700;
    }
    .inv-right {
      text-align: right;
      min-width: 225px;
    }
    .inv-title {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #ffffff !important;
    }
    .paid-pill {
      display: inline-block;
      margin-top: 5px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #059669 !important;
      border: 1px solid #6ee7b7;
      color: #ffffff !important;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.4px;
    }
    .meta-table {
      margin-top: 8px;
      width: 100%;
      border-collapse: collapse;
    }
    .meta-table td {
      padding: 2px 0;
      border: 0;
      font-size: 10.5px;
      color: #e2e8f0 !important;
      text-align: right;
    }
    .meta-table td.lbl {
      color: #cbd5e1 !important;
      padding-right: 8px;
    }
    .meta-table td.val {
      font-family: monospace;
      font-weight: 700;
      color: #ffffff !important;
    }
    .parties {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      border-bottom: 1px solid #cbd5e1;
      background: #f8fafc !important;
    }
    .party-cell {
      padding: 11px 16px;
    }
    .party-cell + .party-cell {
      border-left: 1px solid #cbd5e1;
    }
    .sec-lbl {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #1e40af;
      margin-bottom: 4px;
    }
    .cust-name {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
    }
    .cust-line {
      font-size: 10.8px;
      color: #334155;
      margin-top: 2px;
      word-break: break-word;
    }
    .mono { font-family: monospace; }
    .items-section {
      padding: 12px 16px;
    }
    table.items {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #cbd5e1;
    }
    table.items th {
      background: #f1f5f9 !important;
      color: #1e293b;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 7px 7px;
      border-bottom: 1.5px solid #94a3b8;
      border-right: 1px solid #e2e8f0;
      text-align: left;
      white-space: nowrap;
    }
    table.items td {
      padding: 9px 7px;
      font-size: 11px;
      border-bottom: 1px solid #e2e8f0;
      border-right: 1px solid #e2e8f0;
      vertical-align: top;
      color: #0f172a;
    }
    table.items th:last-child, table.items td:last-child { border-right: 0; }
    .num { text-align: right !important; white-space: nowrap; }
    .ctr { text-align: center !important; white-space: nowrap; }
    .totals-wrap {
      display: flex;
      justify-content: flex-end;
      margin-top: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .totals-box {
      width: 100%;
      max-width: 340px;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      background: #f8fafc !important;
      padding: 9px 12px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .tot-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
      font-size: 11px;
      color: #334155;
    }
    .tot-row strong { color: #0f172a; }
    .tot-row.discount strong { color: #0f766e; }
    .tot-row.sub-sep { border-top: 1px dashed #cbd5e1; margin-top: 3px; padding-top: 4px; }
    .tot-grand {
      display: flex;
      justify-content: space-between;
      margin-top: 6px;
      padding-top: 7px;
      border-top: 2px solid #0f172a;
      font-size: 13.5px;
      font-weight: 800;
      color: #0f172a;
    }
    .footer-block {
      border-top: 1px solid #cbd5e1;
      padding: 11px 16px;
      background: #ffffff;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .words-box {
      padding: 6px 10px;
      background: #f1f5f9 !important;
      border-left: 3px solid #0f172a;
      font-size: 10.8px;
      color: #0f172a;
      margin-bottom: 8px;
    }
    .foot-meta {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 10.5px;
      color: #1e293b;
      margin-bottom: 6px;
    }
    .decl {
      font-size: 9.8px;
      color: #475569;
      line-height: 1.45;
      border-top: 1px dashed #cbd5e1;
      padding-top: 6px;
    }
    .comp-gen {
      margin-top: 6px;
      text-align: center;
      font-size: 10px;
      font-weight: 600;
      color: #334155;
    }
    @media print {
      html, body { width: 210mm; height: 297mm; }
      .invoice-page { width: 210mm; min-height: auto; padding: 12mm; }
    }
  </style>
</head>
<body>
  <div class="invoice-page">
    <div class="invoice-box">
      <div class="inv-head">
        <div>
          <div class="sup-name">${escapeHtml(supplier.legalName)}</div>
          <div class="brand-line">${escapeHtml(supplier.brandLine)}</div>
          <div class="sup-meta">
            <div>${escapeHtml(supplier.address)}</div>
            <div>State: ${escapeHtml(tax.supplierState)} (State Code: ${escapeHtml(tax.supplierStateCode)})</div>
            <div>Email: ${escapeHtml(supplier.email)} &middot; Phone: ${escapeHtml(supplier.phone)}</div>
          </div>
          <div class="sup-gstin">GSTIN: ${escapeHtml(supplier.gstin)}</div>
        </div>
        <div class="inv-right">
          <div class="inv-title">TAX INVOICE</div>
          <div class="paid-pill">Payment status: ${escapeHtml(slip.status || "PAID")}</div>
          <table class="meta-table">
            <tr>
              <td class="lbl">Invoice No:</td>
              <td class="val">${escapeHtml(invoiceNo)}</td>
            </tr>
            <tr>
              <td class="lbl">Invoice Date:</td>
              <td class="val">${escapeHtml(invoiceDateStr)}</td>
            </tr>
            <tr>
              <td class="lbl">Payment Ref:</td>
              <td class="val">${escapeHtml(paymentRef)}</td>
            </tr>
            <tr>
              <td class="lbl">Order Ref:</td>
              <td class="val">${escapeHtml(orderRef)}</td>
            </tr>
          </table>
        </div>
      </div>

      <div class="parties">
        <div class="party-cell">
          <div class="sec-lbl">Billed to</div>
          <div class="cust-name">${escapeHtml(customerName)}${customerBranch ? ` — ${escapeHtml(customerBranch)}` : ""}</div>
          ${slip.branchCode ? `<div class="cust-line">Branch Code: <span class="mono">${escapeHtml(slip.branchCode)}</span></div>` : ""}
          ${customerAddress ? `<div class="cust-line">${escapeHtml(customerAddress)}</div>` : ""}
          <div class="cust-line">
            State: ${escapeHtml(tax.customerState)}${tax.customerStateCode ? ` (State Code: ${escapeHtml(tax.customerStateCode)})` : ""}
          </div>
          <div class="cust-line">
            ${customerEmail ? `Email: ${escapeHtml(customerEmail)}` : ""}
            ${customerEmail && customerMobile ? " &middot; " : ""}
            ${customerMobile ? `Mobile: ${escapeHtml(customerMobile)}` : ""}
          </div>
          <div class="cust-line">
            Customer GSTIN: <strong class="mono">${escapeHtml(customerGstinDisplay)}</strong>
          </div>
        </div>
        <div class="party-cell">
          <div class="sec-lbl">Supply &amp; Tax Summary</div>
          <div class="cust-line"><strong>Place of Supply:</strong> ${escapeHtml(tax.placeOfSupply)}</div>
          <div class="cust-line"><strong>Category:</strong> ${escapeHtml(slip.type || "Software Subscription")}</div>
          <div class="cust-line">
            <strong>Tax Type:</strong> ${tax.isIntraState ? `Intra-State (CGST ${tax.cgstRate}% + SGST ${tax.sgstRate}%)` : `Inter-State (IGST ${tax.igstRate}%)`}
          </div>
          <div class="cust-line"><strong>HSN / SAC:</strong> <span class="mono">${escapeHtml(tax.hsnSac)}</span></div>
        </div>
      </div>

      <div class="items-section">
        <table class="items">
          <thead>
            <tr>
              <th class="ctr" style="width:28px;">#</th>
              <th>Item / Plan Description</th>
              <th>Plan / Code</th>
              <th>Duration</th>
              <th>HSN/SAC</th>
              <th class="num">Taxable Value</th>
              <th class="num">GST Rate</th>
              <th class="num">GST Amount</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="ctr">1</td>
              <td>
                <strong>${escapeHtml(slip.title || "Subscription Plan")}</strong>
                ${showSubscriptionRate ? `<div style="font-size:10px;color:#475569;margin-top:2px;">Rate: ${escapeHtml(formatCurrency(tax.ratePerMonth))}/month</div>` : ""}
                ${slip.description ? `<div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(slip.description)}</div>` : ""}
                ${slip.validityText ? `<div style="font-size:10px;color:#475569;margin-top:2px;">Validity: ${escapeHtml(slip.validityText)}</div>` : ""}
              </td>
              <td class="mono">${escapeHtml(slip.code || "-")}</td>
              <td>${escapeHtml(durationDisplay)}</td>
              <td class="mono">${escapeHtml(tax.hsnSac)}</td>
              <td class="num">${escapeHtml(formatCurrency(tax.taxableAmount))}</td>
              <td class="num">${escapeHtml(tax.gstPercent)}%</td>
              <td class="num">${escapeHtml(formatCurrency(tax.gstAmount))}</td>
              <td class="num"><strong>${escapeHtml(formatCurrency(tax.amountPaid))}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="totals-wrap">
          <div class="totals-box">
            ${showSubscriptionRate ? `
              <div class="tot-row">
                <span>Plan Rate (${escapeHtml(formatCurrency(tax.ratePerMonth))} &times; ${escapeHtml(durationDisplay)})</span>
                <strong>${escapeHtml(formatCurrency(round2(tax.ratePerMonth * tax.months)))}</strong>
              </div>
            ` : ""}
            ${hasDiscount ? `
              <div class="tot-row">
                <span>Original Invoice Total</span>
                <strong>${escapeHtml(formatCurrency(tax.originalAmount))}</strong>
              </div>
              <div class="tot-row discount">
                <span>Coupon Discount${slip.couponCode ? ` (${escapeHtml(slip.couponCode)})` : ""}</span>
                <strong>-${escapeHtml(formatCurrency(tax.discountAmount))}</strong>
              </div>
            ` : ""}
            <div class="tot-row ${showSubscriptionRate || hasDiscount ? "sub-sep" : ""}">
              <span>Taxable Value</span>
              <strong>${escapeHtml(formatCurrency(tax.taxableAmount))}</strong>
            </div>
            ${tax.isIntraState ? `
              <div class="tot-row">
                <span>CGST (${escapeHtml(tax.cgstRate)}%)</span>
                <strong>${escapeHtml(formatCurrency(tax.cgstAmount))}</strong>
              </div>
              <div class="tot-row">
                <span>SGST (${escapeHtml(tax.sgstRate)}%)</span>
                <strong>${escapeHtml(formatCurrency(tax.sgstAmount))}</strong>
              </div>
            ` : `
              <div class="tot-row">
                <span>IGST (${escapeHtml(tax.igstRate)}%)</span>
                <strong>${escapeHtml(formatCurrency(tax.igstAmount))}</strong>
              </div>
            `}
            <div class="tot-row sub-sep">
              <span>Total GST (${escapeHtml(tax.gstPercent)}%)</span>
              <strong>${escapeHtml(formatCurrency(tax.gstAmount))}</strong>
            </div>
            <div class="tot-grand">
              <span>Grand Total</span>
              <span>${escapeHtml(formatCurrency(tax.amountPaid))}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="footer-block">
        <div class="words-box">
          <strong>Total in Words:</strong> ${escapeHtml(tax.amountInWords)}
        </div>
        <div class="foot-meta">
          <span><strong>Reverse Charge:</strong> No</span>
          <span><strong>Place of Supply:</strong> ${escapeHtml(tax.placeOfSupply)}</span>
        </div>
        <div class="decl">
          <strong>Declaration / Terms:</strong> We declare that this invoice shows the actual price of the services described and that all particulars are true and correct. All disputes are subject to Mohali (Punjab) jurisdiction only.
        </div>
        <div class="comp-gen">
          This is a computer generated invoice and does not require a signature
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const previousTitle = document.title;
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const cleanup = () => {
    try {
      document.title = previousTitle;
    } catch (e) {}
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 500);
  };

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      cleanup();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        document.title = invoiceNo;
        const win = iframe.contentWindow;
        if (win) {
          win.onafterprint = cleanup;
          win.focus();
          win.print();
        }
      } catch (e) {
        console.error("Error triggering slip print:", e);
      }
      setTimeout(cleanup, 60000);
    }, 180);
  } catch (err) {
    console.error("Failed to build printable payment slip:", err);
    cleanup();
  }
};
