import React, { useState, useEffect, useRef, useMemo } from "react";
import devices from "../data/device.json";
import itembrand from "../data/itembrand.json";
import brandProcessor from "../data/brandProcessor.json";
import Select from "react-select";
import { useDispatch } from "react-redux";
import API from "../../redux/API";
import Cookies from "js-cookie";
import Header from "../Header";
import Tooltip from "../../pages/Tooltip";
import { useTranslation } from "../../i18n";
import {
  AccessoryBadgesRow,
  BarcodePreviewModal,
  BorderHeader,
  formatAccessoriesList,
  formatInr,
} from "./branchLiveHelpers";

const customStyles = {
  control: (provided) => ({
    ...provided,
    minHeight: 34,
    borderRadius: 6,
    borderColor: "#dee2e6",
    boxShadow: "none",
    fontSize: "0.875rem",
  }),
};

const getIdentifierTags = (item) => {
  const tags = [];
  if (item.serialNumber) tags.push({ label: "Serial", value: item.serialNumber });
  if (item.wirelessSerialNumber) tags.push({ label: "Wireless", value: item.wirelessSerialNumber });
  if (item.imei1No) tags.push({ label: "IMEI 1", value: item.imei1No });
  if (item.imei2No) tags.push({ label: "IMEI 2", value: item.imei2No });
  if (item.barcode) tags.push({ label: "Barcode", value: item.barcode });
  return tags;
};

const getConditionBadgeClass = (condition) => {
  const val = String(condition || "").toLowerCase();
  if (val === "new") return "bg-success-subtle text-success border border-success-subtle";
  if (val === "refurbished") return "bg-info-subtle text-info border border-info-subtle";
  return "bg-warning-subtle text-warning border border-warning-subtle";
};

const ItemTooltipContent = React.memo(({ item: i, t }) => {
  const itemAccessoriesText = i?.accessories
    ? formatAccessoriesList(i)
        .map((a) => (a.count > 1 ? `${a.label} (${a.count})` : a.label))
        .join(", ") || "Yes"
    : null;
  return (
    <div className="bg-dark text-white rounded shadow p-3" style={{ width: "310px", maxHeight: "360px", overflowY: "auto", fontSize: "12px" }}>
      <h6 className="text-warning border-bottom pb-2 mb-2">{t("Items Information", "Items Information")}</h6>
      <div><strong>{t("Item Code", "Item Code")}:</strong> {i.itemCode || "-"}</div>
      {i.barcode && <div><strong>{t("Barcode", "Barcode")}:</strong> {i.barcode}</div>}
      {i.stockStatus && <div><strong>{t("Stock Status", "Stock Status")}:</strong> {i.stockStatus}</div>}
      {(i.isVendor ?? i.isVerifiedVendor) === false ? (
        <>
          {i.custumberName && <div><strong>Customer:</strong> {i.custumberName}</div>}
          {i.custumberMobileNo && <div><strong>Mobile:</strong> {i.custumberMobileNo}</div>}
        </>
      ) : (
        <>
          {i.vendors?.companyName && <div><strong>Vendor:</strong> {i.vendors.companyName}</div>}
          {i.vendors?.phone && <div><strong>Vendor Phone:</strong> {i.vendors.phone}</div>}
          {(i.vendorGSTNumber || i.vendors?.gstNumber) && (
            <div><strong>Vendor GST:</strong> {i.vendorGSTNumber || i.vendors?.gstNumber}</div>
          )}
        </>
      )}
      {itemAccessoriesText && <div><strong>{t("Accessories", "Accessories")}:</strong> {itemAccessoriesText}</div>}
      <hr className="my-2 border-secondary" />
      <div><strong>Purchase:</strong> {formatInr(i.purchagePrice ?? i.initialPrice ?? 0)}</div>
      <div><strong>Selling:</strong> {formatInr(i.sellingPrice ?? 0)}</div>
    </div>
  );
});

