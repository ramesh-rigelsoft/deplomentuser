import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { DEFAULT_COMPANY_GSTIN, DEFAULT_SERVICE_SAC, DEFAULT_GST_PERCENT } from "../utils/printPaymentSlip";

const round2 = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const formatINR = (val) =>
  "Rs. " +
  round2(val).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDateTime = (dateStr) => {
  if (!dateStr) return new Date().toLocaleString("en-IN");
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(dateStr);
  }
};

const escapeHtml = (str) =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const resolveItemHsnSac = (item = {}) => {
  if (item.hsnCode || item.hsnSac) return String(item.hsnCode || item.hsnSac);
  const type = String(item.productType || "").toUpperCase();
  const name = String(item.productName || "").toLowerCase();
  if (type === "PRINTER" || name.includes("printer")) return "8443";
  if (name.includes("scanner")) return "8471";
  return DEFAULT_SERVICE_SAC;
};

const computeItemBreakup = (item = {}) => {
  const qty = Number(item.quantity || 1);
  const unitPrice = round2(item.unitPrice);
  const lineDiscount = round2(item.discountAmount);
  const gstPercent = Number(item.gstPercent) > 0 ? round2(item.gstPercent) : DEFAULT_GST_PERCENT;
  const taxableAmount = round2(Math.max(0, unitPrice * qty - lineDiscount));
  const gstAmount = round2(
    item.taxAmount !== undefined && item.taxAmount !== null
      ? item.taxAmount
      : (taxableAmount * gstPercent) / 100
  );
  const totalPrice = round2(
    item.totalPrice !== undefined && item.totalPrice !== null ? item.totalPrice : taxableAmount + gstAmount
  );
  return {
    hsnSac: resolveItemHsnSac(item),
    qty,
    unitPrice,
    taxableAmount,
    gstPercent,
    gstAmount,
    totalPrice,
  };
};

const computeOrderTaxTotals = (order = {}) => {
  const items = Array.isArray(order.items) ? order.items : [];
  const computedSub = items.reduce((s, it) => s + round2(it.unitPrice) * Number(it.quantity || 1), 0);
  const subtotal = round2(order.subtotal !== undefined && order.subtotal !== null ? order.subtotal : computedSub);
  const discount = round2(order.discount || 0);
  const taxableValue = round2(Math.max(0, subtotal - discount));
  const computedGst = items.reduce((s, it) => s + computeItemBreakup(it).gstAmount, 0);
  const totalGst = round2(order.tax !== undefined && order.tax !== null ? order.tax : computedGst);
  const firstPct = items.length > 0 && Number(items[0].gstPercent) > 0 ? round2(items[0].gstPercent) : null;
  const derivedPct = taxableValue > 0 && totalGst > 0 ? round2((totalGst / taxableValue) * 100) : DEFAULT_GST_PERCENT;
  const effectiveGstPct = firstPct || derivedPct || DEFAULT_GST_PERCENT;
  const halfGstPct = round2(effectiveGstPct / 2);
  const cgst = round2(totalGst / 2);
  const sgst = round2(totalGst - cgst);
  const deliveryCharge = round2(order.deliveryCharge || 0);
  const totalAmount = round2(
    order.totalAmount !== undefined && order.totalAmount !== null
      ? order.totalAmount
      : taxableValue + totalGst + deliveryCharge
  );
  return {
    companyGstin: order.companyGstin || DEFAULT_COMPANY_GSTIN,
    subtotal,
    discount,
    taxableValue,
    totalGst,
    effectiveGstPct,
    halfGstPct,
    cgst,
    sgst,
    deliveryCharge,
    totalAmount,
  };
};

