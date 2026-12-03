import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const formatINR = (val) =>
  "Rs. " +
  Number(val || 0).toLocaleString("en-IN", {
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

export const buildOrderSlipHtml = (order) => {
  if (!order) return "";
  const addressLine = [order.address, order.city, order.state, order.pincode]
    .filter(Boolean)
    .join(", ");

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

      return `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;">${idx + 1}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:600;color:#0f172a;">${escapeHtml(item.productName)}</div>
            ${variant ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(variant)}</div>` : ""}
          </td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;">${item.quantity}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.unitPrice)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.taxAmount || 0)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${formatINR(item.totalPrice)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>QunicApp Order Slip - ${escapeHtml(order.orderNumber)}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 24px; color: #0f172a; background: #ffffff; }
          .slip { max-width: 780px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
          .slip-head { background: #0f172a; color: #ffffff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
          .slip-head h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; }
          .slip-head small { color: #93c5fd; display: block; margin-top: 2px; font-size: 12px; }
          .badge { background: #16a34a; color: #fff; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; }
          .meta-grid { display: flex; justify-content: space-between; gap: 16px; padding: 18px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
          .meta-grid > div { flex: 1; }
          .meta-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #2563eb; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th { background: #f1f5f9; padding: 10px; text-align: left; font-size: 12px; color: #475569; border-bottom: 2px solid #cbd5e1; }
          .totals { padding: 16px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
          .tot-row { display: flex; justify-content: flex-end; gap: 36px; margin-bottom: 6px; font-size: 13px; }
          .tot-row.grand { font-size: 17px; font-weight: 800; color: #0f172a; border-top: 1px solid #cbd5e1; padding-top: 8px; margin-top: 8px; }
          .tot-label { min-width: 170px; text-align: right; color: #475569; }
          .tot-val { min-width: 120px; text-align: right; font-weight: 600; }
          .slip-foot { padding: 14px 24px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; }
          @media print {
            body { padding: 0; }
            .slip { border: none; }
          }
        </style>
      </head>
      <body>
        <div class="slip">
          <div class="slip-head">
            <div>
              <h1>QunicApp</h1>
              <small>Order Confirmation &amp; Payment Receipt</small>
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
              ${order.gstNumber ? `<div>GSTIN: ${escapeHtml(order.gstNumber)}</div>` : ""}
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
                <th style="text-align:center;width:45px;">#</th>
                <th>Product / Software</th>
                <th style="text-align:center;width:60px;">Qty</th>
                <th style="text-align:right;width:110px;">Unit Price</th>
                <th style="text-align:right;width:100px;">GST</th>
                <th style="text-align:right;width:120px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div class="tot-row"><span class="tot-label">Subtotal:</span><span class="tot-val">${formatINR(order.subtotal)}</span></div>
            <div class="tot-row"><span class="tot-label">Discount:</span><span class="tot-val" style="color:#16a34a;">- ${formatINR(order.discount || 0)}</span></div>
            <div class="tot-row"><span class="tot-label">Tax / GST:</span><span class="tot-val">${formatINR(order.tax || 0)}</span></div>
            <div class="tot-row"><span class="tot-label">Delivery Charges:</span><span class="tot-val">${formatINR(order.deliveryCharge || 0)}</span></div>
            <div class="tot-row grand"><span class="tot-label" style="color:#0f172a;">TOTAL PAID:</span><span class="tot-val" style="color:#2563eb;">${formatINR(order.totalAmount)}</span></div>
          </div>

          <div class="slip-foot">
            This is a computer-generated order confirmation slip from QunicApp. Thank you for your business!
          </div>
        </div>
      </body>
    </html>
  `;
};

export const printOrderSlip = (order) => {
  if (!order) return;
  const html = buildOrderSlipHtml(order);

  // Use a hidden iframe to print reliably without popup blockers or global @media print conflicts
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
  const doc = new jsPDF("p", "mm", "a4");

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("QunicApp", 14, 14);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Order Confirmation & Payment Slip", 14, 21);

  doc.setFont("helvetica", "bold");
  doc.text(`Order: ${order.orderNumber || "-"}`, 196, 13, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(`Date: ${formatDateTime(order.createdAt || order.orderDate)}`, 196, 20, { align: "right" });

  // Customer & Payment Info
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Customer Details:", 14, 40);
  doc.text("Payment Info:", 120, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  let yLeft = 46;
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
    doc.text(`GSTIN: ${order.gstNumber}`, 14, yLeft);
    yLeft += 5;
  }

  let yRight = 46;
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
    return [
      idx + 1,
      details ? `${item.productName}\n(${details})` : item.productName,
      item.quantity,
      formatINR(item.unitPrice),
      formatINR(item.taxAmount || 0),
      formatINR(item.totalPrice),
    ];
  });

  autoTable(doc, {
    startY: tableStartY,
    head: [["#", "Product / Service", "Qty", "Unit Price", "GST", "Total"]],
    body: bodyRows,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: {
      0: { halign: "center", cellWidth: 12 },
      2: { halign: "center", cellWidth: 16 },
      3: { halign: "right", cellWidth: 28 },
      4: { halign: "right", cellWidth: 26 },
      5: { halign: "right", cellWidth: 30 },
    },
  });

  let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : tableStartY + 20) + 8;
  doc.setFontSize(9.5);
  doc.text("Subtotal:", 150, y, { align: "right" });
  doc.text(formatINR(order.subtotal), 196, y, { align: "right" });
  y += 5;
  doc.text("Discount:", 150, y, { align: "right" });
  doc.text(`- ${formatINR(order.discount || 0)}`, 196, y, { align: "right" });
  y += 5;
  doc.text("Tax / GST:", 150, y, { align: "right" });
  doc.text(formatINR(order.tax || 0), 196, y, { align: "right" });
  y += 5;
  doc.text("Delivery Charges:", 150, y, { align: "right" });
  doc.text(formatINR(order.deliveryCharge || 0), 196, y, { align: "right" });
  y += 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL PAID:", 150, y, { align: "right" });
  doc.text(formatINR(order.totalAmount), 196, y, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Thank you for choosing QunicApp! This is a computer-generated slip.", 105, 285, {
    align: "center",
  });

  doc.save(`QunicApp-Slip-${order.orderNumber || "Order"}.pdf`);
};
