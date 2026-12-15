export const DEFAULT_COMPANY_GSTIN = "03EQIPD8256B1Z5";
export const DEFAULT_SERVICE_SAC = "998314";
export const DEFAULT_GST_PERCENT = 18;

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

const formatDateTime = (value) => {
  if (!value) return new Date().toLocaleString("en-IN");
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return String(value);
  }
};

/**
 * Computes consistent GST, HSN/SAC, CGST/SGST and base price breakup
 * for both Subscription Plans and Custom Service Offers, guaranteeing
 * taxableAmount + cgstAmount + sgstAmount === amountPaid.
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

  const halfRate = round2(gstPercent / 2);
  const cgstAmount = round2(gstAmount / 2);
  const sgstAmount = round2(gstAmount - cgstAmount);

  const originalBaseAmount =
    ratePerMonth > 0 && months > 0 && rawGstAmt > 0 && Math.abs(round2(ratePerMonth * months) + rawGstAmt - originalAmount) <= 2
      ? round2(ratePerMonth * months)
      : round2(originalAmount / (1 + gstPercent / 100));
  const originalGstAmount = round2(originalAmount - originalBaseAmount);

  return {
    hsnSac,
    gstPercent,
    halfRate,
    taxableAmount,
    gstAmount,
    cgstAmount,
    sgstAmount,
    amountPaid,
    discountAmount,
    originalAmount,
    originalBaseAmount,
    originalGstAmount,
    ratePerMonth,
    months,
  };
};

export const printPaymentSlip = (slip) => {
  if (!slip || typeof document === "undefined") return;

  const companyName = slip.companyName || "QunicApp";
  const companyGstin = slip.companyGstin || DEFAULT_COMPANY_GSTIN;
  const companyEmail = slip.companyEmail || "superadmin@qunicapp.com";
  const receiptNo = slip.receiptNo || slip.paymentId || slip.code || `QUN-${Date.now()}`;
  const paidDateStr = formatDateTime(slip.paidAt);

  const tax = computeSlipTaxBreakup(slip);
  const hasDiscount = tax.discountAmount > 0;
  const showSubscriptionRate = tax.ratePerMonth > 0 && tax.months > 0;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Payment Slip - ${escapeHtml(receiptNo)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #12263a;
      background: #ffffff;
      padding: 20px;
      line-height: 1.45;
    }
    .slip {
      max-width: 780px;
      margin: 0 auto;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
    }
    .slip-head {
      background: #0f172a;
      color: #ffffff;
      padding: 18px 22px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: 0.4px; }
    .brand-sub { font-size: 12px; color: #cbd5e1; margin-top: 3px; }
    .gstin-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 10px;
      background: rgba(16, 185, 129, 0.18);
      border: 1px solid rgba(52, 211, 153, 0.45);
      border-radius: 6px;
      font-family: monospace;
      font-size: 12.5px;
      font-weight: 700;
      color: #a7f3d0;
    }
    .doc-title { text-align: right; }
    .doc-title h1 { font-size: 15px; font-weight: 700; letter-spacing: 0.6px; }
    .paid-badge {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #10b981;
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.6px;
    }
    .section { padding: 16px 22px; border-bottom: 1px solid #e2e8f0; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px 24px;
    }
    .label { font-size: 10.5px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.4px; }
    .value { font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 2px; word-break: break-word; }
    .mono { font-family: monospace; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    th {
      text-align: left;
      padding: 9px 10px;
      background: #f8fafc;
      border-bottom: 1.5px solid #cbd5e1;
      font-size: 11px;
      text-transform: uppercase;
      color: #475569;
      white-space: nowrap;
    }
    td {
      padding: 11px 10px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 12.5px;
      vertical-align: top;
    }
    .num { text-align: right; white-space: nowrap; }
    .breakup-wrap {
      display: flex;
      justify-content: flex-end;
      margin-top: 14px;
    }
    .totals { width: 100%; max-width: 360px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; }
    .totals-title { font-size: 11px; text-transform: uppercase; color: #475569; font-weight: 700; letter-spacing: 0.4px; margin-bottom: 6px; padding-bottom: 5px; border-bottom: 1px solid #e2e8f0; }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 12.5px;
      color: #475569;
    }
    .totals-row strong { color: #0f172a; }
    .totals-row.discount strong { color: #0f766e; }
    .totals-sub { border-top: 1px dashed #cbd5e1; margin-top: 4px; padding-top: 5px; }
    .totals-final {
      display: flex;
      justify-content: space-between;
      margin-top: 8px;
      padding-top: 9px;
      border-top: 2px solid #0f172a;
      font-size: 15.5px;
      font-weight: 800;
      color: #0f172a;
    }
    .slip-foot {
      padding: 12px 22px;
      background: #f8fafc;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    @media print {
      body { padding: 0; }
      .slip { border: 1px solid #94a3b8; max-width: 100%; }
      .slip-head { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .paid-badge { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .totals { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="slip">
    <div class="slip-head">
      <div>
        <div class="brand">${escapeHtml(companyName)}</div>
        <div class="brand-sub">Business Cloud &amp; Billing Portal &middot; ${escapeHtml(companyEmail)}</div>
        <div class="gstin-pill">GSTIN: ${escapeHtml(companyGstin)}</div>
      </div>
      <div class="doc-title">
        <h1>TAX INVOICE / PAYMENT RECEIPT</h1>
        <div class="brand-sub">Receipt #: ${escapeHtml(receiptNo)}</div>
        <div class="paid-badge">${escapeHtml(slip.status || "PAID")}</div>
      </div>
    </div>

    <div class="section">
      <div class="grid-2">
        <div>
          <div class="label">Billed To (Owner)</div>
          <div class="value">${escapeHtml(slip.ownerName || "Business Owner")}</div>
          ${slip.ownerEmail ? `<div style="font-size:12px;color:#475569;">${escapeHtml(slip.ownerEmail)}</div>` : ""}
        </div>
        <div>
          <div class="label">Branch Details</div>
          <div class="value">${escapeHtml(slip.branchCode || "-")}${slip.branchName ? ` — ${escapeHtml(slip.branchName)}` : ""}</div>
          <div style="font-size:12px;color:#475569;">Category: ${escapeHtml(slip.type || "Payment")}</div>
        </div>
        <div>
          <div class="label">Payment ID / Transaction Ref</div>
          <div class="value mono">${escapeHtml(slip.paymentId || "-")}</div>
        </div>
        <div>
          <div class="label">Order ID &amp; Date</div>
          <div class="value mono" style="font-size:12px;">${escapeHtml(slip.orderId || "-")}</div>
          <div style="font-size:12px;color:#475569;">Paid on: ${escapeHtml(paidDateStr)}</div>
        </div>
      </div>
    </div>

    <div class="section">
      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>HSN / SAC</th>
            <th class="num">Taxable Amt</th>
            <th class="num">GST %</th>
            <th class="num">GST Amt</th>
            <th class="num">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>${escapeHtml(slip.title || "Payment")}</strong>
              <div style="font-size:11.5px;color:#475569;margin-top:2px;">Code: <span class="mono">${escapeHtml(slip.code || "-")}</span>${slip.durationText ? ` &middot; ${escapeHtml(slip.durationText)}` : ""}</div>
              ${showSubscriptionRate ? `<div style="font-size:11.5px;color:#475569;">Rate: ${escapeHtml(formatCurrency(tax.ratePerMonth))}/mo &times; ${escapeHtml(tax.months)} mo</div>` : ""}
              ${slip.description ? `<div style="font-size:11.5px;color:#64748b;margin-top:2px;">${escapeHtml(slip.description)}</div>` : ""}
              ${slip.validityText ? `<div style="font-size:11.5px;color:#475569;margin-top:2px;">Validity: ${escapeHtml(slip.validityText)}</div>` : ""}
            </td>
            <td class="mono">${escapeHtml(tax.hsnSac)}</td>
            <td class="num">${escapeHtml(formatCurrency(tax.taxableAmount))}</td>
            <td class="num">${escapeHtml(tax.gstPercent)}%</td>
            <td class="num">${escapeHtml(formatCurrency(tax.gstAmount))}</td>
            <td class="num"><strong>${escapeHtml(formatCurrency(tax.amountPaid))}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="breakup-wrap">
        <div class="totals">
          <div class="totals-title">Price &amp; GST Breakup (HSN/SAC: ${escapeHtml(tax.hsnSac)})</div>
          ${showSubscriptionRate ? `
            <div class="totals-row">
              <span>Plan Rate (${escapeHtml(formatCurrency(tax.ratePerMonth))} &times; ${escapeHtml(tax.months)} mo)</span>
              <strong>${escapeHtml(formatCurrency(round2(tax.ratePerMonth * tax.months)))}</strong>
            </div>
          ` : ""}
          ${hasDiscount ? `
            <div class="totals-row">
              <span>Original Price (Incl. GST)</span>
              <strong>${escapeHtml(formatCurrency(tax.originalAmount))}</strong>
            </div>
            <div class="totals-row discount">
              <span>Coupon Discount${slip.couponCode ? ` (${escapeHtml(slip.couponCode)})` : ""}</span>
              <strong>-${escapeHtml(formatCurrency(tax.discountAmount))}</strong>
            </div>
          ` : ""}
          <div class="totals-row ${showSubscriptionRate || hasDiscount ? "totals-sub" : ""}">
            <span>Taxable Value (Base Price)</span>
            <strong>${escapeHtml(formatCurrency(tax.taxableAmount))}</strong>
          </div>
          <div class="totals-row">
            <span>CGST (${escapeHtml(tax.halfRate)}%)</span>
            <strong>${escapeHtml(formatCurrency(tax.cgstAmount))}</strong>
          </div>
          <div class="totals-row">
            <span>SGST (${escapeHtml(tax.halfRate)}%)</span>
            <strong>${escapeHtml(formatCurrency(tax.sgstAmount))}</strong>
          </div>
          <div class="totals-row totals-sub">
            <span>Total GST (${escapeHtml(tax.gstPercent)}%)</span>
            <strong>${escapeHtml(formatCurrency(tax.gstAmount))}</strong>
          </div>
          <div class="totals-final">
            <span>Total Amount Paid</span>
            <span>${escapeHtml(formatCurrency(tax.amountPaid))}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="slip-foot">
      <span>Computer-generated tax invoice. HSN/SAC: ${escapeHtml(tax.hsnSac)} &middot; Inclusive of ${escapeHtml(tax.gstPercent)}% GST (CGST ${escapeHtml(tax.halfRate)}% + SGST ${escapeHtml(tax.halfRate)}%).</span>
      <span>Issued by ${escapeHtml(companyName)} &middot; GSTIN: ${escapeHtml(companyGstin)}</span>
    </div>
  </div>
</body>
</html>`;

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
