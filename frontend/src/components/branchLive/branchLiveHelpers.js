import React from "react";
import Barcode from "react-barcode";
import * as XLSX from "xlsx";
import { Modal, Button } from "react-bootstrap";
import Tooltip from "../../pages/Tooltip";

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

const formatRamText = (item) => {
  if (!item?.ram) return null;
  return `${item.ram}${item.ramUnit ? ` ${item.ramUnit}` : ""}`;
};

const formatStorageText = (item) => {
  if (!item?.storage) return null;
  const base = `${item.storage}${item.storageUnit ? ` ${item.storageUnit}` : ""}`;
  return item.storageType ? `${base} (${item.storageType})` : base;
};

export const ItemDetailsTooltipContent = React.memo(({ item, buyer = null, t }) => {
  if (!item) return null;
  const tr = typeof t === "function" ? t : (_k, fallback) => fallback;
  const title =
    [item.brand, item.modelName].filter(Boolean).join(" ") ||
    item.categoryType ||
    item.category ||
    tr("Items Information", "Item Details");

  const accessoriesList = formatAccessoriesList(item);
  const accessoriesText = accessoriesList.length
    ? accessoriesList.map((a) => (a.count > 1 ? `${a.label} (${a.count})` : a.label)).join(", ")
    : item.accessories === true
      ? "Yes"
      : null;

  const isCustomerSource = (item.isVendor ?? item.isVerifiedVendor) === false;
  const vendorName = item.vendors?.companyName || item.vendorName;
  const vendorPhone = item.vendors?.phone;
  const vendorGst = item.vendorGSTNumber || item.vendors?.gstNumber;
  const purchaseVal = item.purchagePrice ?? item.initialPrice;

  const detailRows = [
    { label: tr("Item Code", "Item Code"), value: item.itemCode || "-" },
    { label: tr("Barcode", "Barcode"), value: item.barcode },
    { label: tr("Category", "Category"), value: item.category },
    { label: tr("Category Type", "Category Type"), value: item.categoryType },
    { label: tr("Brand", "Brand"), value: item.brand },
    { label: tr("Model", "Model"), value: item.modelName },
    { label: tr("Condition", "Condition"), value: item.itemCondition },
    { label: tr("Measure Type", "Measure Type"), value: item.measureType },
    { label: tr("Stock Status", "Stock Status"), value: item.stockStatus },
    { label: tr("Qty", "Qty"), value: item.quantity != null ? `${item.quantity}${item.measureType ? ` ${item.measureType}` : ""}` : null },
    { label: "Serial No", value: item.serialNumber },
    { label: "Wireless Serial", value: item.wirelessSerialNumber },
    { label: "IMEI 1", value: item.imei1No },
    { label: "IMEI 2", value: item.imei2No },
    { label: tr("Processor", "Processor"), value: item.processor },
    { label: tr("Generation", "Generation"), value: item.itemGen },
    { label: tr("RAM", "RAM"), value: formatRamText(item) },
    { label: tr("Storage", "Storage"), value: formatStorageText(item) },
    { label: tr("Operating System", "OS"), value: item.operatingSystem },
    { label: tr("Screen Size", "Screen"), value: item.screenSize },
    { label: tr("Color", "Color"), value: item.itemColor },
    { label: tr("Accessories", "Accessories"), value: accessoriesText },
    { label: tr("Warranty", "Warranty"), value: Number(item.warrantyInMonth) > 0 ? `${item.warrantyInMonth} Months` : null },
    ...(isCustomerSource
      ? [
          { label: "Customer", value: item.custumberName },
          { label: "Customer Mobile", value: item.custumberMobileNo },
        ]
      : [
          { label: tr("Vendor", "Vendor"), value: vendorName },
          { label: "Vendor Phone", value: vendorPhone },
          { label: "Vendor GST", value: vendorGst },
        ]),
    { label: "Source", value: item.itemSource },
    { label: "Invoice No", value: buyer?.invoiceNumber },
    { label: "Buyer", value: buyer?.buyerName || buyer?.companyName },
    { label: "Buyer Mobile", value: buyer?.mobileNumber },
    { label: "Return Status", value: item.returnStatus },
    { label: "Replaced", value: Number(item.replaceCount) > 0 ? `${item.replaceCount} time(s)` : null },
    { label: tr("Date", "Date"), value: item.createdAt ? formatDateTime(item.createdAt) : buyer?.createdAtFormated || null },
    { label: "Reason", value: item.garbageReason },
    { label: tr("Description", "Description"), value: item.description, fullWidth: true },
    { label: "Additional Info", value: item.additionalDetails, fullWidth: true },
  ].filter((row) => row.value !== null && row.value !== undefined && row.value !== "");

  const pricingItems = [
    purchaseVal != null && { label: "Purchase", value: formatInr(purchaseVal), tone: "text-light" },
    item.sellingPrice != null && { label: "Selling", value: formatInr(item.sellingPrice), tone: "text-info" },
    item.soldPrice != null && { label: "Sold", value: formatInr(item.soldPrice), tone: "text-success" },
    item.profitAmount != null && { label: "Profit", value: formatInr(item.profitAmount), tone: "text-warning" },
    Number(item.discountAmount) > 0 && { label: "Discount", value: formatInr(item.discountAmount), tone: "text-danger" },
    !Number(item.discountAmount) && item.discountType && { label: "Discount Type", value: item.discountType, tone: "text-light" },
    item.gstRate != null && item.gstRate !== "" && { label: "GST", value: `${item.gstRate}%`, tone: "text-light" },
  ].filter(Boolean);

  return (
    <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-1 border-bottom border-secondary border-opacity-50 pb-2 mb-2 pe-3">
        <span className="fw-bold text-warning" style={{ fontSize: "13px" }}>
          {title}
        </span>
        {item.itemCondition && (
          <span className="badge bg-secondary bg-opacity-50 text-white" style={{ fontSize: "10px" }}>
            {item.itemCondition}
          </span>
        )}
      </div>

      <div className="row g-1">
        {detailRows.map((row) => (
          <div key={row.label} className={row.fullWidth ? "col-12" : "col-12 col-sm-6"}>
            <div className="d-flex flex-column py-1 border-bottom border-secondary border-opacity-25">
              <span style={{ fontSize: "10px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {row.label}
              </span>
              <span className="fw-medium text-white" style={{ fontSize: "11.5px", wordBreak: "break-word" }}>
                {row.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {pricingItems.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mt-2 pt-2 border-top border-secondary border-opacity-50">
          {pricingItems.map((price) => (
            <div
              key={price.label}
              className="rounded px-2 py-1"
              style={{ background: "rgba(255, 255, 255, 0.08)", minWidth: "74px" }}
            >
              <div style={{ fontSize: "10px", color: "#94a3b8" }}>{price.label}</div>
              <div className={`fw-bold ${price.tone}`} style={{ fontSize: "12px" }}>
                {price.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export const ItemDetailsTooltip = ({ item, buyer = null, t, children }) => {
  if (!item?.itemCode && !children) return <span>-</span>;
  return (
    <Tooltip text={<ItemDetailsTooltipContent item={item} buyer={buyer} t={t} />}>
      {children || (
        <span
          className="badge bg-primary-subtle text-primary border border-primary-subtle d-inline-flex align-items-center gap-1"
          title="Hover or tap for full item details"
        >
          <span>{item?.itemCode || "-"}</span>
          <span aria-hidden="true" style={{ fontSize: "10px", opacity: 0.85 }}>ⓘ</span>
        </span>
      )}
    </Tooltip>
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
                    <td className="text-nowrap">
                      <ItemDetailsTooltip item={s} buyer={buyer} />
                    </td>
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
