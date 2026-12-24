import React, { useEffect, useState } from "react";
import SuperAdminLayout from "./SuperAdminLayout";
import { superadminRootApi } from "./superadminApi";
import { BASE_URL } from "../redux/config";
import { toast } from "react-toastify";
import { printOrderSlip, downloadOrderSlipPdf } from "../components/orderSlipHelper";

const resolveProductImageUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const parseImagesFromJson = (imagesJson) => {
  if (!imagesJson) return [];
  try {
    const arr = typeof imagesJson === "string" ? JSON.parse(imagesJson) : imagesJson;
    return Array.isArray(arr) ? arr.filter(Boolean).slice(0, 5) : [];
  } catch {
    return [];
  }
};

const DEMO_TIME_SLOTS = [
  "10:00 AM - 11:00 AM",
  "11:00 AM - 12:00 PM",
  "12:00 PM - 01:00 PM",
  "02:00 PM - 03:00 PM",
  "03:00 PM - 04:00 PM",
  "04:00 PM - 05:00 PM",
  "05:00 PM - 06:00 PM",
  "06:00 PM - 07:00 PM",
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
};

const getBadgeStyle = (status) => {
  const s = (status || "").toUpperCase();
  if (["SUCCESS", "ORDER_CONFIRMED", "DELIVERED", "ACTIVATED", "COMPLETED"].includes(s)) {
    return { bg: "#dcfce7", color: "#15803d" };
  }
  if (["FAILED", "CANCELLED"].includes(s)) {
    return { bg: "#fee2e2", color: "#b91c1c" };
  }
  if (["REFUNDED"].includes(s)) {
    return { bg: "#f3e8ff", color: "#7e22ce" };
  }
  if (["PROCESSING", "SHIPPED", "SCHEDULED", "CONTACTED", "ACTIVATION_PENDING"].includes(s)) {
    return { bg: "#dbeafe", color: "#1d4ed8" };
  }
  return { bg: "#fef3c7", color: "#b45309" };
};