const LiveInventory = () => {
  const { t } = useTranslation();
  const secret = Cookies.get("secretCode");
  const dispatch = useDispatch();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [processorOptions, setProcessorOptions] = useState([]);
  const [rawItems, setRawItems] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [previousIndex, setPreviousIndex] = useState(0);
  const [openGroupKey, setOpenGroupKey] = useState(null);
  const [barcodeModalItem, setBarcodeModalItem] = useState(null);

  const [filterRequest, setFilterRequest] = useState({
    startIndex: 0,
    maxRecords: 10,
    category: null,
    categoryType: null,
    brand: null,
    processor: null,
    itemCondition: null,
    modelName: null,
    ram: null,
    storage: null,
    storageType: null,
    operatingSystem: null,
    screenSize: null,
    itemGen: null,
    description: "",
    itemQuentity: null,
    accessories: null,
    userId: secret,
  });

  const debounceDelayRef = useRef(0);
  const searchReqIdRef = useRef(0);

  const categories = devices.categories.map((c) => c.category);
  const selectedCategory = devices.categories.find((c) => c.category === filterRequest.category);
  const brandOptions = itembrand?.brands?.[filterRequest?.categoryType] ?? [];

  const itemConditionOptions = [
    { value: "New", label: "New" },
    { value: "Refurbished", label: "Refurbished" },
    { value: "Used", label: "Used" },
  ];

  const storageTypeOptions = [
    { value: "SSD", label: "SSD" },
    { value: "HDD", label: "HDD" },
    { value: "NVMe", label: "NVMe" },
  ];

  useEffect(() => {
    const delay = debounceDelayRef.current;
    debounceDelayRef.current = 0;
    if (delay <= 0) {
      initialInventoryLoad();
      return undefined;
    }
    const timer = setTimeout(() => {
      initialInventoryLoad();
    }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRequest]);

  const initialInventoryLoad = () => {
    const reqId = ++searchReqIdRef.current;
    setLoadingList(true);
    API.inventryItemList(dispatch, {
      ...filterRequest,
      maxRecords: 50,
    })
      .then((res) => {
        if (reqId !== searchReqIdRef.current) return;
        const items = res?.payload?.data?.items || [];
        const available = items.filter(
          (i) =>
            (i.stockStatus || "AVAILABLE").toUpperCase() === "AVAILABLE" &&
            (i.quantity == null || Number(i.quantity) > 0 || i.category === "Shop Service")
        );
        setRawItems(available);
      })
      .catch((err) => {
        console.log("Error:", err);
        setRawItems([]);
      })
      .finally(() => {
        if (reqId === searchReqIdRef.current) setLoadingList(false);
      });
  };

  // Client-side grouping of live inventory units by model & specifications
  const groupedInventory = useMemo(() => {
    const map = new Map();
    rawItems.forEach((item) => {
      if (filterRequest.accessories === "true" && !item.accessories) return;
      if (filterRequest.accessories === "false" && item.accessories) return;

      const key = [
        item.category || "",
        item.categoryType || "",
        item.brand || "",
        item.modelName || "",
        item.ram || "",
        item.storage || "",
        item.itemColor || "",
      ].join("|");

      if (!map.has(key)) {
        map.set(key, {
          groupKey: key,
          category: item.category,
          categoryType: item.categoryType,
          brand: item.brand,
          modelName: item.modelName,
          ram: item.ram,
          ramUnit: item.ramUnit,
          storage: item.storage,
          storageUnit: item.storageUnit,
          storageType: item.storageType,
          itemColor: item.itemColor,
          processor: item.processor,
          screenSize: item.screenSize,
          operatingSystem: item.operatingSystem,
          accessories: item.accessories,
          availableStock: 0,
          units: [],
        });
      }
      const grp = map.get(key);
      grp.availableStock += Number(item.quantity ?? 1);
      grp.units.push(item);
    });
    return Array.from(map.values());
  }, [rawItems, filterRequest.accessories]);

  const handlePagination = (index) => {
    if (index < 0) return;
    debounceDelayRef.current = 0;
    setOpenGroupKey(null);
    setPreviousIndex(index);
    setFilterRequest((prev) => ({
      ...prev,
      startIndex: index * prev.maxRecords,
    }));
  };

  const handleFilter = (name, value) => {
    debounceDelayRef.current = 250;
    setPreviousIndex(0);
    setOpenGroupKey(null);
    if (name === "brand") {
      setProcessorOptions(
        brandProcessor?.[filterRequest.categoryType]?.[value] ?? brandProcessor?.Laptop?.[value] ?? []
      );
    }
    setFilterRequest((prev) => ({
      ...prev,
      startIndex: 0,
      [name]: value || null,
    }));
  };

  const clearFilters = () => {
    setPreviousIndex(0);
    setOpenGroupKey(null);
    setProcessorOptions([]);
    setFilterRequest({
      startIndex: 0,
      maxRecords: 10,
      category: null,
      categoryType: null,
      brand: null,
      processor: null,
      itemCondition: null,
      modelName: null,
      ram: null,
      storage: null,
      storageType: null,
      operatingSystem: null,
      screenSize: null,
      itemGen: null,
      description: "",
      itemQuentity: null,
      accessories: null,
      userId: secret,
    });
  };

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-2 page-scroll">
      <Header
        title="Branch Management"
        subTitle="Manage inventory and stock availability"
        dashboard="2"
      />

      <BorderHeader message={t("Inventory Dashboard", "Inventory Dashboard")} />

      {/* Search & Controls */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            <div className="col-12 col-lg-6">
              <input
                className="form-control form-control-sm"
                placeholder={t("Search Item Code, Brand, Model, IMEI, Serial, Barcode...", "Search Item Code, Brand, Model, IMEI, Serial, Barcode...")}
                name="description"
                autoComplete="off"
                value={filterRequest.description || ""}
                onChange={(e) => handleFilter("description", e.target.value)}
              />
            </div>
            <div className="col-12 col-lg-6 d-flex flex-wrap justify-content-lg-end gap-2">
              <button
                type="button"
                className={`btn btn-sm ${showAdvanced ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                {showAdvanced ? t("Hide Advanced Search", "Hide Advanced Search") : t("Show Advanced Search", "Show Advanced Search")}
              </button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={clearFilters}>
                {t("Clear Filters", "Clear Filters")}
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={initialInventoryLoad}>
                {t("Search", "Search")}
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="row g-2 mt-3 pt-3 border-top">
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={categories.map((c) => ({ value: c, label: c }))}
                  value={filterRequest.category ? { value: filterRequest.category, label: filterRequest.category } : null}
                  onChange={(sel) => {
                    handleFilter("category", sel?.value);
                    setProcessorOptions([]);
                  }}
                  placeholder={t("Search Category", "Search Category")}
                  isClearable
                />
              </div>
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={selectedCategory?.items?.map((i) => ({ value: i.name, label: i.name })) || []}
                  value={filterRequest.categoryType ? { value: filterRequest.categoryType, label: filterRequest.categoryType } : null}
                  onChange={(sel) => handleFilter("categoryType", sel?.value)}
                  placeholder={t("Search Item Type", "Search Item Type")}
                  isDisabled={!filterRequest.category}
                  isClearable
                />
              </div>
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={brandOptions}
                  value={filterRequest.brand ? { value: filterRequest.brand, label: filterRequest.brand } : null}
                  onChange={(sel) => handleFilter("brand", sel?.value)}
                  placeholder={t("Search Brand", "Search Brand")}
                  isDisabled={!filterRequest.categoryType}
                  isClearable
                />
              </div>
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={processorOptions}
                  value={filterRequest.processor ? { value: filterRequest.processor, label: filterRequest.processor } : null}
                  onChange={(sel) => handleFilter("processor", sel?.value)}
                  placeholder={t("Search Processor", "Search Processor")}
                  isDisabled={!filterRequest.brand}
                  isClearable
                />
              </div>
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={itemConditionOptions}
                  value={filterRequest.itemCondition ? { value: filterRequest.itemCondition, label: filterRequest.itemCondition } : null}
                  onChange={(sel) => handleFilter("itemCondition", sel?.value)}
                  placeholder={t("Search Condition", "Search Condition")}
                  isClearable
                />
              </div>
              <div className="col-12 col-sm-6 col-md-4 col-lg-3">
                <Select
                  styles={customStyles}
                  options={storageTypeOptions}
                  value={filterRequest.storageType ? { value: filterRequest.storageType, label: filterRequest.storageType } : null}
                  onChange={(sel) => handleFilter("storageType", sel?.value)}
                  placeholder={t("Search Storage Type", "Search Storage Type")}
                  isClearable
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <input
                  className="form-control form-control-sm"
                  placeholder={t("Search Model Name", "Model Name")}
                  value={filterRequest.modelName || ""}
                  onChange={(e) => handleFilter("modelName", e.target.value)}
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <input
                  className="form-control form-control-sm"
                  placeholder={t("Search RAM", "RAM")}
                  value={filterRequest.ram || ""}
                  onChange={(e) => handleFilter("ram", e.target.value)}
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <input
                  className="form-control form-control-sm"
                  placeholder={t("Search Storage", "Storage")}
                  value={filterRequest.storage || ""}
                  onChange={(e) => handleFilter("storage", e.target.value)}
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <input
                  className="form-control form-control-sm"
                  placeholder={t("Search OS", "OS")}
                  value={filterRequest.operatingSystem || ""}
                  onChange={(e) => handleFilter("operatingSystem", e.target.value)}
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <input
                  className="form-control form-control-sm"
                  placeholder={t("Search Screen", "Screen")}
                  value={filterRequest.screenSize || ""}
                  onChange={(e) => handleFilter("screenSize", e.target.value)}
                />
              </div>
              <div className="col-6 col-sm-4 col-md-3 col-lg-2">
                <select
                  className="form-select form-select-sm"
                  value={filterRequest.accessories || ""}
                  onChange={(e) => handleFilter("accessories", e.target.value || null)}
                >
                  <option value="">{t("All Accessories", "All Accessories")}</option>
                  <option value="true">{t("With Accessories", "With Accessories")}</option>
                  <option value="false">{t("Without Accessories", "Without Accessories")}</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Grouped Inventory Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-0 table-responsive">
          <table className="table table-hover table-bordered mb-0 align-middle">
            <thead className="table-dark text-nowrap">
              <tr>
                <th style={{ width: 60 }}>#</th>
                <th>{t("Item Name", "Item Name")}</th>
                <th>{t("Brand", "Brand")}</th>
                <th>{t("Model", "Model")}</th>
                <th>{t("Specs", "Specs")}</th>
                <th>{t("Stock", "Stock")}</th>
              </tr>
            </thead>
            <tbody>
              {loadingList && groupedInventory.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    <span className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                    {t("Loading inventory...", "Loading inventory...")}
                  </td>
                </tr>
              ) : groupedInventory.length > 0 ? (
                groupedInventory.map((group, idx) => {
                  const isOpen = openGroupKey === group.groupKey;
                  const specs =
                    [
                      group.ram ? `${group.ram}${group.ramUnit || "GB"}` : null,
                      group.storage ? `${group.storage}${group.storageUnit || "GB"}${group.storageType ? " " + group.storageType : ""}` : null,
                      group.itemColor || null,
                      group.processor || null,
                      group.screenSize || null,
                      group.operatingSystem || null,
                    ]
                      .filter(Boolean)
                      .join(" / ") || "-";
                  const groupTitle = [group.brand, group.modelName].filter(Boolean).join(" ") || group.categoryType || "-";

                  return (
                    <React.Fragment key={group.groupKey || idx}>
                      <tr
                        className={isOpen ? "table-primary bg-opacity-10" : ""}
                        onClick={() => setOpenGroupKey(isOpen ? null : group.groupKey)}
                        style={{ cursor: "pointer" }}
                      >
                        <td className="text-nowrap fw-semibold">
                          <span className="me-1">{isOpen ? "▼" : "▶"}</span>
                          {idx + 1}
                        </td>
                        <td>
                          <div className="fw-semibold">{group.categoryType || "-"}</div>
                          <div className="text-muted small">{group.category || "-"}</div>
                        </td>
                        <td>{group.brand || "-"}</td>
                        <td className="fw-semibold">{group.modelName || "-"}</td>
                        <td className="small">
                          <div>{specs}</div>
                          <AccessoryBadgesRow item={group} compact={true} label={t("Accessories", "Accessories")} />
                        </td>
                        <td className="text-nowrap">
                          <span className="badge bg-success">Avail: {group.availableStock}</span>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan="6" className="bg-light p-2 p-md-3">
                            <div className="card border shadow-none">
                              <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                  <span className="fw-bold text-primary">{groupTitle}</span>
                                  {specs !== "-" && <span className="badge bg-light text-dark border">{specs}</span>}
                                  <span className="badge bg-primary-subtle text-primary">
                                    {group.units.length} {group.units.length === 1 ? "Unit" : "Units"}
                                  </span>
                                </div>
                                <AccessoryBadgesRow item={group} compact={false} label={t("Accessories", "Accessories")} />
                              </div>

                              <div className="table-responsive">
                                <table className="table table-sm table-striped align-middle mb-0">
                                  <thead className="table-light text-nowrap small">
                                    <tr>
                                      <th>#</th>
                                      <th>{t("Item Code", "Item Code")}</th>
                                      <th>{t("Serial / IMEI", "Serial / IMEI")}</th>
                                      <th>{t("Condition", "Condition")}</th>
                                      <th>{t("Description", "Description")}</th>
                                      <th>{t("Qty", "Qty")}</th>
                                      <th className="text-end">{t("Purchase", "Purchase")}</th>
                                      <th className="text-end">{t("Selling", "Selling")}</th>
                                      <th className="text-end">{t("Action", "Action")}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="small">
                                    {group.units.map((u, uIdx) => {
                                      const idTags = getIdentifierTags(u);
                                      return (
                                        <tr key={u.id || uIdx}>
                                          <td>{uIdx + 1}</td>
                                          <td className="text-nowrap">
                                            <Tooltip text={<ItemTooltipContent item={u} t={t} />}>
                                              <span className="badge bg-primary-subtle text-primary" style={{ cursor: "pointer" }}>
                                                {u.itemCode || "-"}
                                              </span>
                                            </Tooltip>
                                          </td>
                                          <td>
                                            {idTags.length > 0 ? (
                                              <div className="d-flex flex-wrap gap-1">
                                                {idTags.map((tag) => (
                                                  <span key={tag.label} className="badge bg-light text-dark border fw-normal">
                                                    <strong>{tag.label}:</strong> {tag.value}
                                                  </span>
                                                ))}
                                              </div>
                                            ) : (
                                              <span className="text-muted">—</span>
                                            )}
                                          </td>
                                          <td>
                                            {u.itemCondition ? (
                                              <span className={`badge ${getConditionBadgeClass(u.itemCondition)}`}>
                                                {u.itemCondition}
                                              </span>
                                            ) : (
                                              "—"
                                            )}
                                          </td>
                                          <td>
                                            <span className="d-inline-block text-truncate" style={{ maxWidth: 160 }} title={u.description || ""}>
                                              {u.description || "—"}
                                            </span>
                                          </td>
                                          <td className="text-nowrap">
                                            {u.category === "Shop Service" ? "—" : `${u.quantity ?? 0} ${u.measureType || ""}`}
                                          </td>
                                          <td className="text-end text-nowrap">{formatInr(u.purchagePrice ?? u.initialPrice ?? 0)}</td>
                                          <td className="text-end fw-semibold text-success text-nowrap">{formatInr(u.sellingPrice ?? 0)}</td>
                                          <td className="text-end text-nowrap">
                                            <button
                                              type="button"
                                              className="btn btn-sm btn-outline-primary py-0 px-2"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setBarcodeModalItem(u);
                                              }}
                                            >
                                              {t("Barcode", "Barcode")}
                                            </button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    {t("No products found", "No products found")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <nav aria-label="Page navigation" className="py-3">
          <ul className="pagination pagination-sm justify-content-center mb-0">
            <li className={`page-item ${previousIndex === 0 ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => handlePagination(previousIndex - 1)}>
                {t("Previous", "Previous")}
              </button>
            </li>
            {(() => {
              const start = Math.max(0, previousIndex - 1);
              return [start, start + 1, start + 2].map((pageIndex) => (
                <li key={pageIndex} className={`page-item ${previousIndex === pageIndex ? "active" : ""}`}>
                  <button type="button" className="page-link" onClick={() => handlePagination(pageIndex)}>
                    {pageIndex + 1}
                  </button>
                </li>
              ));
            })()}
            <li className={`page-item ${rawItems.length === 0 ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => handlePagination(previousIndex + 1)}>
                {t("Next", "Next")}
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <BarcodePreviewModal
        open={Boolean(barcodeModalItem)}
        item={barcodeModalItem}
        branchName={Cookies.get("companyName") || Cookies.get("branchCode") || ""}
        onClose={() => setBarcodeModalItem(null)}
      />
    </div>
  );
};

export default LiveInventory;
