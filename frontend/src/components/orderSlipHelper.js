import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  DEFAULT_COMPANY_GSTIN,
  DEFAULT_SERVICE_SAC,
  DEFAULT_GST_PERCENT,
  DEFAULT_SUPPLIER,
  resolveIndianState,
  amountToIndianRupeesWords,
} from "../utils/printPaymentSlip";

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

const formatDateOnly = (dateStr) => {
  if (!dateStr) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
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

  const supplierResolved = resolveIndianState(DEFAULT_SUPPLIER.state, order.companyGstin || DEFAULT_COMPANY_GSTIN);
  const supplierState = supplierResolved.state || DEFAULT_SUPPLIER.state;
  const supplierStateCode = supplierResolved.stateCode || DEFAULT_SUPPLIER.stateCode;

  const custResolved = resolveIndianState(order.state || "", order.gstNumber || "");
  const customerState = custResolved.state || supplierState;
  const customerStateCode = custResolved.stateCode || (custResolved.state ? "" : supplierStateCode);

  const isIntraState =
    supplierStateCode && customerStateCode
      ? supplierStateCode === customerStateCode
      : supplierState.trim().toLowerCase() === customerState.trim().toLowerCase();

  const halfGstPct = round2(effectiveGstPct / 2);
  const cgst = isIntraState ? round2(totalGst / 2) : 0;
  const sgst = isIntraState ? round2(totalGst - cgst) : 0;
  const igst = isIntraState ? 0 : totalGst;
  const deliveryCharge = round2(order.deliveryCharge || 0);
  const totalAmount = round2(
    order.totalAmount !== undefined && order.totalAmount !== null
      ? order.totalAmount
      : taxableValue + totalGst + deliveryCharge
  );

  return {
    companyGstin: order.companyGstin || DEFAULT_COMPANY_GSTIN,
    supplierState,
    supplierStateCode,
    customerState,
    customerStateCode,
    placeOfSupply: customerStateCode ? `${customerState} (${customerStateCode})` : customerState,
    isIntraState,
    subtotal,
    discount,
    taxableValue,
    totalGst,
    effectiveGstPct,
    halfGstPct,
    cgst,
    sgst,
    igst,
    deliveryCharge,
    totalAmount,
    amountInWords: amountToIndianRupeesWords(totalAmount),
  };
};