export const buildOrderSlipHtml = (order) => {
  if (!order) return "";
  const addressLine = [order.address, order.city, order.state, order.pincode]
    .filter(Boolean)
    .join(", ");
  const totals = computeOrderTaxTotals(order);

  const rowsHtml = (order.items || [])
    .map((item, idx) => {
      const variant = [
        item.platform && item.platform !== "NONE" ? item.platform : "",
        item.brand || "",
        item.model || "",
        item.configuration || "",
      ]
        .filter(Boolean)
        .join(" • ");
      const b = computeItemBreakup(item);

      return `
        <tr>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${idx + 1}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:600;color:#0f172a;">${escapeHtml(item.productName)}</div>
            ${variant ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(variant)}</div>` : ""}
          </td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(b.hsnSac)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;">${b.qty}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.unitPrice)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.taxableAmount)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${b.gstPercent}%</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.gstAmount)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;white-space:nowrap;">${formatINR(b.totalPrice)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>QunicApp Tax Invoice - ${escapeHtml(order.orderNumber)}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 20px; color: #0f172a; background: #ffffff; }
          .slip { max-width: 820px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
          .slip-head { background: #0f172a; color: #ffffff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
          .slip-head h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; }
          .slip-head small { color: #93c5fd; display: block; margin-top: 2px; font-size: 12px; }
          .gstin-pill { display: inline-block; margin-top: 7px; padding: 3px 9px; background: rgba(16,185,129,0.18); border: 1px solid rgba(52,211,153,0.45); border-radius: 6px; font-family: monospace; font-size: 12px; font-weight: 700; color: #a7f3d0; }
          .badge { background: #16a34a; color: #fff; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; display: inline-block; }
          .meta-grid { display: flex; justify-content: space-between; gap: 16px; padding: 16px 22px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 12.5px; }
          .meta-grid > div { flex: 1; }
          .meta-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #2563eb; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #f1f5f9; padding: 9px 8px; text-align: left; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; white-space: nowrap; }
          .totals { padding: 16px 22px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
          .tot-box { margin-left: auto; max-width: 360px; }
          .tot-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid #cbd5e1; }
          .tot-row { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 5px; font-size: 12.5px; }
          .tot-row.grand { font-size: 16px; font-weight: 800; color: #0f172a; border-top: 2px solid #0f172a; padding-top: 8px; margin-top: 8px; }
          .tot-label { color: #475569; }
          .tot-val { font-weight: 600; white-space: nowrap; }
          .slip-foot { padding: 12px 22px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; }
          @media print {
            body { padding: 0; }
            .slip { border: none; max-width: 100%; }
            .slip-head { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="slip">
          <div class="slip-head">
            <div>
              <h1>QunicApp</h1>
              <small>Tax Invoice &amp; Order Payment Slip</small>
              <div class="gstin-pill">Supplier GSTIN: ${escapeHtml(totals.companyGstin)}</div>
            </div>
            <div style="text-align:right;">
              <div class="badge">${escapeHtml(order.orderStatus || "CONFIRMED")}</div>
              <div style="font-size:12px;margin-top:6px;color:#cbd5e1;">${formatDateTime(order.createdAt || order.orderDate)}</div>
            </div>
          </div>

          <div class="meta-grid">
            <div>
              <div class="meta-title">Customer &amp; Billing Details</div>
              <div><strong>${escapeHtml(order.customerName)}</strong>${order.companyName ? ` (${escapeHtml(order.companyName)})` : ""}</div>
              <div>Mobile: ${escapeHtml(order.mobile)}${order.whatsapp && order.whatsapp !== order.mobile ? ` | WA: ${escapeHtml(order.whatsapp)}` : ""}</div>
              ${order.email ? `<div>Email: ${escapeHtml(order.email)}</div>` : ""}
              ${addressLine ? `<div>Address: ${escapeHtml(addressLine)}</div>` : ""}
              ${order.gstNumber ? `<div>Buyer GSTIN: ${escapeHtml(order.gstNumber)}</div>` : ""}
            </div>
            <div style="text-align:right;">
              <div class="meta-title">Order &amp; Payment Info</div>
              <div>Order No: <strong>${escapeHtml(order.orderNumber)}</strong></div>
              <div>Payment ID: <strong>${escapeHtml(order.paymentId || "-")}</strong></div>
              <div>Payment Status: <strong>${escapeHtml(order.paymentStatus || "SUCCESS")}</strong></div>
              <div>Order Type: ${escapeHtml(order.orderType || "-")}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align:center;width:34px;">#</th>
                <th>Product / Software</th>
                <th>HSN/SAC</th>
                <th style="text-align:center;width:44px;">Qty</th>
                <th style="text-align:right;">Rate</th>
                <th style="text-align:right;">Taxable</th>
                <th style="text-align:right;">GST %</th>
                <th style="text-align:right;">GST Amt</th>
                <th style="text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div class="tot-box">
              <div class="tot-title">Price &amp; GST Breakup</div>
              <div class="tot-row"><span class="tot-label">Subtotal (Base Price):</span><span class="tot-val">${formatINR(totals.subtotal)}</span></div>
              <div class="tot-row"><span class="tot-label">Discount:</span><span class="tot-val" style="color:#16a34a;">- ${formatINR(totals.discount)}</span></div>
              <div class="tot-row"><span class="tot-label">Taxable Value:</span><span class="tot-val">${formatINR(totals.taxableValue)}</span></div>
              <div class="tot-row"><span class="tot-label">CGST (${totals.halfGstPct}%):</span><span class="tot-val">${formatINR(totals.cgst)}</span></div>
              <div class="tot-row"><span class="tot-label">SGST (${totals.halfGstPct}%):</span><span class="tot-val">${formatINR(totals.sgst)}</span></div>
              <div class="tot-row"><span class="tot-label">Total GST (${totals.effectiveGstPct}%):</span><span class="tot-val">${formatINR(totals.totalGst)}</span></div>
              <div class="tot-row"><span class="tot-label">Delivery Charges:</span><span class="tot-val">${formatINR(totals.deliveryCharge)}</span></div>
              <div class="tot-row grand"><span class="tot-label" style="color:#0f172a;">TOTAL PAID:</span><span class="tot-val" style="color:#2563eb;">${formatINR(totals.totalAmount)}</span></div>
            </div>
          </div>

          <div class="slip-foot">
            This is a computer-generated Tax Invoice / Payment Slip from QunicApp (GSTIN: ${escapeHtml(totals.companyGstin)}). Thank you for your business!
          </div>
        </div>
      </body>
    </html>
  `;
};

export const printOrderSlip = (order) => {
  if (!order) return;
  const html = buildOrderSlipHtml(order);

  try {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch {
        window.print();
      }
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  } catch {
    window.print();
  }
};

export const downloadOrderSlipPdf = (order) => {
  if (!order) return;
  const totals = computeOrderTaxTotals(order);
  const doc = new jsPDF("p", "mm", "a4");

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("QunicApp", 14, 13);
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");
  doc.text("Tax Invoice & Order Payment Slip", 14, 20);
  doc.setFont("helvetica", "bold");
  doc.text(`Supplier GSTIN: ${totals.companyGstin}`, 14, 27);

  doc.text(`Order: ${order.orderNumber || "-"}`, 196, 13, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(`Date: ${formatDateTime(order.createdAt || order.orderDate)}`, 196, 20, { align: "right" });
  doc.text(`Status: ${order.orderStatus || "CONFIRMED"}`, 196, 27, { align: "right" });

  // Customer & Payment Info
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Customer Details:", 14, 43);
  doc.text("Payment Info:", 120, 43);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  let yLeft = 49;
  doc.text(`${order.customerName || "-"}${order.companyName ? ` (${order.companyName})` : ""}`, 14, yLeft);
  yLeft += 5;
  doc.text(`Mobile: ${order.mobile || "-"}`, 14, yLeft);
  yLeft += 5;
  if (order.email) {
    doc.text(`Email: ${order.email}`, 14, yLeft);
    yLeft += 5;
  }
  const addr = [order.address, order.city, order.state, order.pincode].filter(Boolean).join(", ");
  if (addr) {
    const lines = doc.splitTextToSize(`Address: ${addr}`, 95);
    doc.text(lines, 14, yLeft);
    yLeft += lines.length * 4.5;
  }
  if (order.gstNumber) {
    doc.text(`Buyer GSTIN: ${order.gstNumber}`, 14, yLeft);
    yLeft += 5;
  }

  let yRight = 49;
  doc.text(`Payment ID: ${order.paymentId || "-"}`, 120, yRight);
  yRight += 5;
  doc.text(`Payment Status: ${order.paymentStatus || "SUCCESS"}`, 120, yRight);
  yRight += 5;
  doc.text(`Order Status: ${order.orderStatus || "-"}`, 120, yRight);
  yRight += 5;
  doc.text(`Order Type: ${order.orderType || "-"}`, 120, yRight);

  const tableStartY = Math.max(yLeft, yRight) + 6;
  const bodyRows = (order.items || []).map((item, idx) => {
    const details = [
      item.platform && item.platform !== "NONE" ? item.platform : "",
      item.brand || "",
      item.model || "",
      item.configuration || "",
    ]
      .filter(Boolean)
      .join(" | ");
    const b = computeItemBreakup(item);
    return [
      idx + 1,
      details ? `${item.productName}\n(${details})` : item.productName,
      b.hsnSac,
      b.qty,
      formatINR(b.unitPrice),
      formatINR(b.taxableAmount),
      `${b.gstPercent}%`,
      formatINR(b.gstAmount),
      formatINR(b.totalPrice),
    ];
  });

  // Total column width = 8 + 46 + 18 + 10 + 22 + 24 + 14 + 18 + 22 = 182mm (fits 210mm A4 - 28mm margins)
  autoTable(doc, {
    startY: tableStartY,
    head: [["#", "Product / Service", "HSN/SAC", "Qty", "Rate", "Taxable", "GST %", "GST Amt", "Total"]],
    body: bodyRows,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { halign: "center", cellWidth: 8 },
      1: { cellWidth: 46 },
      2: { halign: "center", cellWidth: 18 },
      3: { halign: "center", cellWidth: 10 },
      4: { halign: "right", cellWidth: 22 },
      5: { halign: "right", cellWidth: 24 },
      6: { halign: "right", cellWidth: 14 },
      7: { halign: "right", cellWidth: 18 },
      8: { halign: "right", cellWidth: 22 },
    },
  });

  let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : tableStartY + 20) + 8;
  doc.setFontSize(9.5);
  doc.text("Subtotal (Base Price):", 150, y, { align: "right" });
  doc.text(formatINR(totals.subtotal), 196, y, { align: "right" });
  y += 5;
  doc.text("Discount:", 150, y, { align: "right" });
  doc.text(`- ${formatINR(totals.discount)}`, 196, y, { align: "right" });
  y += 5;
  doc.text("Taxable Value:", 150, y, { align: "right" });
  doc.text(formatINR(totals.taxableValue), 196, y, { align: "right" });
  y += 5;
  doc.text(`CGST (${totals.halfGstPct}%):`, 150, y, { align: "right" });
  doc.text(formatINR(totals.cgst), 196, y, { align: "right" });
  y += 5;
  doc.text(`SGST (${totals.halfGstPct}%):`, 150, y, { align: "right" });
  doc.text(formatINR(totals.sgst), 196, y, { align: "right" });
  y += 5;
  doc.text(`Total GST (${totals.effectiveGstPct}%):`, 150, y, { align: "right" });
  doc.text(formatINR(totals.totalGst), 196, y, { align: "right" });
  y += 5;
  doc.text("Delivery Charges:", 150, y, { align: "right" });
  doc.text(formatINR(totals.deliveryCharge), 196, y, { align: "right" });
  y += 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL PAID:", 150, y, { align: "right" });
  doc.text(formatINR(totals.totalAmount), 196, y, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Issued by QunicApp (GSTIN: ${totals.companyGstin}) | Computer-generated Tax Invoice.`,
    105,
    285,
    { align: "center" }
  );

  doc.save(`QunicApp-Slip-${order.orderNumber || "Order"}.pdf`);
};