const SuperAdminOnline = () => {
  const [activeTab, setActiveTab] = useState("ORDERS"); // ORDERS | DEMOS
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 768 : false);

  // Dashboard Stats
  const [stats, setStats] = useState({});
  const [statsLoading, setStatsLoading] = useState(true);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("ALL");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("DESC");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Order Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState("");
  const [statusRemarks, setStatusRemarks] = useState("");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDestructive, setConfirmDestructive] = useState(null); // { status, remarks }

  // Demo Requests State
  const [demos, setDemos] = useState([]);
  const [demosLoading, setDemosLoading] = useState(false);
  const [demoSearchInput, setDemoSearchInput] = useState("");
  const [debouncedDemoSearch, setDebouncedDemoSearch] = useState("");
  const [demoStatusFilter, setDemoStatusFilter] = useState("ALL");
  const [demoDateFilter, setDemoDateFilter] = useState("ALL");
  const [demoPage, setDemoPage] = useState(0);
  const [demoTotalPages, setDemoTotalPages] = useState(0);
  const [selectedDemo, setSelectedDemo] = useState(null);
  const [demoNextStatus, setDemoNextStatus] = useState("");
  const [demoRemarks, setDemoRemarks] = useState("");
  const [demoScheduleDate, setDemoScheduleDate] = useState("");
  const [demoScheduleTime, setDemoScheduleTime] = useState("");
  const [updatingDemo, setUpdatingDemo] = useState(false);

  // Online Products Catalog State
  const [onlineProducts, setOnlineProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    productName: "",
    productCode: "",
    productType: "HARDWARE",
    platform: "NONE",
    description: "",
    unitPrice: "",
    discountPercent: "0",
    gstPercent: "18",
    deliveryCharge: "0",
    brandsText: "",
    images: [],
    sortOrder: "",
    active: true,
  });

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Debounce searches
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedDemoSearch(demoSearchInput);
      setDemoPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [demoSearchInput]);

  useEffect(() => {
    fetchDashboardStats();
    fetchOnlineProducts();
  }, []);

  useEffect(() => {
    if (activeTab === "ORDERS") {
      fetchOrders();
    } else if (activeTab === "DEMOS") {
      fetchDemos();
    } else if (activeTab === "PRODUCTS") {
      fetchOnlineProducts();
    }
  }, [
    activeTab,
    debouncedSearch,
    paymentStatusFilter,
    orderStatusFilter,
    dateFilter,
    customStart,
    customEnd,
    sortBy,
    sortDir,
    page,
    debouncedDemoSearch,
    demoStatusFilter,
    demoDateFilter,
    demoPage,
  ]);

  const fetchDashboardStats = async () => {
    setStatsLoading(true);
    try {
      const res = await superadminRootApi.get("/online/dashboard");
      setStats(res?.data?.data || {});
    } catch (err) {
      toast.error("Failed to load online dashboard stats.");
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const params = {
        page,
        size: 10,
        sortBy,
        sortDir,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (paymentStatusFilter !== "ALL") params.paymentStatus = paymentStatusFilter;
      if (orderStatusFilter !== "ALL") params.orderStatus = orderStatusFilter;
      if (dateFilter !== "ALL") params.dateFilter = dateFilter;
      if (dateFilter === "CUSTOM") {
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;
      }

      const res = await superadminRootApi.get("/online/orders", { params });
      const data = res?.data?.data || {};
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast.error("Failed to fetch online orders.");
    } finally {
      setOrdersLoading(false);
    }
  };

  const fetchDemos = async () => {
    setDemosLoading(true);
    try {
      const params = { page: demoPage, size: 10 };
      if (debouncedDemoSearch) params.search = debouncedDemoSearch;
      if (demoStatusFilter !== "ALL") params.status = demoStatusFilter;
      if (demoDateFilter !== "ALL") params.dateFilter = demoDateFilter;

      const res = await superadminRootApi.get("/demo-requests", { params });
      const data = res?.data?.data || {};
      setDemos(data.demoRequests || []);
      setDemoTotalPages(data.totalPages || 0);
    } catch (err) {
      toast.error("Failed to fetch demo requests.");
    } finally {
      setDemosLoading(false);
    }
  };

  const handleViewOrder = async (orderId) => {
    setDetailLoading(true);
    setSelectedOrder({ id: orderId });
    try {
      const res = await superadminRootApi.get(`/online/orders/${orderId}`);
      const detail = res?.data?.data;
      setSelectedOrder(detail);
      setNextStatus(detail?.allowedNextStatuses?.[0] || "");
      setStatusRemarks("");
      setCourierName(detail?.courierName || "");
      setTrackingNumber(detail?.trackingNumber || "");
      setTrackingUrl(detail?.trackingUrl || "");
    } catch (err) {
      toast.error("Failed to load order details.");
      setSelectedOrder(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRequestStatusUpdate = () => {
    if (!nextStatus) {
      toast.warning("Please select a status.");
      return;
    }
    if (nextStatus === "SHIPPED") {
      if (!courierName.trim()) {
        toast.warning("Please enter Courier Name before marking as SHIPPED.");
        return;
      }
      if (!trackingNumber.trim()) {
        toast.warning("Please enter Tracking / AWB Number before marking as SHIPPED.");
        return;
      }
    }
    if (["CANCELLED", "REFUNDED"].includes(nextStatus)) {
      setConfirmDestructive({ status: nextStatus, remarks: statusRemarks });
    } else {
      executeStatusUpdate(nextStatus, statusRemarks);
    }
  };

  const executeStatusUpdate = async (statusToSet, remarksToSet) => {
    if (!selectedOrder?.id) return;
    setUpdatingStatus(true);
    try {
      const payload = {
        status: statusToSet,
        remarks: remarksToSet,
      };
      if (statusToSet === "SHIPPED" || courierName.trim() || trackingNumber.trim()) {
        payload.courierName = courierName.trim();
        payload.trackingNumber = trackingNumber.trim();
        if (trackingUrl.trim()) {
          payload.trackingUrl = trackingUrl.trim();
        }
      }
      const res = await superadminRootApi.put(`/online/orders/${selectedOrder.id}/status`, payload);
      const updated = res?.data?.data;
      setSelectedOrder(updated);
      setNextStatus(updated?.allowedNextStatuses?.[0] || "");
      setStatusRemarks("");
      setCourierName(updated?.courierName || "");
      setTrackingNumber(updated?.trackingNumber || "");
      setTrackingUrl(updated?.trackingUrl || "");
      setConfirmDestructive(null);
      toast.success(
        selectedOrder?.email
          ? `Order status updated to ${updated?.orderStatus} & email notification sent!`
          : res?.data?.message || "Order status updated."
      );
      fetchOrders();
      fetchDashboardStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUpdateDemoStatus = async () => {
    if (!selectedDemo?.id || !demoNextStatus) return;
    setUpdatingDemo(true);
    try {
      const payload = {
        status: demoNextStatus,
        remarks: demoRemarks,
      };
      if (demoScheduleDate) payload.preferredDate = demoScheduleDate;
      if (demoScheduleTime) payload.preferredTime = demoScheduleTime;
      const res = await superadminRootApi.put(`/demo-requests/${selectedDemo.id}/status`, payload);
      toast.success(
        demoNextStatus === "SCHEDULED" && selectedDemo.email
          ? `Demo scheduled & confirmation email queued for ${selectedDemo.email}`
          : res?.data?.message || "Demo status updated."
      );
      setSelectedDemo(null);
      fetchDemos();
      fetchDashboardStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update demo status.");
    } finally {
      setUpdatingDemo(false);
    }
  };

  const fetchOnlineProducts = async () => {
    setProductsLoading(true);
    try {
      const res = await superadminRootApi.get("/online/admin/products");
      setOnlineProducts(res?.data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load online products.");
    } finally {
      setProductsLoading(false);
    }
  };

  const parseBrandsTextFromVariants = (variantsJson) => {
    if (!variantsJson) return "";
    try {
      const parsed = typeof variantsJson === "string" ? JSON.parse(variantsJson) : variantsJson;
      const brands = parsed?.brands;
      if (!brands || typeof brands !== "object") return "";
      return Object.entries(brands)
        .map(([brand, models]) =>
          Array.isArray(models) && models.length > 0 ? `${brand}: ${models.join(", ")}` : brand
        )
        .join("; ");
    } catch {
      return "";
    }
  };

  const normalizeCompareKey = (val) => (val || "").trim().replace(/\s+/g, " ").toLowerCase();

  const validateAndBuildVariantsJson = (text, excludeProductId, productsList) => {
    const trimmed = (text || "").trim();
    if (!trimmed) return { variantsJson: "", error: "" };

    const brands = {};
    const seenBrands = new Set();
    const entries = trimmed
      .split(";")
      .map((entry) => entry.trim())
      .filter(Boolean);

    for (const entry of entries) {
      const colonIdx = entry.indexOf(":");
      const rawBrand = colonIdx === -1 ? entry : entry.slice(0, colonIdx);
      const brandName = rawBrand.trim().replace(/\s+/g, " ");
      if (!brandName) continue;

      const brandKey = normalizeCompareKey(brandName);
      if (seenBrands.has(brandKey)) {
        return {
          variantsJson: "",
          error: `Duplicate brand "${brandName}" is not allowed in the same product.`,
        };
      }
      seenBrands.add(brandKey);

      const rawModels = colonIdx === -1 ? [] : entry.slice(colonIdx + 1).split(",");
      const cleanedModels = [];
      const seenModels = new Set();
      for (const m of rawModels) {
        const modelName = m.trim().replace(/\s+/g, " ");
        if (!modelName) continue;
        const modelKey = normalizeCompareKey(modelName);
        if (seenModels.has(modelKey)) {
          return {
            variantsJson: "",
            error: `Duplicate model "${modelName}" under brand "${brandName}" is not allowed.`,
          };
        }
        seenModels.add(modelKey);
        cleanedModels.push(modelName);
      }
      brands[brandName] = cleanedModels;
    }

    // Check cross-product duplicate Brand & Model combination
    for (const other of productsList || []) {
      if (!other || (excludeProductId != null && other.id === excludeProductId)) continue;
      let otherBrands = {};
      try {
        const parsed = typeof other.variantsJson === "string" ? JSON.parse(other.variantsJson) : other.variantsJson;
        if (parsed && typeof parsed.brands === "object" && parsed.brands !== null) {
          otherBrands = parsed.brands;
        }
      } catch {
        otherBrands = {};
      }
      for (const [inBrand, inModels] of Object.entries(brands)) {
        const inBrandKey = normalizeCompareKey(inBrand);
        for (const [otherBrand, otherModels] of Object.entries(otherBrands)) {
          if (inBrandKey !== normalizeCompareKey(otherBrand)) continue;
          const otherModelList = Array.isArray(otherModels) ? otherModels : [];
          if (inModels.length === 0 && otherModelList.length === 0) {
            return {
              variantsJson: "",
              error: `Brand "${inBrand}" already exists in "${other.productName}".`,
            };
          }
          const otherModelKeys = new Set(otherModelList.map(normalizeCompareKey));
          for (const m of inModels) {
            if (otherModelKeys.has(normalizeCompareKey(m))) {
              return {
                variantsJson: "",
                error: `Same Brand "${inBrand}" & Model "${m}" already exists in "${other.productName}".`,
              };
            }
          }
        }
      }
    }

    return {
      variantsJson: Object.keys(brands).length > 0 ? JSON.stringify({ brands }) : "",
      error: "",
    };
  };

  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      productName: "",
      productCode: "",
      productType: "HARDWARE",
      platform: "NONE",
      description: "",
      unitPrice: "",
      discountPercent: "0",
      gstPercent: "18",
      deliveryCharge: "0",
      brandsText: "",
      images: [],
      sortOrder: String((onlineProducts?.length || 0) + 1),
      active: true,
    });
    setShowProductModal(true);
  };

  const openEditProductModal = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      productName: prod.productName || "",
      productCode: prod.productCode || "",
      productType: prod.productType || "HARDWARE",
      platform: prod.platform || "NONE",
      description: prod.description || "",
      unitPrice: prod.unitPrice != null ? String(prod.unitPrice) : "",
      discountPercent: prod.discountPercent != null ? String(prod.discountPercent) : "0",
      gstPercent: prod.gstPercent != null ? String(prod.gstPercent) : "18",
      deliveryCharge: prod.deliveryCharge != null ? String(prod.deliveryCharge) : "0",
      brandsText: parseBrandsTextFromVariants(prod.variantsJson),
      images: parseImagesFromJson(prod.imagesJson),
      sortOrder: prod.sortOrder != null ? String(prod.sortOrder) : "",
      active: prod.active !== false,
    });
    setShowProductModal(true);
  };

  const handleProductPhotosUpload = async (e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0) return;

    const currentImages = Array.isArray(productForm.images) ? productForm.images : [];
    const remainingSlots = 5 - currentImages.length;
    if (remainingSlots <= 0) {
      toast.warning("Maximum 5 photos are already uploaded for this product.");
      return;
    }
    if (fileList.length > remainingSlots) {
      toast.warning(`You can upload at most ${remainingSlots} more photo(s) (max 5 total).`);
      return;
    }

    for (const file of fileList) {
      if (!file.type || !file.type.startsWith("image/")) {
        toast.warning(`"${file.name}" is not a valid image file.`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.warning(`"${file.name}" exceeds 5 MB limit.`);
        return;
      }
    }

    const formData = new FormData();
    fileList.forEach((f) => formData.append("files", f));

    setUploadingPhotos(true);
    try {
      const res = await superadminRootApi.post("/online/admin/products/upload-photos", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const uploadedUrls = res?.data?.data?.urls || [];
      setProductForm((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploadedUrls].slice(0, 5),
      }));
      toast.success(`${uploadedUrls.length} photo(s) uploaded.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to upload product photo(s).");
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleRemoveProductPhoto = (indexToRemove) => {
    setProductForm((prev) => ({
      ...prev,
      images: (prev.images || []).filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSetPrimaryPhoto = (indexToPromote) => {
    if (indexToPromote === 0) return;
    setProductForm((prev) => {
      const next = [...(prev.images || [])];
      const [picked] = next.splice(indexToPromote, 1);
      if (picked) next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const name = productForm.productName.trim();
    if (!name) {
      toast.warning("Product Name is required.");
      return;
    }
    const price = Number(productForm.unitPrice);
    if (productForm.unitPrice === "" || Number.isNaN(price) || price < 0) {
      toast.warning("Please enter a valid Unit Price (0 or above).");
      return;
    }
    const discount = Number(productForm.discountPercent || 0);
    if (Number.isNaN(discount) || discount < 0 || discount > 100) {
      toast.warning("Discount % must be between 0 and 100.");
      return;
    }
    const gst = Number(productForm.gstPercent === "" ? 18 : productForm.gstPercent);
    if (Number.isNaN(gst) || gst < 0 || gst > 100) {
      toast.warning("GST % must be between 0 and 100.");
      return;
    }
    const delivery = Number(productForm.deliveryCharge || 0);
    if (Number.isNaN(delivery) || delivery < 0) {
      toast.warning("Delivery Charge cannot be negative.");
      return;
    }
    let variantsJson = "";
    if (productForm.productType === "HARDWARE") {
      const variantCheck = validateAndBuildVariantsJson(
        productForm.brandsText,
        editingProduct?.id,
        onlineProducts
      );
      if (variantCheck.error) {
        toast.warning(variantCheck.error);
        return;
      }
      variantsJson = variantCheck.variantsJson;
    }
    const imagesList = Array.isArray(productForm.images) ? productForm.images.slice(0, 5) : [];

    const payload = {
      productName: name,
      productCode: productForm.productCode.trim(),
      productType: productForm.productType,
      platform: productForm.productType === "HARDWARE" ? "NONE" : productForm.platform || "NONE",
      description: productForm.description.trim(),
      unitPrice: price,
      discountPercent: discount,
      gstPercent: gst,
      deliveryCharge: productForm.productType === "SOFTWARE" ? 0 : delivery,
      variantsJson,
      imagesJson: JSON.stringify(imagesList),
      sortOrder: productForm.sortOrder !== "" ? Number(productForm.sortOrder) : undefined,
      active: Boolean(productForm.active),
    };

    setSavingProduct(true);
    try {
      if (editingProduct?.id) {
        await superadminRootApi.put(`/online/admin/products/${editingProduct.id}`, payload);
        toast.success("Online product updated successfully!");
      } else {
        await superadminRootApi.post("/online/admin/products", payload);
        toast.success("Online product added successfully!");
      }
      setShowProductModal(false);
      setEditingProduct(null);
      fetchOnlineProducts();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save online product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductStatus = async (prod) => {
    try {
      const nextActive = !prod.active;
      await superadminRootApi.patch(`/online/admin/products/${prod.id}/status`, { active: nextActive });
      toast.success(`Product "${prod.productName}" ${nextActive ? "activated" : "deactivated"}.`);
      fetchOnlineProducts();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update product status.");
    }
  };

  const handleDeleteProduct = async () => {
    if (!confirmDeleteProduct?.id) return;
    setDeletingProduct(true);
    try {
      await superadminRootApi.delete(`/online/admin/products/${confirmDeleteProduct.id}`);
      toast.success(`Online product "${confirmDeleteProduct.productName}" deleted.`);
      setConfirmDeleteProduct(null);
      fetchOnlineProducts();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete online product.");
    } finally {
      setDeletingProduct(false);
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(col);
      setSortDir("DESC");
    }
    setPage(0);
  };

  const summaryCards = [
    { label: "Total Orders", value: stats.totalOrders || 0, color: "#2563eb", bg: "#eff6ff", icon: "fa-shopping-bag" },
    { label: "Pending Orders", value: stats.pendingOrders || 0, color: "#f59e0b", bg: "#fffbeb", icon: "fa-clock-o" },
    { label: "Paid Orders", value: stats.paidOrders || 0, color: "#10b981", bg: "#ecfdf5", icon: "fa-check-circle" },
    { label: "Processing Orders", value: stats.processingOrders || 0, color: "#0284c7", bg: "#e0f2fe", icon: "fa-cogs" },
    { label: "Completed Orders", value: stats.completedOrders || 0, color: "#16a34a", bg: "#dcfce7", icon: "fa-trophy" },
    { label: "Cancelled Orders", value: stats.cancelledOrders || 0, color: "#dc2626", bg: "#fee2e2", icon: "fa-times-circle" },
    { label: "Today's Orders", value: stats.todaysOrders || 0, color: "#7c3aed", bg: "#f5f3ff", icon: "fa-calendar" },
    { label: "Today's Revenue", value: formatCurrency(stats.todaysRevenue || 0), color: "#0f766e", bg: "#ccfbf1", icon: "fa-inr" },
  ];

  return (
    <SuperAdminLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.55rem", fontWeight: 700, color: "#1e293b", margin: 0 }}>
            Online Orders &amp; Demo Requests
          </h2>
          <p style={{ color: "#64748b", margin: "0.25rem 0 0", fontSize: "0.85rem" }}>
            Manage website hardware/software orders, Razorpay payments, and free demo inquiries
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={openAddProductModal}
            style={{
              backgroundColor: "#2563eb",
              border: "none",
              borderRadius: "8px",
              padding: "0.45rem 0.95rem",
              fontWeight: 600,
              fontSize: "0.85rem",
              color: "#ffffff",
              cursor: "pointer",
            }}
          >
            <i className="fa fa-plus me-1" /> Add Online Product
          </button>
          <button
            onClick={() => {
              fetchDashboardStats();
              if (activeTab === "ORDERS") fetchOrders();
              else if (activeTab === "DEMOS") fetchDemos();
              else fetchOnlineProducts();
            }}
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "0.45rem 0.9rem",
              fontWeight: 600,
              fontSize: "0.85rem",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <i className={`fa fa-refresh ${statsLoading ? "fa-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {/* 8 Summary Dashboard Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          gap: "0.9rem",
          marginBottom: "1.25rem",
        }}
      >
        {summaryCards.map((c) => (
          <div
            key={c.label}
            style={{
              backgroundColor: "#ffffff",
              padding: "1rem 1.15rem",
              borderRadius: "12px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              borderLeft: `5px solid ${c.color}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                {c.label}
              </div>
              <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
                {c.value}
              </div>
            </div>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                backgroundColor: c.bg,
                color: c.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.1rem",
                flexShrink: 0,
              }}
            >
              <i className={`fa ${c.icon}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <button
          onClick={() => setActiveTab("ORDERS")}
          style={{
            padding: "0.55rem 1.15rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            backgroundColor: activeTab === "ORDERS" ? "#2563eb" : "#ffffff",
            color: activeTab === "ORDERS" ? "#ffffff" : "#475569",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          <i className="fa fa-shopping-cart me-2" />
          Online Orders ({stats.totalOrders || 0})
        </button>
        <button
          onClick={() => setActiveTab("DEMOS")}
          style={{
            padding: "0.55rem 1.15rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            backgroundColor: activeTab === "DEMOS" ? "#2563eb" : "#ffffff",
            color: activeTab === "DEMOS" ? "#ffffff" : "#475569",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          <i className="fa fa-laptop me-2" />
          Demo Requests ({stats.totalDemos || 0})
          {(stats.newDemos || 0) > 0 && (
            <span className="badge bg-warning text-dark ms-2">{stats.newDemos} New</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("PRODUCTS")}
          style={{
            padding: "0.55rem 1.15rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            backgroundColor: activeTab === "PRODUCTS" ? "#2563eb" : "#ffffff",
            color: activeTab === "PRODUCTS" ? "#ffffff" : "#475569",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          <i className="fa fa-cubes me-2" />
          Online Products ({onlineProducts.length})
        </button>
      </div>

      {/* ================= ORDERS TAB ================= */}
      {activeTab === "ORDERS" && (
        <>
          {/* Filters */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "1rem",
              marginBottom: "1rem",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-4">
                <label className="form-label small fw-bold mb-1">Search</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Order ID, Name, Mobile, Email, Payment ID..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              <div className="col-6 col-md-2">
                <label className="form-label small fw-bold mb-1">Payment Status</label>
                <select
                  className="form-select form-select-sm"
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="SUCCESS">Success</option>
                  <option value="FAILED">Failed</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div className="col-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Order Status</label>
                <select
                  className="form-select form-select-sm"
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="SHIPPED">Shipped</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="ACTIVATION_PENDING">Activation Pending</option>
                  <option value="ACTIVATED">Activated</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label className="form-label small fw-bold mb-1">Date Filter</label>
                <select
                  className="form-select form-select-sm"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="ALL">All Dates</option>
                  <option value="TODAY">Today</option>
                  <option value="YESTERDAY">Yesterday</option>
                  <option value="LAST_7_DAYS">Last 7 Days</option>
                  <option value="LAST_30_DAYS">Last 30 Days</option>
                  <option value="CUSTOM">Custom Date Range</option>
                </select>
              </div>

              {dateFilter === "CUSTOM" && (
                <>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-bold mb-1">Start Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={customStart}
                      onChange={(e) => {
                        setCustomStart(e.target.value);
                        setPage(0);
                      }}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-bold mb-1">End Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={customEnd}
                      onChange={(e) => {
                        setCustomEnd(e.target.value);
                        setPage(0);
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Orders List: Mobile Cards vs Desktop Table */}
          {ordersLoading ? (
            <div className="bg-white rounded-3 p-5 text-center shadow-sm">
              <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              <p className="text-muted mt-2 mb-0">Loading online orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-3 p-5 text-center shadow-sm text-muted">
              No online orders found matching your filters.
            </div>
          ) : isMobile ? (
            <div className="d-flex flex-column gap-2">
              {orders.map((o) => {
                const pStyle = getBadgeStyle(o.paymentStatus);
                const oStyle = getBadgeStyle(o.orderStatus);
                return (
                  <div key={o.id} className="bg-white rounded-3 p-3 shadow-sm border">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <strong className="text-primary">{o.orderNumber}</strong>
                        <div className="small text-muted">{formatDate(o.createdAt)}</div>
                      </div>
                      <strong className="text-dark">{formatCurrency(o.totalAmount)}</strong>
                    </div>
                    <div className="small mb-2">
                      <div><strong>{o.customerName}</strong> {o.companyName ? `(${o.companyName})` : ""}</div>
                      <div className="text-muted">{o.mobile}</div>
                      <div className="text-muted mt-1">{(o.productSummaries || []).join(", ")}</div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <div className="d-flex gap-1 flex-wrap">
                        <span style={{ background: pStyle.bg, color: pStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                          {o.paymentStatus}
                        </span>
                        <span style={{ background: oStyle.bg, color: oStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                          {o.orderStatus}
                        </span>
                      </div>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ minHeight: "36px" }}
                        onClick={() => handleViewOrder(o.id)}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", overflow: "hidden" }}>
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0" style={{ fontSize: "0.82rem" }}>
                  <thead className="table-light">
                    <tr>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("orderNumber")}>
                        Order ID {sortBy === "orderNumber" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("createdAt")}>
                        Order Date {sortBy === "createdAt" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("customerName")}>
                        Customer Name
                      </th>
                      <th>Company</th>
                      <th>Mobile</th>
                      <th>Products</th>
                      <th style={{ cursor: "pointer" }} onClick={() => toggleSort("totalAmount")}>
                        Amount {sortBy === "totalAmount" ? (sortDir === "ASC" ? "↑" : "↓") : ""}
                      </th>
                      <th>Payment Status</th>
                      <th>Order Status</th>
                      <th>Payment ID</th>
                      <th>Source</th>
                      <th>Created Date</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => {
                      const pStyle = getBadgeStyle(o.paymentStatus);
                      const oStyle = getBadgeStyle(o.orderStatus);
                      return (
                        <tr key={o.id}>
                          <td className="fw-bold text-primary text-nowrap">{o.orderNumber}</td>
                          <td className="text-nowrap">{formatDate(o.orderDate)}</td>
                          <td className="fw-semibold">{o.customerName}</td>
                          <td>{o.companyName || "-"}</td>
                          <td>{o.mobile}</td>
                          <td style={{ maxWidth: "220px" }}>
                            {(o.productSummaries || []).map((ps, i) => (
                              <div key={i} className="text-truncate" title={ps}>
                                {ps}
                              </div>
                            ))}
                          </td>
                          <td className="fw-bold text-nowrap">{formatCurrency(o.totalAmount)}</td>
                          <td>
                            <span style={{ background: pStyle.bg, color: pStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                              {o.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <span style={{ background: oStyle.bg, color: oStyle.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600, whiteSpace: "nowrap" }}>
                              {o.orderStatus}
                            </span>
                          </td>
                          <td className="font-monospace" style={{ fontSize: "11px" }}>{o.paymentId || "-"}</td>
                          <td>
                            <span className="badge bg-light text-dark border">{o.source || "WEB_ONLINE"}</span>
                          </td>
                          <td className="text-nowrap">{formatDate(o.createdAt)}</td>
                          <td className="text-center">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleViewOrder(o.id)}
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 0 && (
            <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
              <small className="text-muted">
                Showing page {page + 1} of {totalPages} ({totalElements} orders)
              </small>
              <div className="btn-group btn-group-sm">
                <button
                  className="btn btn-outline-secondary"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-outline-secondary"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= DEMO REQUESTS TAB ================= */}
      {activeTab === "DEMOS" && (
        <>
          <div className="bg-white rounded-3 p-3 mb-3 shadow-sm">
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-5">
                <label className="form-label small fw-bold mb-1">Search Demo Requests</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Request ID, Name, Company, Mobile, Email, City..."
                  value={demoSearchInput}
                  onChange={(e) => setDemoSearchInput(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-bold mb-1">Status</label>
                <select
                  className="form-select form-select-sm"
                  value={demoStatusFilter}
                  onChange={(e) => {
                    setDemoStatusFilter(e.target.value);
                    setDemoPage(0);
                  }}
                >
                  <option value="ALL">All</option>
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small fw-bold mb-1">Date Filter</label>
                <select
                  className="form-select form-select-sm"
                  value={demoDateFilter}
                  onChange={(e) => {
                    setDemoDateFilter(e.target.value);
                    setDemoPage(0);
                  }}
                >
                  <option value="ALL">All Dates</option>
                  <option value="TODAY">Today</option>
                  <option value="YESTERDAY">Yesterday</option>
                  <option value="LAST_7_DAYS">Last 7 Days</option>
                  <option value="LAST_30_DAYS">Last 30 Days</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3 shadow-sm overflow-hidden">
            {demosLoading ? (
              <div className="p-5 text-center">
                <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              </div>
            ) : demos.length === 0 ? (
              <div className="p-5 text-center text-muted">No demo requests found.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0" style={{ fontSize: "0.83rem" }}>
                  <thead className="table-light">
                    <tr>
                      <th>Request ID</th>
                      <th>Customer</th>
                      <th>Company</th>
                      <th>Mobile / WhatsApp</th>
                      <th>Location</th>
                      <th>Preferred Schedule</th>
                      <th>Demo Mode</th>
                      <th>Status</th>
                      <th>Created At</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demos.map((d) => {
                      const st = getBadgeStyle(d.status);
                      return (
                        <tr key={d.id}>
                          <td className="fw-bold text-primary text-nowrap">{d.requestNumber}</td>
                          <td>
                            <div className="fw-semibold">{d.name}</div>
                            <small className="text-muted">{d.email || "-"}</small>
                          </td>
                          <td>{d.companyName || "-"}</td>
                          <td>
                            <div>{d.mobile}</div>
                            {d.whatsapp && d.whatsapp !== d.mobile && (
                              <small className="text-success">WA: {d.whatsapp}</small>
                            )}
                          </td>
                          <td>
                            <div>{[d.city, d.state].filter(Boolean).join(", ") || "-"}</div>
                            {d.address && (
                              <small className="text-muted text-truncate d-block" style={{ maxWidth: "180px" }} title={d.address}>
                                {d.address}
                              </small>
                            )}
                          </td>
                          <td className="text-nowrap">
                            {d.preferredDate || "-"} {d.preferredTime ? `(${d.preferredTime})` : ""}
                          </td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                background: (d.demoMode || "").toLowerCase() === "offline" ? "#fef3c7" : "#dbeafe",
                                color: (d.demoMode || "").toLowerCase() === "offline" ? "#92400e" : "#1e40af",
                                fontWeight: 600,
                              }}
                            >
                              {d.demoMode || d.productInterest || "Online"}
                            </span>
                          </td>
                          <td>
                            <span style={{ background: st.bg, color: st.color, padding: "2px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: 600 }}>
                              {d.status}
                            </span>
                          </td>
                          <td className="text-nowrap">{formatDate(d.createdAt)}</td>
                          <td className="text-center">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => {
                                setSelectedDemo(d);
                                setDemoNextStatus(d.status);
                                setDemoRemarks(d.remarks || "");
                                setDemoScheduleDate(d.preferredDate || "");
                                setDemoScheduleTime(d.preferredTime || "");
                              }}
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {demoTotalPages > 1 && (
            <div className="d-flex justify-content-end mt-3">
              <div className="btn-group btn-group-sm">
                <button
                  className="btn btn-outline-secondary"
                  disabled={demoPage === 0}
                  onClick={() => setDemoPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-outline-secondary"
                  disabled={demoPage + 1 >= demoTotalPages}
                  onClick={() => setDemoPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= ONLINE PRODUCTS TAB ================= */}
      {activeTab === "PRODUCTS" && (
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "1rem 1.25rem",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}
          >
            <div>
              <h5 style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>Online Products Catalog</h5>
              <small style={{ color: "#64748b" }}>
                Add or edit hardware &amp; software products shown on the public Book Order page
              </small>
            </div>
            <button
              className="btn btn-primary btn-sm fw-bold px-3"
              onClick={openAddProductModal}
            >
              <i className="fa fa-plus me-1" /> Add Online Product
            </button>
          </div>

          <div className="table-responsive" style={{ overflowX: "auto" }}>
            <table className="table table-hover align-middle mb-0" style={{ fontSize: "0.86rem" }}>
              <thead className="table-light">
                <tr>
                  <th style={{ width: "55px" }}>Order</th>
                  <th>Product</th>
                  <th>Type / Platform</th>
                  <th className="text-end">Unit Price</th>
                  <th className="text-end">Discount</th>
                  <th className="text-end">GST</th>
                  <th className="text-end">Delivery</th>
                  <th>Variants / Brands</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {productsLoading ? (
                  <tr>
                    <td colSpan={10} className="text-center py-4 text-muted">
                      Loading online products...
                    </td>
                  </tr>
                ) : onlineProducts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-4 text-muted">
                      No online products configured yet. Click &ldquo;Add Online Product&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  onlineProducts.map((prod) => {
                    const variantsSummary = parseBrandsTextFromVariants(prod.variantsJson);
                    const prodImages = parseImagesFromJson(prod.imagesJson);
                    return (
                      <tr key={prod.id}>
                        <td className="fw-bold text-muted">{prod.sortOrder ?? "-"}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {prodImages.length > 0 && (
                              <div className="position-relative flex-shrink-0">
                                <img
                                  src={resolveProductImageUrl(prodImages[0])}
                                  alt={prod.productName}
                                  style={{
                                    width: "44px",
                                    height: "44px",
                                    objectFit: "cover",
                                    borderRadius: "8px",
                                    border: "1px solid #cbd5e1",
                                  }}
                                />
                                {prodImages.length > 1 && (
                                  <span
                                    className="badge bg-dark"
                                    style={{
                                      position: "absolute",
                                      bottom: "-4px",
                                      right: "-4px",
                                      fontSize: "0.62rem",
                                      padding: "2px 4px",
                                    }}
                                  >
                                    +{prodImages.length - 1}
                                  </span>
                                )}
                              </div>
                            )}
                            <div>
                              <div className="fw-bold text-dark">{prod.productName}</div>
                              <div className="text-muted small">
                                <code>{prod.productCode}</code>
                                {prod.description ? ` — ${prod.description}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              prod.productType === "HARDWARE" ? "bg-info text-dark" : "bg-primary"
                            }`}
                          >
                            {prod.productType}
                          </span>
                          {prod.platform && prod.platform !== "NONE" && (
                            <span className="badge bg-light text-dark border ms-1">{prod.platform}</span>
                          )}
                        </td>
                        <td className="text-end fw-semibold">{formatCurrency(prod.unitPrice)}</td>
                        <td className="text-end">{prod.discountPercent || 0}%</td>
                        <td className="text-end">{prod.gstPercent ?? 18}%</td>
                        <td className="text-end">
                          {prod.productType === "SOFTWARE"
                            ? "Free"
                            : formatCurrency(prod.deliveryCharge || 0)}
                        </td>
                        <td style={{ maxWidth: "220px" }}>
                          {variantsSummary ? (
                            <span className="small text-secondary">{variantsSummary}</span>
                          ) : (
                            <span className="text-muted small">-</span>
                          )}
                        </td>
                        <td>
                          <span
                            style={{
                              padding: "0.22rem 0.6rem",
                              borderRadius: "999px",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              backgroundColor: prod.active ? "#dcfce7" : "#fee2e2",
                              color: prod.active ? "#15803d" : "#b91c1c",
                            }}
                          >
                            {prod.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="text-end text-nowrap">
                          <button
                            className="btn btn-outline-primary btn-sm me-1"
                            onClick={() => openEditProductModal(prod)}
                            title="Edit product"
                          >
                            <i className="fa fa-pencil me-1" /> Edit
                          </button>
                          <button
                            className={`btn btn-sm me-1 ${
                              prod.active ? "btn-outline-warning" : "btn-outline-success"
                            }`}
                            onClick={() => handleToggleProductStatus(prod)}
                            title={prod.active ? "Deactivate product" : "Activate product"}
                          >
                            {prod.active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => setConfirmDeleteProduct(prod)}
                            title="Delete product"
                          >
                            <i className="fa fa-trash me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= ORDER DETAILS MODAL ================= */}
      {selectedOrder && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1060,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px",
          }}
        >
          <div className="bg-white rounded-4 shadow-lg w-100" style={{ maxWidth: "920px", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex justify-content-between align-items-center p-3 px-4 border-bottom sticky-top bg-white">
              <div>
                <h5 className="fw-bold mb-0">
                  Order Details {selectedOrder.orderNumber ? `— ${selectedOrder.orderNumber}` : ""}
                </h5>
                <small className="text-muted">{selectedOrder.orderType || ""}</small>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {selectedOrder.orderNumber && !detailLoading && (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => printOrderSlip(selectedOrder)}
                    >
                      Print Slip
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      onClick={() => downloadOrderSlipPdf(selectedOrder)}
                    >
                      Download PDF
                    </button>
                  </>
                )}
                <button className="btn btn-light btn-sm" onClick={() => setSelectedOrder(null)}>
                  &times; Close
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="p-5 text-center">
                <i className="fa fa-spinner fa-spin fa-2x text-primary" />
              </div>
            ) : (
              <div className="p-3 p-md-4">
                <div className="row g-3 mb-3">
                  {/* Customer Info */}
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100 bg-light">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Customer Information</h6>
                      <div className="small">
                        <div><strong>Name:</strong> {selectedOrder.customerName}</div>
                        <div><strong>Company:</strong> {selectedOrder.companyName || "-"}</div>
                        <div><strong>Mobile:</strong> {selectedOrder.mobile}</div>
                        <div><strong>WhatsApp:</strong> {selectedOrder.whatsapp || "-"}</div>
                        <div><strong>Email:</strong> {selectedOrder.email || "-"}</div>
                        <div>
                          <strong>Address:</strong>{" "}
                          {[selectedOrder.address, selectedOrder.city, selectedOrder.state, selectedOrder.pincode]
                            .filter(Boolean)
                            .join(", ") || "-"}
                        </div>
                        <div><strong>GST:</strong> {selectedOrder.gstNumber || "-"}</div>
                        {selectedOrder.additionalRequirement && (
                          <div><strong>Notes:</strong> {selectedOrder.additionalRequirement}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Payment Info */}
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100 bg-light">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Payment Information</h6>
                      <div className="small">
                        <div><strong>Payment ID:</strong> <code>{selectedOrder.paymentId || "-"}</code></div>
                        <div>
                          <strong>Transaction ID:</strong>{" "}
                          <code>{selectedOrder.payments?.[0]?.transactionId || selectedOrder.paymentId || "-"}</code>
                        </div>
                        <div><strong>Gateway:</strong> {selectedOrder.payments?.[0]?.gateway || "RAZORPAY"}</div>
                        <div><strong>Payment Status:</strong> <strong>{selectedOrder.paymentStatus}</strong></div>
                        <div>
                          <strong>Payment Date:</strong>{" "}
                          {formatDate(selectedOrder.payments?.[0]?.paymentTimestamp || selectedOrder.payments?.[0]?.createdAt)}
                        </div>
                        <div><strong>Amount:</strong> <strong className="text-success">{formatCurrency(selectedOrder.totalAmount)}</strong></div>
                      </div>
                    </div>
                  </div>
                </div>

                {(selectedOrder.courierName || selectedOrder.trackingNumber) && (
                  <div className="border border-primary border-opacity-25 rounded-3 p-3 mb-3" style={{ background: "#eff6ff" }}>
                    <h6 className="fw-bold text-primary small text-uppercase mb-2">
                      <i className="fa fa-truck me-1" />
                      Courier & Shipping Details
                    </h6>
                    <div className="row g-2 small">
                      <div className="col-12 col-sm-4">
                        <strong>Courier Partner:</strong> {selectedOrder.courierName || "-"}
                      </div>
                      <div className="col-12 col-sm-4">
                        <strong>Tracking / AWB #:</strong> <code>{selectedOrder.trackingNumber || "-"}</code>
                      </div>
                      <div className="col-12 col-sm-4">
                        <strong>Dispatched:</strong> {selectedOrder.shippedAt ? formatDate(selectedOrder.shippedAt) : "-"}
                      </div>
                      {selectedOrder.trackingUrl && (
                        <div className="col-12">
                          <strong>Tracking Link:</strong>{" "}
                          <a href={selectedOrder.trackingUrl} target="_blank" rel="noreferrer">
                            {selectedOrder.trackingUrl}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Order Items & Price Breakdown */}
                <div className="border rounded-3 p-3 mb-3">
                  <h6 className="fw-bold text-primary small text-uppercase mb-2">Order Information</h6>
                  <div className="table-responsive">
                    <table className="table table-sm mb-2" style={{ fontSize: "0.82rem" }}>
                      <thead className="table-light">
                        <tr>
                          <th>Product</th>
                          <th>Details / Variant</th>
                          <th className="text-center">Qty</th>
                          <th className="text-end">Unit Price</th>
                          <th className="text-end">Discount</th>
                          <th className="text-end">GST</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedOrder.items || []).map((item) => (
                          <tr key={item.id}>
                            <td className="fw-semibold">{item.productName}</td>
                            <td>
                              {item.productType}
                              {item.platform && item.platform !== "NONE" ? ` • ${item.platform}` : ""}
                              {item.brand ? ` • ${item.brand} ${item.model || ""}` : ""}
                              {item.configuration ? ` (${item.configuration})` : ""}
                            </td>
                            <td className="text-center">{item.quantity}</td>
                            <td className="text-end">{formatCurrency(item.unitPrice)}</td>
                            <td className="text-end text-success">{formatCurrency(item.discountAmount)}</td>
                            <td className="text-end">{formatCurrency(item.taxAmount)}</td>
                            <td className="text-end fw-bold">{formatCurrency(item.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="d-flex justify-content-end gap-4 flex-wrap small pt-2 border-top">
                    <span>Subtotal: <strong>{formatCurrency(selectedOrder.subtotal)}</strong></span>
                    <span>Discount: <strong className="text-success">- {formatCurrency(selectedOrder.discount)}</strong></span>
                    <span>GST: <strong>{formatCurrency(selectedOrder.tax)}</strong></span>
                    <span>Delivery: <strong>{formatCurrency(selectedOrder.deliveryCharge)}</strong></span>
                    <span>Total: <strong className="text-primary fs-6">{formatCurrency(selectedOrder.totalAmount)}</strong></span>
                  </div>
                </div>

                {/* Order Status Update + History */}
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Update Order Status</h6>
                      <div className="small mb-2">
                        Current Status:{" "}
                        <span className="badge bg-primary">{selectedOrder.orderStatus}</span>
                        {selectedOrder.updatedBy && (
                          <span className="text-muted ms-2">by {selectedOrder.updatedBy}</span>
                        )}
                      </div>

                      {selectedOrder.allowedNextStatuses && selectedOrder.allowedNextStatuses.length > 0 ? (
                        <>
                          <select
                            className="form-select form-select-sm mb-2"
                            value={nextStatus}
                            onChange={(e) => setNextStatus(e.target.value)}
                          >
                            {selectedOrder.allowedNextStatuses.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          {nextStatus === "SHIPPED" && (
                            <div className="bg-light border rounded-2 p-2 mb-2">
                              <div className="small fw-bold text-primary mb-1">
                                <i className="fa fa-truck me-1" />
                                Courier & Dispatch Details
                              </div>
                              <input
                                type="text"
                                className="form-control form-control-sm mb-2"
                                placeholder="Courier Name * (e.g. Delhivery, BlueDart, DTDC)"
                                value={courierName}
                                onChange={(e) => setCourierName(e.target.value)}
                              />
                              <input
                                type="text"
                                className="form-control form-control-sm mb-2"
                                placeholder="Tracking / AWB Number *"
                                value={trackingNumber}
                                onChange={(e) => setTrackingNumber(e.target.value)}
                              />
                              <input
                                type="url"
                                className="form-control form-control-sm"
                                placeholder="Tracking Link / URL (optional)"
                                value={trackingUrl}
                                onChange={(e) => setTrackingUrl(e.target.value)}
                              />
                            </div>
                          )}

                          <input
                            type="text"
                            className="form-control form-control-sm mb-2"
                            placeholder="Remarks (optional)"
                            value={statusRemarks}
                            onChange={(e) => setStatusRemarks(e.target.value)}
                          />
                          {selectedOrder.email && (
                            <div className="small text-muted mb-2" style={{ fontSize: "11px" }}>
                              <i className="fa fa-envelope me-1 text-primary" />
                              Email notification{nextStatus === "SHIPPED" ? " with courier tracking" : ""} will be sent to{" "}
                              <strong>{selectedOrder.email}</strong>.
                            </div>
                          )}
                          <button
                            className={`btn btn-sm w-100 ${
                              ["CANCELLED", "REFUNDED"].includes(nextStatus) ? "btn-danger" : "btn-primary"
                            }`}
                            disabled={updatingStatus}
                            onClick={handleRequestStatusUpdate}
                          >
                            {updatingStatus ? "Updating..." : "Update Order Status"}
                          </button>
                        </>
                      ) : (
                        <div className="text-muted small">This order has reached a terminal status.</div>
                      )}
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div className="border rounded-3 p-3 h-100">
                      <h6 className="fw-bold text-primary small text-uppercase mb-2">Status History</h6>
                      <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                        {(selectedOrder.statusHistory || []).map((h) => (
                          <div key={h.id} className="border-start border-2 border-primary ps-2 mb-2 small">
                            <div className="fw-bold">{h.status}</div>
                            <div className="text-muted">{h.remarks}</div>
                            <div className="text-muted" style={{ fontSize: "11px" }}>
                              {h.changedBy} • {formatDate(h.changedAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Destructive Action Confirmation Dialog */}
      {confirmDestructive && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1070,
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div className="bg-white rounded-4 shadow-lg p-4" style={{ maxWidth: "420px", width: "100%" }}>
            <h5 className="fw-bold text-danger mb-2">Confirm {confirmDestructive.status}</h5>
            <p className="small text-muted mb-3">
              Are you sure you want to mark order <strong>{selectedOrder?.orderNumber}</strong> as{" "}
              <strong>{confirmDestructive.status}</strong>? This action is audited and cannot be easily undone.
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-light border btn-sm px-3"
                disabled={updatingStatus}
                onClick={() => setConfirmDestructive(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger btn-sm px-3"
                disabled={updatingStatus}
                onClick={() => executeStatusUpdate(confirmDestructive.status, confirmDestructive.remarks)}
              >
                {updatingStatus ? "Processing..." : `Yes, Mark ${confirmDestructive.status}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demo Manage Modal */}
      {selectedDemo && (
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
          <div className="bg-white rounded-4 shadow-lg p-4" style={{ maxWidth: "500px", width: "100%" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Demo Request {selectedDemo.requestNumber}</h5>
              <button className="btn btn-light btn-sm" onClick={() => setSelectedDemo(null)}>
                &times;
              </button>
            </div>
            <div className="small bg-light rounded-3 p-3 mb-3">
              <div><strong>Name:</strong> {selectedDemo.name}</div>
              <div><strong>Company:</strong> {selectedDemo.companyName || "-"}</div>
              <div><strong>Mobile:</strong> {selectedDemo.mobile} | <strong>WA:</strong> {selectedDemo.whatsapp || "-"}</div>
              <div><strong>Email:</strong> {selectedDemo.email || "-"}</div>
              <div><strong>Address:</strong> {[selectedDemo.address, selectedDemo.city, selectedDemo.state].filter(Boolean).join(", ") || "-"}</div>
              <div><strong>Demo Mode:</strong> {selectedDemo.demoMode || selectedDemo.productInterest || "Online"}</div>
              <div><strong>Schedule:</strong> {selectedDemo.preferredDate || "-"} {selectedDemo.preferredTime || ""}</div>
              <div><strong>Message:</strong> {selectedDemo.message || "-"}</div>
            </div>
            <label className="form-label small fw-bold mb-1">Update Status</label>
            <select
              className="form-select form-select-sm mb-2"
              value={demoNextStatus}
              onChange={(e) => setDemoNextStatus(e.target.value)}
            >
              {["NEW", "CONTACTED", "SCHEDULED", "COMPLETED", "CANCELLED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {demoNextStatus === "SCHEDULED" && (
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-bold mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={demoScheduleDate}
                    onChange={(e) => setDemoScheduleDate(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold mb-1">Scheduled Time Slot</label>
                  <select
                    className="form-select form-select-sm"
                    value={demoScheduleTime}
                    onChange={(e) => setDemoScheduleTime(e.target.value)}
                  >
                    <option value="">-- Select Time Slot --</option>
                    {demoScheduleTime && !DEMO_TIME_SLOTS.includes(demoScheduleTime) && (
                      <option value={demoScheduleTime}>{demoScheduleTime}</option>
                    )}
                    {DEMO_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedDemo.email && (
                  <div className="col-12">
                    <div className="small text-primary bg-light border rounded-2 px-2 py-1">
                      <i className="fa fa-envelope me-1" />
                      Schedule details email will be sent to <strong>{selectedDemo.email}</strong>.
                    </div>
                  </div>
                )}
              </div>
            )}

            <label className="form-label small fw-bold mb-1">Remarks / Schedule Notes</label>
            <textarea
              className="form-control form-control-sm mb-3"
              rows={2}
              value={demoRemarks}
              onChange={(e) => setDemoRemarks(e.target.value)}
              placeholder="Meeting link, specialist name, or demo schedule confirmation..."
            />
            <div className="d-flex justify-content-end gap-2">
              <button className="btn btn-light border btn-sm" onClick={() => setSelectedDemo(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm px-3"
                disabled={updatingDemo}
                onClick={handleUpdateDemoStatus}
              >
                {updatingDemo ? "Saving..." : "Save Status"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ADD / EDIT ONLINE PRODUCT MODAL ================= */}
      {showProductModal && (() => {
        const liveBrandsError =
          productForm.productType === "HARDWARE"
            ? validateAndBuildVariantsJson(productForm.brandsText, editingProduct?.id, onlineProducts).error
            : "";
        return (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1070,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => !savingProduct && setShowProductModal(false)}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "620px",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "1.35rem",
              boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h5 className="fw-bold mb-0">
                <i className="fa fa-cube text-primary me-2" />
                {editingProduct ? `Edit Product — ${editingProduct.productName}` : "Add Online Product"}
              </h5>
              <button
                className="btn btn-sm btn-light"
                disabled={savingProduct}
                onClick={() => setShowProductModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="row g-2 mb-2">
                <div className="col-md-7">
                  <label className="form-label small fw-bold mb-1">Product Name *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={productForm.productName}
                    onChange={(e) => setProductForm((f) => ({ ...f, productName: e.target.value }))}
                    placeholder="e.g. Bluetooth Barcode Scanner"
                    required
                  />
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-bold mb-1">
                    Product Code {editingProduct ? "(Locked)" : "(Optional)"}
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={productForm.productCode}
                    disabled={Boolean(editingProduct)}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, productCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="Auto-generated if empty"
                  />
                </div>
              </div>

              <div className="row g-2 mb-2">
                <div className="col-md-4">
                  <label className="form-label small fw-bold mb-1">Product Type *</label>
                  <select
                    className="form-select form-select-sm"
                    value={productForm.productType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setProductForm((f) => ({
                        ...f,
                        productType: nextType,
                        platform: nextType === "HARDWARE" ? "NONE" : f.platform === "NONE" ? "DESKTOP" : f.platform,
                        deliveryCharge: nextType === "SOFTWARE" ? "0" : f.deliveryCharge,
                      }));
                    }}
                  >
                    <option value="HARDWARE">HARDWARE</option>
                    <option value="SOFTWARE">SOFTWARE</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-bold mb-1">Platform</label>
                  <select
                    className="form-select form-select-sm"
                    value={productForm.productType === "HARDWARE" ? "NONE" : productForm.platform}
                    disabled={productForm.productType === "HARDWARE"}
                    onChange={(e) => setProductForm((f) => ({ ...f, platform: e.target.value }))}
                  >
                    <option value="NONE">NONE</option>
                    <option value="DESKTOP">DESKTOP</option>
                    <option value="ANDROID">ANDROID</option>
                    <option value="IOS">IOS</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-bold mb-1">Display Order</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control form-control-sm"
                    value={productForm.sortOrder}
                    onChange={(e) => setProductForm((f) => ({ ...f, sortOrder: e.target.value }))}
                    placeholder="e.g. 7"
                  />
                </div>
              </div>

              <div className="row g-2 mb-2">
                <div className="col-md-3 col-6">
                  <label className="form-label small fw-bold mb-1">Unit Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control form-control-sm"
                    value={productForm.unitPrice}
                    onChange={(e) => setProductForm((f) => ({ ...f, unitPrice: e.target.value }))}
                    placeholder="e.g. 4500"
                    required
                  />
                </div>
                <div className="col-md-3 col-6">
                  <label className="form-label small fw-bold mb-1">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    className="form-control form-control-sm"
                    value={productForm.discountPercent}
                    onChange={(e) => setProductForm((f) => ({ ...f, discountPercent: e.target.value }))}
                  />
                </div>
                <div className="col-md-3 col-6">
                  <label className="form-label small fw-bold mb-1">GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    className="form-control form-control-sm"
                    value={productForm.gstPercent}
                    onChange={(e) => setProductForm((f) => ({ ...f, gstPercent: e.target.value }))}
                  />
                </div>
                <div className="col-md-3 col-6">
                  <label className="form-label small fw-bold mb-1">Delivery (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control form-control-sm"
                    disabled={productForm.productType === "SOFTWARE"}
                    value={productForm.productType === "SOFTWARE" ? "0" : productForm.deliveryCharge}
                    onChange={(e) => setProductForm((f) => ({ ...f, deliveryCharge: e.target.value }))}
                  />
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label small fw-bold mb-1">Description</label>
                <textarea
                  className="form-control form-control-sm"
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Short description shown on Book Order page..."
                />
              </div>

              {productForm.productType === "HARDWARE" && (
                <div className="mb-2">
                  <label className="form-label small fw-bold mb-1">
                    Brands &amp; Models (Optional)
                  </label>
                  <input
                    type="text"
                    className={`form-control form-control-sm ${liveBrandsError ? "is-invalid" : ""}`}
                    value={productForm.brandsText}
                    onChange={(e) => setProductForm((f) => ({ ...f, brandsText: e.target.value }))}
                    placeholder="e.g. TSC: TE244, TE310; Zebra: ZD220"
                  />
                  {liveBrandsError && (
                    <div className="invalid-feedback d-block" style={{ fontSize: "0.75rem" }}>
                      {liveBrandsError}
                    </div>
                  )}
                  <div className="form-text" style={{ fontSize: "0.75rem" }}>
                    Format: <code>BrandA: Model1, Model2; BrandB: Model3</code> (separate brands with <code>;</code> and models with <code>,</code>).
                  </div>
                </div>
              )}

              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-bold mb-0">
                    Product Photos (Max 5)
                  </label>
                  <span className="badge bg-light text-dark border">
                    {(productForm.images || []).length} / 5
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  className="form-control form-control-sm"
                  disabled={uploadingPhotos || savingProduct || (productForm.images || []).length >= 5}
                  onChange={handleProductPhotosUpload}
                />
                <div className="form-text" style={{ fontSize: "0.75rem" }}>
                  {uploadingPhotos
                    ? "Uploading photo(s)..."
                    : (productForm.images || []).length >= 5
                    ? "Maximum 5 photos reached. Remove one to upload another."
                    : "Select up to 5 images (JPG, PNG, WEBP, GIF; max 5 MB each). First photo is used as cover."}
                </div>

                {(productForm.images || []).length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {productForm.images.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        style={{
                          position: "relative",
                          width: "84px",
                          height: "84px",
                          borderRadius: "10px",
                          overflow: "hidden",
                          border: idx === 0 ? "2px solid #2563eb" : "1px solid #cbd5e1",
                          backgroundColor: "#f8fafc",
                        }}
                      >
                        <img
                          src={resolveProductImageUrl(imgUrl)}
                          alt={`Product ${idx + 1}`}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                        {idx === 0 ? (
                          <span
                            style={{
                              position: "absolute",
                              bottom: 0,
                              left: 0,
                              right: 0,
                              backgroundColor: "rgba(37, 99, 235, 0.85)",
                              color: "#ffffff",
                              fontSize: "0.62rem",
                              fontWeight: 700,
                              textAlign: "center",
                              padding: "1px 0",
                            }}
                          >
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryPhoto(idx)}
                            title="Set as cover photo"
                            style={{
                              position: "absolute",
                              bottom: "2px",
                              left: "2px",
                              border: "none",
                              borderRadius: "4px",
                              backgroundColor: "rgba(15, 23, 42, 0.75)",
                              color: "#ffffff",
                              fontSize: "0.62rem",
                              padding: "1px 4px",
                              cursor: "pointer",
                            }}
                          >
                            Make #1
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveProductPhoto(idx)}
                          title="Remove photo"
                          style={{
                            position: "absolute",
                            top: "2px",
                            right: "2px",
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            border: "none",
                            backgroundColor: "rgba(220, 38, 38, 0.9)",
                            color: "#ffffff",
                            fontSize: "0.72rem",
                            lineHeight: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                          }}
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-check form-switch mb-3 mt-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="onlineProductActiveSwitch"
                  checked={Boolean(productForm.active)}
                  onChange={(e) => setProductForm((f) => ({ ...f, active: e.target.checked }))}
                />
                <label className="form-check-label small fw-bold" htmlFor="onlineProductActiveSwitch">
                  Active (visible to customers on Book Order page)
                </label>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border btn-sm"
                  disabled={savingProduct}
                  onClick={() => setShowProductModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm px-3 fw-bold"
                  disabled={savingProduct || uploadingPhotos || Boolean(liveBrandsError)}
                >
                  {savingProduct
                    ? "Saving..."
                    : editingProduct
                    ? "Update Product"
                    : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* ================= DELETE ONLINE PRODUCT CONFIRMATION MODAL ================= */}
      {confirmDeleteProduct && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1080,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => !deletingProduct && setConfirmDeleteProduct(null)}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "430px",
              padding: "1.35rem",
              boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
              <h6 className="fw-bold text-danger mb-0">
                <i className="fa fa-trash me-2" /> Delete Online Product?
              </h6>
              <button
                className="btn btn-sm btn-light"
                disabled={deletingProduct}
                onClick={() => setConfirmDeleteProduct(null)}
              >
                &times;
              </button>
            </div>
            <p className="small text-dark mb-1">
              Are you sure you want to permanently delete{" "}
              <strong>{confirmDeleteProduct.productName}</strong> (
              <code>{confirmDeleteProduct.productCode}</code>)?
            </p>
            <p className="small text-muted mb-3">
              It will be removed from the online store catalog. Existing customer orders will remain intact.
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border btn-sm"
                disabled={deletingProduct}
                onClick={() => setConfirmDeleteProduct(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm px-3 fw-bold"
                disabled={deletingProduct}
                onClick={handleDeleteProduct}
              >
                {deletingProduct ? "Deleting..." : "Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default SuperAdminOnline;