export const buildOrderSlipHtml = (order) => {
  if (!order) return "";
  const addressLine = [order.address, order.city, order.pincode ? `- ${order.pincode}` : ""]
    .filter(Boolean)
    .join(", ");
  const totals = computeOrderTaxTotals(order);
  const invoiceNo = order.invoiceNumber || order.orderNumber || `RA-${Date.now()}`;
  const invoiceDate = formatDateOnly(order.createdAt || order.orderDate);
  const customerGstinDisplay = order.gstNumber && String(order.gstNumber).trim() ? String(order.gstNumber).trim() : "Unregistered";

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
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:center;">${idx + 1}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:600;color:#0f172a;">${escapeHtml(item.productName)}</div>
            ${variant ? `<div style="font-size:10px;color:#475569;">${escapeHtml(variant)}</div>` : ""}
          </td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(b.hsnSac)}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;">${b.qty}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.unitPrice)}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.taxableAmount)}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${b.gstPercent}%</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap;">${formatINR(b.gstAmount)}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;white-space:nowrap;">${formatINR(b.totalPrice)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(invoiceNo)}</title>
        <style>
          @page { size: A4; margin: 0; }
          * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.4; }
          .invoice-page { width: 210mm; padding: 12mm; margin: 0 auto; background: #ffffff; }
          .slip { border: 1.5px solid #334155; border-radius: 6px; overflow: hidden; }
          .slip-head { background: #0f172a !important; color: #ffffff !important; padding: 14px 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
          .sup-name { font-size: 20px; font-weight: 800; color: #ffffff !important; }
          .brand-line { font-size: 11px; font-weight: 600; color: #93c5fd !important; margin-top: 2px; }
          .sup-meta { margin-top: 5px; font-size: 10px; color: #e2e8f0 !important; line-height: 1.45; }
          .gstin-pill { display: inline-block; margin-top: 5px; padding: 2px 8px; background: rgba(16,185,129,0.22) !important; border: 1px solid #34d399; border-radius: 4px; font-family: monospace; font-size: 11px; font-weight: 700; color: #d1fae5 !important; }
          .inv-title { font-size: 16px; font-weight: 800; letter-spacing: 0.8px; color: #ffffff !important; }
          .badge { background: #059669 !important; border: 1px solid #6ee7b7; color: #ffffff !important; padding: 3px 10px; border-radius: 20px; font-size: 10.5px; font-weight: 700; display: inline-block; margin-top: 5px; }
          .meta-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; padding: 11px 16px; background: #f8fafc !important; border-bottom: 1px solid #cbd5e1; font-size: 11px; }
          .meta-title { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #1e40af; margin-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #f1f5f9 !important; padding: 8px 7px; text-align: left; font-size: 10px; text-transform: uppercase; color: #1e293b; border-bottom: 1.5px solid #94a3b8; white-space: nowrap; }
          .totals { padding: 12px 16px; background: #ffffff; border-top: 1px solid #cbd5e1; page-break-inside: avoid; break-inside: avoid; }
          .tot-box { margin-left: auto; max-width: 340px; border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc !important; padding: 9px 12px; page-break-inside: avoid; break-inside: avoid; }
          .tot-row { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 4px; font-size: 11px; }
          .tot-row.grand { font-size: 13.5px; font-weight: 800; color: #0f172a; border-top: 2px solid #0f172a; padding-top: 6px; margin-top: 6px; }
          .tot-label { color: #334155; }
          .tot-val { font-weight: 600; white-space: nowrap; }
          .slip-foot { padding: 10px 16px; font-size: 10px; color: #475569; border-top: 1px solid #cbd5e1; page-break-inside: avoid; break-inside: avoid; }
          .words { background: #f1f5f9 !important; border-left: 3px solid #0f172a; padding: 5px 9px; margin-bottom: 6px; color: #0f172a; font-size: 10.5px; }
        </style>
      </head>
      <body>
        <div class="invoice-page">
          <div class="slip">
            <div class="slip-head">
              <div>
                <div class="sup-name">${escapeHtml(DEFAULT_SUPPLIER.legalName)}</div>
                <div class="brand-line">${escapeHtml(DEFAULT_SUPPLIER.brandLine)}</div>
                <div class="sup-meta">
                  <div>${escapeHtml(DEFAULT_SUPPLIER.address)}</div>
                  <div>State: ${escapeHtml(totals.supplierState)} (State Code: ${escapeHtml(totals.supplierStateCode)})</div>
                  <div>Email: ${escapeHtml(DEFAULT_SUPPLIER.email)} &middot; Phone: ${escapeHtml(DEFAULT_SUPPLIER.phone)}</div>
                </div>
                <div class="gstin-pill">GSTIN: ${escapeHtml(totals.companyGstin)}</div>
              </div>
              <div style="text-align:right;font-size:10.5px;color:#e2e8f0;">
                <div class="inv-title">TAX INVOICE</div>
                <div class="badge">Payment status: ${escapeHtml(order.paymentStatus === "SUCCESS" ? "PAID" : (order.paymentStatus || "PAID"))}</div>
                <div style="margin-top:7px;">Invoice No: <strong style="color:#ffffff;font-family:monospace;">${escapeHtml(invoiceNo)}</strong></div>
                <div>Invoice Date: <strong style="color:#ffffff;">${escapeHtml(invoiceDate)}</strong></div>
                <div>Payment Ref: <strong style="color:#ffffff;font-family:monospace;">${escapeHtml(order.paymentId || "-")}</strong></div>
                <div>Order Ref: <strong style="color:#ffffff;font-family:monospace;">${escapeHtml(order.gatewayOrderId || order.orderNumber || "-")}</strong></div>
              </div>
            </div>

            <div class="meta-grid">
              <div>
                <div class="meta-title">Billed to</div>
                <div><strong>${escapeHtml(order.customerName)}</strong>${order.companyName ? ` (${escapeHtml(order.companyName)})` : ""}</div>
                <div>Mobile: ${escapeHtml(order.mobile || "-")}${order.email ? ` &middot; Email: ${escapeHtml(order.email)}` : ""}</div>
                ${addressLine ? `<div>${escapeHtml(addressLine)}</div>` : ""}
                <div>State: ${escapeHtml(totals.customerState)}${totals.customerStateCode ? ` (State Code: ${escapeHtml(totals.customerStateCode)})` : ""}</div>
                <div>Customer GSTIN: <strong style="font-family:monospace;">${escapeHtml(customerGstinDisplay)}</strong></div>
              </div>
              <div>
                <div class="meta-title">Supply Details</div>
                <div><strong>Place of Supply:</strong> ${escapeHtml(totals.placeOfSupply)}</div>
                <div><strong>Order Ref:</strong> <span style="font-family:monospace;">${escapeHtml(order.orderNumber || "-")}</span></div>
                <div><strong>Tax Mode:</strong> ${totals.isIntraState ? `CGST ${totals.halfGstPct}% + SGST ${totals.halfGstPct}%` : `IGST ${totals.effectiveGstPct}%`}</div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="text-align:center;width:28px;">#</th>
                  <th>Product / Description</th>
                  <th>HSN/SAC</th>
                  <th style="text-align:center;width:36px;">Qty</th>
                  <th style="text-align:right;">Rate</th>
                  <th style="text-align:right;">Taxable Value</th>
                  <th style="text-align:right;">GST Rate</th>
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
                <div class="tot-row"><span class="tot-label">Subtotal:</span><span class="tot-val">${formatINR(totals.subtotal)}</span></div>
                <div class="tot-row"><span class="tot-label">Discount:</span><span class="tot-val" style="color:#0f766e;">- ${formatINR(totals.discount)}</span></div>
                <div class="tot-row"><span class="tot-label">Taxable Value:</span><span class="tot-val">${formatINR(totals.taxableValue)}</span></div>
                ${totals.isIntraState ? `
                  <div class="tot-row"><span class="tot-label">CGST (${totals.halfGstPct}%):</span><span class="tot-val">${formatINR(totals.cgst)}</span></div>
                  <div class="tot-row"><span class="tot-label">SGST (${totals.halfGstPct}%):</span><span class="tot-val">${formatINR(totals.sgst)}</span></div>
                ` : `
                  <div class="tot-row"><span class="tot-label">IGST (${totals.effectiveGstPct}%):</span><span class="tot-val">${formatINR(totals.igst)}</span></div>
                `}
                <div class="tot-row"><span class="tot-label">Total GST (${totals.effectiveGstPct}%):</span><span class="tot-val">${formatINR(totals.totalGst)}</span></div>
                <div class="tot-row"><span class="tot-label">Delivery Charges:</span><span class="tot-val">${formatINR(totals.deliveryCharge)}</span></div>
                <div class="tot-row grand"><span class="tot-label" style="color:#0f172a;">Grand Total:</span><span class="tot-val">${formatINR(totals.totalAmount)}</span></div>
              </div>
            </div>

            <div class="slip-foot">
              <div class="words"><strong>Total in Words:</strong> ${escapeHtml(totals.amountInWords)}</div>
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;color:#0f172a;">
                <span><strong>Reverse Charge:</strong> No</span>
                <span><strong>Place of Supply:</strong> ${escapeHtml(totals.placeOfSupply)}</span>
              </div>
              <div><strong>Declaration / Terms:</strong> We declare that this invoice shows the actual price of the goods/services described and all particulars are true and correct.</div>
              <div style="margin-top:5px;text-align:center;font-weight:600;color:#1e293b;">This is a computer generated invoice and does not require a signature</div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `;
};

export const printOrderSlip = (order) => {
  if (!order) return;
  const html = buildOrderSlipHtml(order);
  const invoiceTitle = order.invoiceNumber || order.orderNumber || "Tax Invoice";
  const prevTitle = document.title;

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

    const restore = () => {
      try {
        document.title = prevTitle;
      } catch (e) {}
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 500);
    };

    setTimeout(() => {
      try {
        document.title = invoiceTitle;
        iframe.contentWindow.onafterprint = restore;
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch {
        window.print();
      }
      setTimeout(restore, 60000);
    }, 250);
  } catch {
    window.print();
  }
};

export const downloadOrderSlipPdf = (order) => {
  if (!order) return;
  const totals = computeOrderTaxTotals(order);
  const invoiceNo = order.invoiceNumber || order.orderNumber || `RA-${Date.now()}`;
  const customerGstinDisplay = order.gstNumber && String(order.gstNumber).trim() ? String(order.gstNumber).trim() : "Unregistered";
  const doc = new jsPDF("p", "mm", "a4");

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(DEFAULT_SUPPLIER.legalName, 12, 11);
  doc.setFontSize(9);
  doc.setTextColor(147, 197, 253);
  doc.text(DEFAULT_SUPPLIER.brandLine, 12, 16.5);
  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(DEFAULT_SUPPLIER.address, 12, 22);
  doc.text(`State: ${totals.supplierState} (Code: ${totals.supplierStateCode}) | Email: ${DEFAULT_SUPPLIER.email} | Ph: ${DEFAULT_SUPPLIER.phone}`, 12, 27);
  doc.setFont("helvetica", "bold");
  doc.text(`GSTIN: ${totals.companyGstin}`, 12, 33);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text("TAX INVOICE", 198, 11, { align: "right" });
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(`Payment status: ${order.paymentStatus === "SUCCESS" ? "PAID" : (order.paymentStatus || "PAID")}`, 198, 17, { align: "right" });
  doc.text(`Invoice No: ${invoiceNo}`, 198, 22.5, { align: "right" });
  doc.text(`Invoice Date: ${formatDateOnly(order.createdAt || order.orderDate)}`, 198, 27.5, { align: "right" });
  doc.text(`Payment Ref: ${order.paymentId || "-"}`, 198, 32.5, { align: "right" });
  doc.text(`Order Ref: ${order.gatewayOrderId || order.orderNumber || "-"}`, 198, 37.5, { align: "right" });

  // Customer & Supply Info
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold");
  doc.text("Billed to:", 12, 48);
  doc.text("Supply Details:", 120, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  let yLeft = 53.5;
  doc.text(`${order.customerName || "-"}${order.companyName ? ` (${order.companyName})` : ""}`, 12, yLeft);
  yLeft += 4.5;
  doc.text(`Mobile: ${order.mobile || "-"}${order.email ? ` | Email: ${order.email}` : ""}`, 12, yLeft);
  yLeft += 4.5;
  const addr = [order.address, order.city, order.pincode ? `- ${order.pincode}` : ""].filter(Boolean).join(", ");
  if (addr) {
    const lines = doc.splitTextToSize(addr, 100);
    doc.text(lines, 12, yLeft);
    yLeft += lines.length * 4.2;
  }
  doc.text(`State: ${totals.customerState}${totals.customerStateCode ? ` (State Code: ${totals.customerStateCode})` : ""}`, 12, yLeft);
  yLeft += 4.5;
  doc.text(`Customer GSTIN: ${customerGstinDisplay}`, 12, yLeft);
  yLeft += 4.5;

  let yRight = 53.5;
  doc.text(`Place of Supply: ${totals.placeOfSupply}`, 120, yRight);
  yRight += 4.5;
  doc.text(`Order Ref: ${order.orderNumber || "-"}`, 120, yRight);
  yRight += 4.5;
  doc.text(`Tax Type: ${totals.isIntraState ? `CGST ${totals.halfGstPct}% + SGST ${totals.halfGstPct}%` : `IGST ${totals.effectiveGstPct}%`}`, 120, yRight);
  yRight += 4.5;
  doc.text("Reverse Charge: No", 120, yRight);

  const tableStartY = Math.max(yLeft, yRight) + 5;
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

  // Total column width = 8 + 48 + 18 + 10 + 22 + 24 + 14 + 18 + 24 = 186mm (210mm - 24mm margins)
  autoTable(doc, {
    startY: tableStartY,
    margin: { left: 12, right: 12 },
    head: [["#", "Product / Service", "HSN/SAC", "Qty", "Rate", "Taxable Value", "GST Rate", "GST Amt", "Total"]],
    body: bodyRows,
    theme: "grid",
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { halign: "center", cellWidth: 8 },
      1: { cellWidth: 48 },
      2: { halign: "center", cellWidth: 18 },
      3: { halign: "center", cellWidth: 10 },
      4: { halign: "right", cellWidth: 22 },
      5: { halign: "right", cellWidth: 24 },
      6: { halign: "right", cellWidth: 14 },
      7: { halign: "right", cellWidth: 18 },
      8: { halign: "right", cellWidth: 24 },
    },
  });

  let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : tableStartY + 20) + 7;
  doc.setFontSize(9);
  doc.text("Subtotal:", 152, y, { align: "right" });
  doc.text(formatINR(totals.subtotal), 198, y, { align: "right" });
  y += 4.5;
  doc.text("Discount:", 152, y, { align: "right" });
  doc.text(`- ${formatINR(totals.discount)}`, 198, y, { align: "right" });
  y += 4.5;
  doc.text("Taxable Value:", 152, y, { align: "right" });
  doc.text(formatINR(totals.taxableValue), 198, y, { align: "right" });
  y += 4.5;
  if (totals.isIntraState) {
    doc.text(`CGST (${totals.halfGstPct}%):`, 152, y, { align: "right" });
    doc.text(formatINR(totals.cgst), 198, y, { align: "right" });
    y += 4.5;
    doc.text(`SGST (${totals.halfGstPct}%):`, 152, y, { align: "right" });
    doc.text(formatINR(totals.sgst), 198, y, { align: "right" });
    y += 4.5;
  } else {
    doc.text(`IGST (${totals.effectiveGstPct}%):`, 152, y, { align: "right" });
    doc.text(formatINR(totals.igst), 198, y, { align: "right" });
    y += 4.5;
  }
  doc.text(`Total GST (${totals.effectiveGstPct}%):`, 152, y, { align: "right" });
  doc.text(formatINR(totals.totalGst), 198, y, { align: "right" });
  y += 4.5;
  doc.text("Delivery Charges:", 152, y, { align: "right" });
  doc.text(formatINR(totals.deliveryCharge), 198, y, { align: "right" });
  y += 6.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("Grand Total:", 152, y, { align: "right" });
  doc.text(formatINR(totals.totalAmount), 198, y, { align: "right" });

  y += 8;
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text(`Total in Words: ${totals.amountInWords}`, 12, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text("Declaration / Terms: We declare that this invoice shows the actual price of the goods/services described and all particulars are true and correct.", 12, y);
  doc.text("This is a computer generated invoice and does not require a signature", 105, 286, { align: "center" });

  doc.save(`${String(invoiceNo).replace(/[\\/]/g, "-")}.pdf`);
};
