import React from "react";
import Barcode from "react-barcode";
import * as XLSX from "xlsx";
import { Modal, Button } from "react-bootstrap";

export const BorderHeader = ({ message }) => (
  <div className="card border-0 shadow-sm mb-3">
    <div className="card-body py-2 px-3 d-flex align-items-center justify-content-between bg-primary bg-gradient text-white rounded">
      <h5 className="mb-0 fw-bold">{message}</h5>
    </div>
  </div>
);

export const ReturnBadge = ({ count = 0 }) => (
  <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle me-1">
    {count > 0 ? count : "R"}
  </span>
);

export const formatInr = (value) => {
  const num = Number(value);
  if (Number.isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

export const formatAccessoriesList = (item) => {
  if (!item) return [];
  const raw = item.accessoriesList || item.accessoriesDetails || item.accessories;
  if (!raw || raw === false) return [];
  if (Array.isArray(raw)) {
    return raw.map((a) =>
      typeof a === "string" ? { label: a, count: 1 } : { label: a.label || a.name || "Accessory", count: a.count || 1 }
    );
  }
  const map = [
    ["charger", "Charger"],
    ["adapter", "Adapter"],
    ["cable", "Cable"],
    ["box", "Box"],
    ["bill", "Bill"],
    ["bag", "Bag"],
    ["mouse", "Mouse"],
    ["keyboard", "Keyboard"],
    ["remote", "Remote"],
    ["earphone", "Earphones"],
  ];
  const out = [];
  map.forEach(([key, label]) => {
    const val = item[key];
    if (val && val !== "false" && val !== 0) {
      out.push({ label, count: typeof val === "number" ? val : 1 });
    }
  });
  return out;
};

export const AccessoryBadgesRow = ({ item, compact = false, label = "Accessories", className = "" }) => {
  const list = formatAccessoriesList(item);
  if (!list.length && item?.accessories !== true) return null;
  return (
    <div className={`d-flex flex-wrap align-items-center gap-1 mt-1 ${className}`}>
      {!compact && <span className="text-muted small fw-semibold me-1">{label}:</span>}
      {list.length > 0 ? (
        list.map((acc) => (
          <span key={acc.label} className="badge bg-light text-dark border fw-normal">
            {acc.count > 1 ? `${acc.label} (${acc.count})` : acc.label}
          </span>
        ))
      ) : (
        <span className="badge bg-info bg-opacity-10 text-info border border-info-subtle fw-normal">
          With Accessories
        </span>
      )}
    </div>
  );
};

export const exportRowsToExcel = (rows, fileName = "report.xlsx", sheetName = "Report") => {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, fileName);
};

export const BarcodePreviewModal = ({ open, item, branchName, onClose }) => {
  if (!open || !item) return null;
  const code = item.barcode || item.itemCode || item.serialNumber || item.imei1No || "N/A";
  const title = [item.brand, item.modelName].filter(Boolean).join(" ") || item.categoryType || "Product";
  return (
    <Modal show={open} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6 fw-bold">Barcode Label Preview</Modal.Title>
      </Modal.Header>
      <Modal.Body className="text-center">
        {branchName && <div className="small fw-semibold text-primary mb-1">{branchName}</div>}
        <div className="fw-bold mb-1">{title}</div>
        <div className="p-3 border rounded bg-light d-inline-block my-2">
          <Barcode value={String(code)} height={54} width={1.6} fontSize={13} />
        </div>
        <div className="small text-muted mt-1">
          Selling Price: <strong className="text-dark">{formatInr(item.sellingPrice)}</strong>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
        <Button variant="primary" size="sm" onClick={() => window.print()}>Print</Button>
      </Modal.Footer>
    </Modal>
  );
};

export const InvoiceDetailModal = ({ open, buyer, onClose }) => {
  if (!open || !buyer) return null;
  const lineItems = buyer.items || buyer.salesInfo || [];
  return (
    <Modal show={open} onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fs-6 fw-bold">
          Invoice #{buyer.invoiceNumber || "-"}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="row g-2 mb-3 small">
          <div className="col-12 col-sm-6">
            <div className="p-2 border rounded bg-light h-100">
              <div className="fw-bold text-primary mb-1">Customer Details</div>
              <div><strong>Name:</strong> {buyer.buyerName || buyer.companyName || "-"}</div>
              <div><strong>Mobile:</strong> {buyer.mobileNumber || "-"}</div>
              {buyer.gstNumber && <div><strong>GSTIN:</strong> {buyer.gstNumber}</div>}
              {buyer.companyAddress && <div><strong>Address:</strong> {buyer.companyAddress}</div>}
            </div>
          </div>
          <div className="col-12 col-sm-6">
            <div className="p-2 border rounded bg-light h-100">
              <div className="fw-bold text-primary mb-1">Payment Summary</div>
              <div><strong>Date:</strong> {buyer.createdAtFormated || formatDateTime(buyer.createdAt)}</div>
              <div><strong>Mode:</strong> {buyer.paymentMode || "-"}</div>
              <div><strong>Total:</strong> {formatInr(buyer.totalAmount || 0)}</div>
              {Number(buyer.borrowAmount) > 0 && (
                <div className="text-danger"><strong>Due:</strong> {formatInr(buyer.borrowAmount)}</div>
              )}
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-sm table-bordered align-middle mb-0">
            <thead className="table-light text-nowrap">
              <tr>
                <th>#</th>
                <th>Item Code</th>
                <th>Product</th>
                <th>IMEI / Serial</th>
                <th className="text-end">Qty</th>
                <th className="text-end">Price</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-3">No line items available</td>
                </tr>
              ) : (
                lineItems.map((s, idx) => (
                  <tr key={s.id || idx}>
                    <td>{idx + 1}</td>
                    <td className="text-nowrap">{s.itemCode || "-"}</td>
                    <td>{[s.brand, s.modelName || s.categoryType].filter(Boolean).join(" ") || "-"}</td>
                    <td className="small text-muted">
                      {[s.imei1No, s.imei2No, s.serialNumber].filter(Boolean).join(" / ") || "-"}
                    </td>
                    <td className="text-end">{s.quantity ?? 1}</td>
                    <td className="text-end fw-semibold">{formatInr(s.soldPrice ?? s.sellingPrice ?? 0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
        <Button variant="primary" size="sm" onClick={() => window.print()}>Print Invoice</Button>
      </Modal.Footer>
    </Modal>
  );
};
