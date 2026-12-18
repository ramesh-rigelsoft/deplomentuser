package com.rigel.user.serviceimpl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.dao.IDemoRequestDao;
import com.rigel.user.dao.IOnlineOrderDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.OnlineOrder;
import com.rigel.user.model.OnlineOrderItem;
import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.OrderStatusHistory;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.dto.OnlineOrderDetailDto;
import com.rigel.user.model.dto.OnlineOrderRequestDto;
import com.rigel.user.model.dto.OnlineOrderSummaryDto;
import com.rigel.user.service.IOnlineOrderService;
import com.rigel.user.service.IRazorpayService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;

@Service
public class OnlineOrderServiceImpl implements IOnlineOrderService {

    private static final Logger logger = LoggerFactory.getLogger(OnlineOrderServiceImpl.class);

    @Autowired
    private IOnlineOrderDao onlineOrderDao;

    @Autowired
    private IDemoRequestDao demoRequestDao;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private IRazorpayService razorpayService;

    @Autowired
    private EmailService emailService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @EventListener(ApplicationReadyEvent.class)
    public void seedDefaultProducts() {
        try {
            if (onlineOrderDao.countProducts() > 0) {
                return;
            }
            logger.info("Seeding default OnlineProduct catalog into database...");

            List<OnlineProduct> defaults = Arrays.asList(
                OnlineProduct.builder()
                    .productCode("BARCODE_PRINTER")
                    .productName("Barcode Printer")
                    .productType("HARDWARE")
                    .platform("NONE")
                    .description("High-speed thermal transfer & direct thermal barcode label printer for retail & warehouse.")
                    .unitPrice(8500.0)
                    .discountPercent(5.0)
                    .gstPercent(18.0)
                    .deliveryCharge(250.0)
                    .variantsJson("{\"brands\":{\"TSC\":[\"TE244\",\"TTP-244 Pro\",\"TE310\"],\"Zebra\":[\"ZD220\",\"ZD230\",\"GC420t\"],\"Honeywell\":[\"PC42t\",\"PC42d\"],\"TVS\":[\"LP-46 Neo\",\"LP-46 Plus\"]}}")
                    .active(true)
                    .sortOrder(1)
                    .build(),
                OnlineProduct.builder()
                    .productCode("THERMAL_PRINTER")
                    .productName("Thermal Printer")
                    .productType("HARDWARE")
                    .platform("NONE")
                    .description("Fast 80mm / 58mm POS receipt thermal printer with USB & LAN connectivity.")
                    .unitPrice(5500.0)
                    .discountPercent(5.0)
                    .gstPercent(18.0)
                    .deliveryCharge(200.0)
                    .variantsJson("{\"brands\":{\"Epson\":[\"TM-T82III\",\"TM-T88VI\",\"TM-M30\"],\"TVS\":[\"RP-3200 Plus\",\"RP-3160 Gold\"],\"Rongta\":[\"RP326\",\"RP80VI\"],\"Citizen\":[\"CT-S310II\"]}}")
                    .active(true)
                    .sortOrder(2)
                    .build(),
                OnlineProduct.builder()
                    .productCode("SOFTWARE_DESKTOP")
                    .productName("Software Desktop")
                    .productType("SOFTWARE")
                    .platform("DESKTOP")
                    .description("QunicApp Desktop Billing, Inventory, GST & Multi-Branch Management Suite (Windows).")
                    .unitPrice(6000.0)
                    .discountPercent(10.0)
                    .gstPercent(18.0)
                    .deliveryCharge(0.0)
                    .variantsJson("{\"platforms\":[\"Windows 10/11 (64-bit)\"]}")
                    .active(true)
                    .sortOrder(3)
                    .build(),
                OnlineProduct.builder()
                    .productCode("SOFTWARE_MOBILE_ANDROID")
                    .productName("Software Mobile (Android)")
                    .productType("SOFTWARE")
                    .platform("ANDROID")
                    .description("QunicApp Android App for mobile billing, stock lookup, sales & real-time owner insights.")
                    .unitPrice(3500.0)
                    .discountPercent(0.0)
                    .gstPercent(18.0)
                    .deliveryCharge(0.0)
                    .variantsJson("{\"platforms\":[\"Android 9+\"]}")
                    .active(true)
                    .sortOrder(4)
                    .build(),
                OnlineProduct.builder()
                    .productCode("SOFTWARE_MOBILE_IOS")
                    .productName("Software Mobile (iOS)")
                    .productType("SOFTWARE")
                    .platform("IOS")
                    .description("QunicApp iOS App for iPhone & iPad with instant cloud sync and branch analytics.")
                    .unitPrice(4500.0)
                    .discountPercent(0.0)
                    .gstPercent(18.0)
                    .deliveryCharge(0.0)
                    .variantsJson("{\"platforms\":[\"iOS 14+\"]}")
                    .active(true)
                    .sortOrder(5)
                    .build()
            );

            for (OnlineProduct p : defaults) {
                onlineOrderDao.saveProduct(p);
            }
            logger.info("Seeded {} OnlineProduct items successfully.", defaults.size());
        } catch (Exception e) {
            logger.warn("Could not seed OnlineProduct catalog: {}", e.getMessage());
        }
    }

    @Override
    public Map<String, Object> getPublicCatalog() {
        List<OnlineProduct> products = onlineOrderDao.findAllActiveProducts();
        List<Map<String, Object>> productDtos = new ArrayList<>();

        for (OnlineProduct p : products) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("productCode", p.getProductCode());
            m.put("productName", p.getProductName());
            m.put("productType", p.getProductType());
            m.put("platform", p.getPlatform());
            m.put("description", p.getDescription());
            m.put("unitPrice", p.getUnitPrice());
            m.put("discountPercent", p.getDiscountPercent());
            m.put("gstPercent", p.getGstPercent());
            m.put("deliveryCharge", p.getDeliveryCharge());
            try {
                if (p.getVariantsJson() != null && !p.getVariantsJson().isEmpty()) {
                    m.put("variants", objectMapper.readValue(p.getVariantsJson(), new TypeReference<Map<String, Object>>() {}));
                } else {
                    m.put("variants", Collections.emptyMap());
                }
            } catch (Exception e) {
                m.put("variants", Collections.emptyMap());
            }
            m.put("images", parseImagesList(p.getImagesJson()));
            productDtos.add(m);
        }

        // Include existing active subscription plans / services for Demo interest dropdown
        List<Map<String, Object>> services = new ArrayList<>();
        try {
            List<SubscriptionPlan> plans = superAdminDao.getAllPlans(null, true);
            for (SubscriptionPlan plan : plans) {
                Map<String, Object> sm = new HashMap<>();
                sm.put("code", plan.getSubscriptionCode());
                sm.put("name", plan.getSubscriptionName());
                sm.put("type", "SUBSCRIPTION_PLAN");
                services.add(sm);
            }
        } catch (Exception ignored) {}

        Map<String, Object> catalog = new HashMap<>();
        catalog.put("products", productDtos);
        catalog.put("services", services);
        return catalog;
    }

    @Override
    public Map<String, Object> calculateOrderQuote(OnlineOrderRequestDto requestDto) {
        if (requestDto == null || requestDto.getItems() == null || requestDto.getItems().isEmpty()) {
            throw new TaskTitleException("Please select at least one product to continue.");
        }

        OrderComputation comp = computeOrderFromDatabase(requestDto.getItems());

        Map<String, Object> quote = new HashMap<>();
        quote.put("orderType", comp.orderType);
        quote.put("subtotal", comp.subtotal);
        quote.put("discount", comp.discount);
        quote.put("tax", comp.tax);
        quote.put("deliveryCharge", comp.deliveryCharge);
        quote.put("totalAmount", comp.totalAmount);
        quote.put("currency", "INR");
        quote.put("items", comp.itemSummaries);
        return quote;
    }

    @Override
    @Transactional
    public Map<String, Object> createOrder(OnlineOrderRequestDto requestDto) {
        if (requestDto == null) {
            throw new TaskTitleException("Order request cannot be empty.");
        }

        // Check idempotency key to prevent duplicate order creation
        if (requestDto.getIdempotencyKey() != null && !requestDto.getIdempotencyKey().trim().isEmpty()) {
            OnlineOrder existing = onlineOrderDao.findOrderByIdempotencyKey(requestDto.getIdempotencyKey().trim());
            if (existing != null) {
                logger.info("Idempotent order hit for key={}, orderNumber={}", requestDto.getIdempotencyKey(), existing.getOrderNumber());
                return buildOrderResponse(existing, true);
            }
        }

        // Validate items
        if (requestDto.getItems() == null || requestDto.getItems().isEmpty()) {
            throw new TaskTitleException("Please select at least one product.");
        }

        // Validate customer fields
        String customerName = safeTrim(requestDto.getCustomerName());
        String mobile = safeTrim(requestDto.getMobile());
        String email = safeTrim(requestDto.getEmail());

        if (customerName.isEmpty()) {
            throw new TaskTitleException("Full Name is required.");
        }
        if (!mobile.matches("^[6-9]\\d{9}$")) {
            throw new TaskTitleException("Please enter a valid 10-digit mobile number.");
        }
        if (!email.isEmpty() && !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new TaskTitleException("Please enter a valid email address.");
        }

        String gstNumber = safeTrim(requestDto.getGstNumber()).toUpperCase();
        if (!gstNumber.isEmpty() && !gstNumber.matches("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$")) {
            throw new TaskTitleException("Please enter a valid 15-character GST number.");
        }

        OrderComputation comp = computeOrderFromDatabase(requestDto.getItems());

        // Hardware delivery requires address & pincode
        if (!"SOFTWARE_ONLY".equals(comp.orderType)) {
            if (safeTrim(requestDto.getAddress()).isEmpty()) {
                throw new TaskTitleException("Delivery address is required for hardware orders.");
            }
            String pincode = safeTrim(requestDto.getPincode());
            if (!pincode.matches("^[1-9][0-9]{5}$")) {
                throw new TaskTitleException("Please enter a valid 6-digit pincode.");
            }
        }

        String orderNumber = generateOrderNumber();

        OnlineOrder order = OnlineOrder.builder()
                .orderNumber(orderNumber)
                .idempotencyKey(safeTrim(requestDto.getIdempotencyKey()).isEmpty() ? null : requestDto.getIdempotencyKey().trim())
                .customerName(customerName)
                .companyName(safeTrim(requestDto.getCompanyName()))
                .mobile(mobile)
                .whatsapp(safeTrim(requestDto.getWhatsapp()).isEmpty() ? mobile : safeTrim(requestDto.getWhatsapp()))
                .email(email)
                .address(safeTrim(requestDto.getAddress()))
                .city(safeTrim(requestDto.getCity()))
                .state(safeTrim(requestDto.getState()))
                .pincode(safeTrim(requestDto.getPincode()))
                .gstNumber(gstNumber)
                .additionalRequirement(safeTrim(requestDto.getAdditionalRequirement()))
                .orderType(comp.orderType)
                .subtotal(comp.subtotal)
                .discount(comp.discount)
                .tax(comp.tax)
                .deliveryCharge(comp.deliveryCharge)
                .totalAmount(comp.totalAmount)
                .currency("INR")
                .paymentStatus("PENDING")
                .orderStatus("PENDING_PAYMENT")
                .source("WEB_ONLINE")
                .updatedBy("CUSTOMER")
                .build();

        for (OnlineOrderItem item : comp.entities) {
            item.setOrder(order);
            order.getItems().add(item);
        }

        order = onlineOrderDao.saveOrder(order);

        onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                .orderId(order.getId())
                .status("PENDING_PAYMENT")
                .remarks("Online order created, awaiting payment")
                .changedBy("CUSTOMER")
                .changedAt(LocalDateTime.now())
                .build());

        sendOrderPlacedEmail(order);

        logger.info("Created OnlineOrder id={}, orderNumber={}, totalAmount={}", order.getId(), order.getOrderNumber(), order.getTotalAmount());
        return buildOrderResponse(order, false);
    }

    @Override
    @Transactional
    public Map<String, Object> initiatePayment(Long orderId) {
        OnlineOrder order = onlineOrderDao.findOrderWithItemsById(orderId);
        if (order == null) {
            throw new TaskTitleNotFound("Online order not found.");
        }
        if ("SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
            throw new TaskTitleException("Payment has already been completed for this order.");
        }
        if ("CANCELLED".equalsIgnoreCase(order.getOrderStatus()) || "REFUNDED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new TaskTitleException("Cannot pay for a cancelled or refunded order.");
        }

        Map<String, String> notes = new HashMap<>();
        notes.put("onlineOrderId", String.valueOf(order.getId()));
        notes.put("orderNumber", order.getOrderNumber());
        notes.put("customerName", order.getCustomerName());
        notes.put("mobile", order.getMobile());

        Map<String, Object> gatewayOrder = razorpayService.createOrder(
                order.getTotalAmount(),
                order.getOrderNumber(),
                order.getCurrency() != null ? order.getCurrency() : "INR",
                notes
        );

        String gatewayOrderId = String.valueOf(gatewayOrder.get("orderId"));
        order.setGatewayOrderId(gatewayOrderId);
        order.setPaymentStatus("PENDING");
        onlineOrderDao.saveOrder(order);

        PaymentTransaction tx = PaymentTransaction.builder()
                .ownerId(0L)
                .onlineOrderId(order.getId())
                .onlineOrderNumber(order.getOrderNumber())
                .subscriptionName("Online Order " + order.getOrderNumber())
                .orderId(gatewayOrderId)
                .amount(order.getTotalAmount())
                .currency(order.getCurrency() != null ? order.getCurrency() : "INR")
                .status("PENDING")
                .gateway("RAZORPAY")
                .gatewayResponse("Payment order created")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        superAdminDao.savePaymentTransaction(tx);

        Map<String, Object> resp = new HashMap<>();
        resp.put("orderId", order.getId());
        resp.put("orderNumber", order.getOrderNumber());
        resp.put("razorpayOrderId", gatewayOrderId);
        resp.put("amount", order.getTotalAmount());
        resp.put("amountInPaise", gatewayOrder.get("amount"));
        resp.put("currency", gatewayOrder.get("currency"));
        resp.put("keyId", gatewayOrder.get("keyId"));
        resp.put("mockMode", gatewayOrder.get("mockMode"));
        resp.put("customerName", order.getCustomerName());
        resp.put("customerEmail", order.getEmail());
        resp.put("customerMobile", order.getMobile());
        return resp;
    }

    @Override
    @Transactional
    public Map<String, Object> verifyPayment(Map<String, Object> payload) {
        if (payload == null) {
            throw new TaskTitleException("Verification payload is required.");
        }

        Long orderId = payload.get("orderId") != null ? Long.parseLong(payload.get("orderId").toString()) : null;
        String razorpayOrderId = safeTrim(payload.get("razorpayOrderId") != null ? payload.get("razorpayOrderId").toString() : null);
        String razorpayPaymentId = safeTrim(payload.get("razorpayPaymentId") != null ? payload.get("razorpayPaymentId").toString() : null);
        String razorpaySignature = safeTrim(payload.get("razorpaySignature") != null ? payload.get("razorpaySignature").toString() : null);

        if (razorpayOrderId.isEmpty() || razorpayPaymentId.isEmpty() || razorpaySignature.isEmpty()) {
            throw new TaskTitleException("Missing payment verification parameters (razorpayOrderId, razorpayPaymentId, razorpaySignature).");
        }

        OnlineOrder order = orderId != null
                ? onlineOrderDao.findOrderWithItemsById(orderId)
                : onlineOrderDao.findOrderByGatewayOrderId(razorpayOrderId);

        if (order == null) {
            throw new TaskTitleNotFound("Order not found for payment verification.");
        }

        // Cross-check gateway order ID belongs to this order
        if (order.getGatewayOrderId() != null && !order.getGatewayOrderId().equals(razorpayOrderId)) {
            throw new TaskTitleException("Gateway order ID mismatch.");
        }

        // Idempotency guard: prevent duplicate payment verification
        if ("SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
            logger.info("Duplicate payment verification callback ignored for orderNumber={}", order.getOrderNumber());
            Map<String, Object> res = buildOrderResponse(order, true);
            res.put("alreadyVerified", true);
            return res;
        }

        PaymentTransaction tx = superAdminDao.findPaymentTransactionByOrderId(razorpayOrderId);
        if (tx != null && "SUCCESS".equalsIgnoreCase(tx.getStatus())) {
            Map<String, Object> res = buildOrderResponse(order, true);
            res.put("alreadyVerified", true);
            return res;
        }

        // Amount check against DB transaction record
        if (tx != null && tx.getAmount() != null && Math.abs(tx.getAmount() - order.getTotalAmount()) > 0.01) {
            throw new TaskTitleException("Payment amount mismatch detected.");
        }

        // Verify signature securely on backend
        boolean verified = razorpayService.verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
        LocalDateTime now = LocalDateTime.now();

        if (!verified) {
            if (tx != null) {
                tx.setStatus("FAILED");
                tx.setPaymentId(razorpayPaymentId);
                tx.setGatewayResponse("Signature verification failed");
                tx.setUpdatedAt(now);
                superAdminDao.savePaymentTransaction(tx);
            }
            order.setPaymentStatus("FAILED");
            order.setPaymentId(razorpayPaymentId);
            onlineOrderDao.saveOrder(order);

            onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                    .orderId(order.getId())
                    .status("PAYMENT_FAILED")
                    .remarks("Payment signature verification failed for paymentId=" + razorpayPaymentId)
                    .changedBy("PAYMENT_GATEWAY")
                    .changedAt(now)
                    .build());

            throw new TaskTitleException("Payment verification failed: Invalid signature.");
        }

        // Signature valid -> update transaction & order
        if (tx == null) {
            tx = PaymentTransaction.builder()
                    .ownerId(0L)
                    .onlineOrderId(order.getId())
                    .onlineOrderNumber(order.getOrderNumber())
                    .subscriptionName("Online Order " + order.getOrderNumber())
                    .orderId(razorpayOrderId)
                    .amount(order.getTotalAmount())
                    .currency(order.getCurrency())
                    .gateway("RAZORPAY")
                    .createdAt(now)
                    .build();
        }
        tx.setPaymentId(razorpayPaymentId);
        tx.setTransactionId(razorpayPaymentId);
        tx.setStatus("SUCCESS");
        tx.setPaymentTimestamp(now);
        tx.setGatewayResponse("Payment verified successfully");
        tx.setUpdatedAt(now);
        superAdminDao.savePaymentTransaction(tx);

        order.setPaymentStatus("SUCCESS");
        order.setPaymentId(razorpayPaymentId);
        order.setOrderStatus("ORDER_CONFIRMED");
        order.setUpdatedBy("PAYMENT_GATEWAY");
        order = onlineOrderDao.saveOrder(order);

        onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                .orderId(order.getId())
                .status("PAYMENT_SUCCESS")
                .remarks("Payment verified via Razorpay (" + razorpayPaymentId + ")")
                .changedBy("PAYMENT_GATEWAY")
                .changedAt(now)
                .build());

        onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                .orderId(order.getId())
                .status("ORDER_CONFIRMED")
                .remarks("Order confirmed after verified payment")
                .changedBy("SYSTEM")
                .changedAt(now.plusNanos(1000))
                .build());

        sendOrderConfirmationEmails(order);

        Map<String, Object> res = buildOrderResponse(order, false);
        res.put("alreadyVerified", false);
        return res;
    }

    @Override
    @Transactional
    public Map<String, Object> recordPaymentFailure(Map<String, Object> payload) {
        Long orderId = payload != null && payload.get("orderId") != null ? Long.parseLong(payload.get("orderId").toString()) : null;
        String razorpayOrderId = payload != null && payload.get("razorpayOrderId") != null ? safeTrim(payload.get("razorpayOrderId").toString()) : "";
        String razorpayPaymentId = payload != null && payload.get("razorpayPaymentId") != null ? safeTrim(payload.get("razorpayPaymentId").toString()) : "";
        String reason = payload != null && payload.get("reason") != null ? safeTrim(payload.get("reason").toString()) : "Payment failed or cancelled by customer";

        OnlineOrder order = orderId != null
                ? onlineOrderDao.findOrderById(orderId)
                : (!razorpayOrderId.isEmpty() ? onlineOrderDao.findOrderByGatewayOrderId(razorpayOrderId) : null);

        if (order == null) {
            throw new TaskTitleNotFound("Order not found.");
        }

        if ("SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
            return buildOrderResponse(order, true);
        }

        LocalDateTime now = LocalDateTime.now();
        if (!razorpayOrderId.isEmpty()) {
            PaymentTransaction tx = superAdminDao.findPaymentTransactionByOrderId(razorpayOrderId);
            if (tx != null && !"SUCCESS".equalsIgnoreCase(tx.getStatus())) {
                tx.setStatus("FAILED");
                if (!razorpayPaymentId.isEmpty()) tx.setPaymentId(razorpayPaymentId);
                tx.setGatewayResponse(reason);
                tx.setUpdatedAt(now);
                superAdminDao.savePaymentTransaction(tx);
            }
        }

        order.setPaymentStatus("FAILED");
        if (!razorpayPaymentId.isEmpty()) order.setPaymentId(razorpayPaymentId);
        onlineOrderDao.saveOrder(order);

        onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                .orderId(order.getId())
                .status("PAYMENT_FAILED")
                .remarks(reason)
                .changedBy("PAYMENT_GATEWAY")
                .changedAt(now)
                .build());

        return buildOrderResponse(order, false);
    }

    @Override
    public Map<String, Object> getOrdersForSuperAdmin(String search, String paymentStatus, String orderStatus,
                                                      String dateFilter, String startDate, String endDate,
                                                      String sortBy, String sortDir, int page, int size) {
        LocalDateTime[] range = resolveDateRange(dateFilter, startDate, endDate);
        Map<String, Object> daoRes = onlineOrderDao.searchOrders(
                search, paymentStatus, orderStatus, range[0], range[1], sortBy, sortDir, page, size);

        @SuppressWarnings("unchecked")
        List<OnlineOrder> orders = (List<OnlineOrder>) daoRes.get("orders");

        // Batch fetch items to prevent N+1 queries
        List<Long> orderIds = orders.stream().map(OnlineOrder::getId).collect(Collectors.toList());
        Map<Long, List<OnlineOrderItem>> itemsByOrderId = onlineOrderDao.findItemsByOrderIds(orderIds)
                .stream()
                .collect(Collectors.groupingBy(i -> i.getOrder().getId()));

        List<OnlineOrderSummaryDto> dtos = new ArrayList<>();
        for (OnlineOrder o : orders) {
            List<OnlineOrderItem> items = itemsByOrderId.getOrDefault(o.getId(), Collections.emptyList());
            List<String> summaries = new ArrayList<>();
            int totalQty = 0;
            for (OnlineOrderItem item : items) {
                String label = item.getProductName();
                if (item.getPlatform() != null && !"NONE".equalsIgnoreCase(item.getPlatform())) {
                    label += " (" + item.getPlatform() + ")";
                }
                if (item.getBrand() != null && !item.getBrand().isEmpty()) {
                    label += " [" + item.getBrand() + (item.getModel() != null && !item.getModel().isEmpty() ? " " + item.getModel() : "") + "]";
                }
                label += " x " + item.getQuantity();
                summaries.add(label);
                totalQty += item.getQuantity() != null ? item.getQuantity() : 0;
            }

            dtos.add(OnlineOrderSummaryDto.builder()
                    .id(o.getId())
                    .orderNumber(o.getOrderNumber())
                    .orderDate(o.getCreatedAt())
                    .customerName(o.getCustomerName())
                    .companyName(o.getCompanyName())
                    .mobile(o.getMobile())
                    .email(o.getEmail())
                    .orderType(o.getOrderType())
                    .productSummaries(summaries)
                    .totalQuantity(totalQty)
                    .subtotal(o.getSubtotal())
                    .discount(o.getDiscount())
                    .tax(o.getTax())
                    .deliveryCharge(o.getDeliveryCharge())
                    .totalAmount(o.getTotalAmount())
                    .currency(o.getCurrency())
                    .paymentStatus(o.getPaymentStatus())
                    .orderStatus(o.getOrderStatus())
                    .paymentId(o.getPaymentId())
                    .source(o.getSource())
                    .createdAt(o.getCreatedAt())
                    .updatedAt(o.getUpdatedAt())
                    .build());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("orders", dtos);
        response.put("totalElements", daoRes.get("totalElements"));
        response.put("page", daoRes.get("page"));
        response.put("size", daoRes.get("size"));
        response.put("totalPages", daoRes.get("totalPages"));
        return response;
    }

    @Override
    public Map<String, Object> getOnlineDashboardStats() {
        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        LocalDateTime todayEnd = LocalDate.now().atTime(LocalTime.MAX);
        Map<String, Object> stats = onlineOrderDao.getOrderDashboardStats(todayStart, todayEnd);
        stats.putAll(demoRequestDao.getDemoStats());
        return stats;
    }

    @Override
    @Transactional
    public OnlineOrderDetailDto getOrderDetail(Long orderId, String adminUsername, HttpServletRequest request) {
        OnlineOrder order = onlineOrderDao.findOrderWithItemsById(orderId);
        if (order == null) {
            throw new TaskTitleNotFound("Online order not found.");
        }

        // Audit log
        saveAudit(adminUsername, "VIEW_ONLINE_ORDER", String.valueOf(order.getId()),
                "Viewed online order " + order.getOrderNumber(), request);

        return buildOrderDetailDto(order);
    }

    @Override
    @Transactional
    public OnlineOrderDetailDto updateOrderStatus(Long orderId, String newStatus, String remarks,
                                                  String adminUsername, HttpServletRequest request) {
        return updateOrderStatus(orderId, newStatus, remarks, null, null, null, adminUsername, request);
    }

    @Override
    @Transactional
    public OnlineOrderDetailDto updateOrderStatus(Long orderId, String newStatus, String remarks,
                                                  String courierName, String trackingNumber, String trackingUrl,
                                                  String adminUsername, HttpServletRequest request) {
        OnlineOrder order = onlineOrderDao.findOrderWithItemsById(orderId);
        if (order == null) {
            throw new TaskTitleNotFound("Online order not found.");
        }

        String targetStatus = safeTrim(newStatus).toUpperCase();
        if (targetStatus.isEmpty()) {
            throw new TaskTitleException("Order status is required.");
        }

        List<String> allowed = getAllowedNextStatuses(order.getOrderType(), order.getOrderStatus());
        if (!allowed.contains(targetStatus)) {
            throw new TaskTitleException("Invalid status transition from " + order.getOrderStatus() + " to " + targetStatus);
        }

        LocalDateTime now = LocalDateTime.now();
        String prevStatus = order.getOrderStatus();
        String cleanCourier = safeTrim(courierName);
        String cleanTracking = safeTrim(trackingNumber);
        String cleanTrackingUrl = safeTrim(trackingUrl);

        if ("SHIPPED".equals(targetStatus)) {
            if (cleanCourier.isEmpty()) {
                throw new TaskTitleException("Courier Name is required when marking order as SHIPPED.");
            }
            if (cleanTracking.isEmpty()) {
                throw new TaskTitleException("Tracking / AWB Number is required when marking order as SHIPPED.");
            }
            order.setCourierName(cleanCourier);
            order.setTrackingNumber(cleanTracking);
            order.setTrackingUrl(cleanTrackingUrl.isEmpty() ? null : cleanTrackingUrl);
            order.setShippedAt(now);
        } else {
            if (!cleanCourier.isEmpty()) order.setCourierName(cleanCourier);
            if (!cleanTracking.isEmpty()) order.setTrackingNumber(cleanTracking);
            if (!cleanTrackingUrl.isEmpty()) order.setTrackingUrl(cleanTrackingUrl);
        }

        order.setOrderStatus(targetStatus);
        order.setUpdatedBy(adminUsername);

        if ("PAYMENT_SUCCESS".equals(targetStatus) && !"SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
            order.setPaymentStatus("SUCCESS");
        } else if ("REFUNDED".equals(targetStatus)) {
            order.setPaymentStatus("REFUNDED");
            List<PaymentTransaction> txs = onlineOrderDao.findPaymentsByOnlineOrderId(order.getId());
            for (PaymentTransaction tx : txs) {
                if ("SUCCESS".equalsIgnoreCase(tx.getStatus())) {
                    tx.setStatus("REFUNDED");
                    tx.setGatewayResponse("Refunded by " + adminUsername);
                    tx.setUpdatedAt(now);
                    superAdminDao.savePaymentTransaction(tx);
                }
            }
        }

        order = onlineOrderDao.saveOrder(order);

        StringBuilder remarksBuilder = new StringBuilder();
        if (!safeTrim(remarks).isEmpty()) {
            remarksBuilder.append(safeTrim(remarks));
        } else {
            remarksBuilder.append("Status updated from ").append(prevStatus).append(" to ").append(targetStatus);
        }
        if ("SHIPPED".equals(targetStatus)) {
            remarksBuilder.append(" | Courier: ").append(cleanCourier)
                    .append(", Tracking #: ").append(cleanTracking);
            if (!cleanTrackingUrl.isEmpty()) {
                remarksBuilder.append(", Link: ").append(cleanTrackingUrl);
            }
        }
        String finalRemarks = remarksBuilder.toString();

        onlineOrderDao.saveStatusHistory(OrderStatusHistory.builder()
                .orderId(order.getId())
                .status(targetStatus)
                .remarks(finalRemarks)
                .changedBy(adminUsername)
                .changedAt(now)
                .build());

        String auditAction = "UPDATE_ONLINE_ORDER_STATUS";
        if ("CANCELLED".equals(targetStatus)) auditAction = "CANCEL_ONLINE_ORDER";
        else if ("REFUNDED".equals(targetStatus)) auditAction = "REFUND_ONLINE_ORDER";

        saveAudit(adminUsername, auditAction, String.valueOf(order.getId()),
                "Order " + order.getOrderNumber() + ": " + prevStatus + " -> " + targetStatus + " (" + finalRemarks + ")",
                request);

        sendOrderStatusUpdateEmail(order, targetStatus, finalRemarks);

        return buildOrderDetailDto(order);
    }

    private void sendOrderStatusUpdateEmail(OnlineOrder order, String targetStatus, String finalRemarks) {
        try {
            if (emailService == null || order.getEmail() == null || order.getEmail().trim().isEmpty()) {
                return;
            }
            StringBuilder itemsHtml = new StringBuilder();
            if (order.getItems() != null) {
                for (OnlineOrderItem item : order.getItems()) {
                    String variant = (item.getPlatform() != null && !"NONE".equals(item.getPlatform()))
                            ? " (" + escapeHtml(item.getPlatform()) + ")" : "";
                    itemsHtml.append("<li><b>").append(escapeHtml(item.getProductName())).append(variant)
                            .append("</b> x ").append(item.getQuantity())
                            .append(" — Rs. ").append(String.format("%.2f", item.getTotalPrice()))
                            .append("</li>");
                }
            }

            String addressLine = String.join(", ",
                    Arrays.asList(safeTrim(order.getAddress()), safeTrim(order.getCity()), safeTrim(order.getState()), safeTrim(order.getPincode()))
                            .stream().filter(s -> !s.isEmpty()).collect(Collectors.toList()));

            String courierBlock = "";
            if (!safeTrim(order.getCourierName()).isEmpty() || !safeTrim(order.getTrackingNumber()).isEmpty()) {
                courierBlock = "<div style='background:#eff6ff;padding:12px 16px;border-radius:8px;border-left:4px solid #2563eb;margin:14px 0;'>"
                        + "<b style='color:#1d4ed8;'>Courier / Dispatch Details:</b><br/>"
                        + "<b>Courier Partner:</b> " + escapeHtml(order.getCourierName()) + "<br/>"
                        + "<b>Tracking / AWB Number:</b> " + escapeHtml(order.getTrackingNumber()) + "<br/>"
                        + (safeTrim(order.getTrackingUrl()).isEmpty()
                            ? ""
                            : "<b>Track Shipment:</b> <a href='" + escapeHtml(order.getTrackingUrl()) + "' target='_blank'>" + escapeHtml(order.getTrackingUrl()) + "</a><br/>")
                        + "</div>";
            }

            String bodyHtml = "<p>Hello <b>" + escapeHtml(order.getCustomerName()) + "</b>,</p>"
                    + "<p>Your QunicApp order <b>" + escapeHtml(order.getOrderNumber()) + "</b> status has been updated to "
                    + "<span style='color:#2563eb;font-weight:bold;'>" + escapeHtml(targetStatus.replace("_", " ")) + "</span>.</p>"
                    + courierBlock
                    + "<p><b>Order Summary:</b> (Total: <b>Rs. " + String.format("%.2f", order.getTotalAmount()) + "</b> | Payment: "
                    + escapeHtml(order.getPaymentStatus()) + ")</p>"
                    + "<ul>" + itemsHtml + "</ul>"
                    + (addressLine.isEmpty() ? "" : "<p><b>Delivery Address:</b> " + escapeHtml(addressLine) + "</p>")
                    + "<p><b>Remarks:</b> " + escapeHtml(finalRemarks) + "</p>";

            String html = emailService.wrapBrandedEmail(
                    "Order Status Updated: " + targetStatus.replace("_", " "),
                    "Order #" + escapeHtml(order.getOrderNumber()),
                    bodyHtml
            );
            emailService.sendGenericHtmlEmailAsync(
                    order.getEmail(),
                    "QunicApp Order " + order.getOrderNumber() + " - " + targetStatus.replace("_", " "),
                    html
            );
        } catch (Exception e) {
            logger.warn("Failed to queue order status update email for {}: {}", order.getOrderNumber(), e.getMessage());
        }
    }

    @Override
    public List<OnlineProduct> getAllProductsForSuperAdmin() {
        return onlineOrderDao.findAllProducts();
    }

    @Override
    @Transactional
    public OnlineProduct createOnlineProduct(OnlineProduct product, String adminUsername, HttpServletRequest request) {
        if (product == null) {
            throw new TaskTitleException("Product payload cannot be empty.");
        }
        String name = safeTrim(product.getProductName());
        if (name.isEmpty()) {
            throw new TaskTitleException("Product Name is required.");
        }
        String type = safeTrim(product.getProductType()).toUpperCase();
        if (!"HARDWARE".equals(type) && !"SOFTWARE".equals(type)) {
            throw new TaskTitleException("Product Type must be HARDWARE or SOFTWARE.");
        }
        if (product.getUnitPrice() == null || product.getUnitPrice() < 0) {
            throw new TaskTitleException("Valid Unit Price (0 or above) is required.");
        }
        double discount = product.getDiscountPercent() != null ? product.getDiscountPercent() : 0.0;
        if (discount < 0 || discount > 100) {
            throw new TaskTitleException("Discount percent must be between 0 and 100.");
        }
        double gst = product.getGstPercent() != null ? product.getGstPercent() : 18.0;
        if (gst < 0 || gst > 100) {
            throw new TaskTitleException("GST percent must be between 0 and 100.");
        }
        double delivery = product.getDeliveryCharge() != null ? product.getDeliveryCharge() : 0.0;
        if (delivery < 0) {
            throw new TaskTitleException("Delivery charge cannot be negative.");
        }

        String code = safeTrim(product.getProductCode()).toUpperCase().replaceAll("[^A-Z0-9_]+", "_");
        boolean codeAutoGenerated = code.isEmpty();
        if (codeAutoGenerated) {
            String baseCode = name.toUpperCase().replaceAll("[^A-Z0-9]+", "_").replaceAll("^_+|_+$", "");
            if (baseCode.isEmpty()) {
                baseCode = "PROD_" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
            }
            code = baseCode;
            int suffix = 2;
            while (onlineOrderDao.findProductByCode(code) != null) {
                code = baseCode + "_" + suffix++;
            }
        } else if (onlineOrderDao.findProductByCode(code) != null) {
            throw new TaskTitleException("Product code '" + code + "' already exists.");
        }

        String platform = safeTrim(product.getPlatform()).toUpperCase();
        if ("HARDWARE".equals(type) || platform.isEmpty()) {
            platform = "NONE";
        }

        String variantsJson = "SOFTWARE".equals(type) ? null : normalizeVariantsJson(product.getVariantsJson());
        validateUniqueProductRules(null, variantsJson);
        String imagesJson = normalizeImagesJson(product.getImagesJson());
        int sortOrder = (product.getSortOrder() != null && product.getSortOrder() > 0)
                ? product.getSortOrder()
                : ((int) onlineOrderDao.countProducts() + 1);

        OnlineProduct entity = OnlineProduct.builder()
                .productCode(code)
                .productName(name)
                .productType(type)
                .platform(platform)
                .description(safeTrim(product.getDescription()))
                .unitPrice(round2(product.getUnitPrice()))
                .discountPercent(round2(discount))
                .gstPercent(round2(gst))
                .deliveryCharge("SOFTWARE".equals(type) ? 0.0 : round2(delivery))
                .variantsJson(variantsJson)
                .imagesJson(imagesJson)
                .active(product.getActive() != null ? product.getActive() : true)
                .sortOrder(sortOrder)
                .build();

        entity = onlineOrderDao.saveProduct(entity);
        saveAudit(adminUsername, "CREATE_ONLINE_PRODUCT", String.valueOf(entity.getId()),
                "Added online product: " + entity.getProductName() + " (" + entity.getProductCode() + ", Rs." + entity.getUnitPrice() + ")",
                request);
        return entity;
    }

    @Override
    @Transactional
    public OnlineProduct updateOnlineProduct(Long id, OnlineProduct updated, String adminUsername, HttpServletRequest request) {
        OnlineProduct existing = onlineOrderDao.findProductById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Online product not found.");
        }
        if (updated == null) {
            throw new TaskTitleException("Product payload cannot be empty.");
        }

        String name = safeTrim(updated.getProductName());
        if (!name.isEmpty()) {
            existing.setProductName(name);
        }
        String type = safeTrim(updated.getProductType()).toUpperCase();
        if (!type.isEmpty()) {
            if (!"HARDWARE".equals(type) && !"SOFTWARE".equals(type)) {
                throw new TaskTitleException("Product Type must be HARDWARE or SOFTWARE.");
            }
            existing.setProductType(type);
        }
        String platform = safeTrim(updated.getPlatform()).toUpperCase();
        if ("HARDWARE".equals(existing.getProductType())) {
            existing.setPlatform("NONE");
        } else if (!platform.isEmpty()) {
            existing.setPlatform(platform);
        }
        if (updated.getDescription() != null) {
            existing.setDescription(safeTrim(updated.getDescription()));
        }
        if (updated.getUnitPrice() != null) {
            if (updated.getUnitPrice() < 0) throw new TaskTitleException("Unit price cannot be negative.");
            existing.setUnitPrice(round2(updated.getUnitPrice()));
        }
        if (updated.getDiscountPercent() != null) {
            if (updated.getDiscountPercent() < 0 || updated.getDiscountPercent() > 100) {
                throw new TaskTitleException("Discount percent must be between 0 and 100.");
            }
            existing.setDiscountPercent(round2(updated.getDiscountPercent()));
        }
        if (updated.getGstPercent() != null) {
            if (updated.getGstPercent() < 0 || updated.getGstPercent() > 100) {
                throw new TaskTitleException("GST percent must be between 0 and 100.");
            }
            existing.setGstPercent(round2(updated.getGstPercent()));
        }
        if (updated.getDeliveryCharge() != null) {
            if (updated.getDeliveryCharge() < 0) throw new TaskTitleException("Delivery charge cannot be negative.");
            existing.setDeliveryCharge(round2(updated.getDeliveryCharge()));
        }
        if (updated.getVariantsJson() != null) {
            existing.setVariantsJson("SOFTWARE".equals(existing.getProductType())
                    ? null
                    : normalizeVariantsJson(updated.getVariantsJson()));
        }
        validateUniqueProductRules(existing.getId(), existing.getVariantsJson());
        if (updated.getImagesJson() != null) {
            existing.setImagesJson(normalizeImagesJson(updated.getImagesJson()));
        }
        if (updated.getActive() != null) {
            existing.setActive(updated.getActive());
        }
        if (updated.getSortOrder() != null) {
            existing.setSortOrder(updated.getSortOrder());
        }

        existing = onlineOrderDao.saveProduct(existing);
        saveAudit(adminUsername, "UPDATE_ONLINE_PRODUCT", String.valueOf(existing.getId()),
                "Updated online product: " + existing.getProductName() + " (" + existing.getProductCode() + ", Rs." + existing.getUnitPrice() + ")",
                request);
        return existing;
    }

    @Override
    @Transactional
    public OnlineProduct toggleOnlineProductStatus(Long id, Boolean active, String adminUsername, HttpServletRequest request) {
        OnlineProduct existing = onlineOrderDao.findProductById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Online product not found.");
        }
        boolean nextState = active != null ? active : !Boolean.TRUE.equals(existing.getActive());
        existing.setActive(nextState);
        existing = onlineOrderDao.saveProduct(existing);
        saveAudit(adminUsername, nextState ? "ACTIVATE_ONLINE_PRODUCT" : "DEACTIVATE_ONLINE_PRODUCT",
                String.valueOf(existing.getId()),
                (nextState ? "Activated" : "Deactivated") + " online product: " + existing.getProductName(),
                request);
        return existing;
    }

    @Override
    @Transactional
    public void deleteOnlineProduct(Long id, String adminUsername, HttpServletRequest request) {
        OnlineProduct existing = onlineOrderDao.findProductById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Online product not found.");
        }
        String deletedName = existing.getProductName();
        String deletedCode = existing.getProductCode();
        onlineOrderDao.deleteProduct(existing);
        saveAudit(adminUsername, "DELETE_ONLINE_PRODUCT", String.valueOf(id),
                "Deleted online product: " + deletedName + " (" + deletedCode + ")",
                request);
    }

    private String normalizeVariantsJson(String rawVariants) {
        String trimmed = safeTrim(rawVariants);
        if (trimmed.isEmpty()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(trimmed);
            if (root != null && root.has("brands") && root.get("brands").isObject()) {
                JsonNode brandsNode = root.get("brands");
                Map<String, List<String>> cleanedBrands = new LinkedHashMap<>();
                Set<String> seenBrands = new HashSet<>();

                Iterator<Map.Entry<String, JsonNode>> fields = brandsNode.fields();
                while (fields.hasNext()) {
                    Map.Entry<String, JsonNode> entry = fields.next();
                    String brand = safeTrim(entry.getKey()).replaceAll("\\s+", " ");
                    if (brand.isEmpty()) {
                        continue;
                    }
                    String brandKey = normalizeCompareKey(brand);
                    if (!seenBrands.add(brandKey)) {
                        throw new TaskTitleException("Duplicate brand '" + brand + "' is not allowed in the same product.");
                    }

                    List<String> cleanedModels = new ArrayList<>();
                    Set<String> seenModels = new HashSet<>();
                    if (entry.getValue() != null && entry.getValue().isArray()) {
                        for (JsonNode modelNode : entry.getValue()) {
                            String model = safeTrim(modelNode.asText("")).replaceAll("\\s+", " ");
                            if (model.isEmpty()) {
                                continue;
                            }
                            String modelKey = normalizeCompareKey(model);
                            if (!seenModels.add(modelKey)) {
                                throw new TaskTitleException("Duplicate model '" + model + "' under brand '" + brand + "' is not allowed.");
                            }
                            cleanedModels.add(model);
                        }
                    }
                    cleanedBrands.put(brand, cleanedModels);
                }
                if (cleanedBrands.isEmpty()) {
                    return null;
                }
                Map<String, Object> normalizedRoot = new LinkedHashMap<>();
                normalizedRoot.put("brands", cleanedBrands);
                return objectMapper.writeValueAsString(normalizedRoot);
            }
            return trimmed;
        } catch (TaskTitleException ex) {
            throw ex;
        } catch (Exception e) {
            throw new TaskTitleException("Variants JSON format is invalid.");
        }
    }

    private void validateUniqueProductRules(Long excludeProductId, String variantsJson) {
        Map<String, List<String>> incomingBrands = extractBrandsMap(variantsJson);
        if (incomingBrands.isEmpty()) {
            return;
        }

        List<OnlineProduct> existingProducts = onlineOrderDao.findAllProducts();
        if (existingProducts == null || existingProducts.isEmpty()) {
            return;
        }

        for (OnlineProduct other : existingProducts) {
            if (other == null || Objects.equals(other.getId(), excludeProductId)) {
                continue;
            }

            Map<String, List<String>> otherBrands = extractBrandsMap(other.getVariantsJson());
            if (otherBrands.isEmpty()) {
                continue;
            }
            for (Map.Entry<String, List<String>> inEntry : incomingBrands.entrySet()) {
                String inBrand = inEntry.getKey();
                String inBrandKey = normalizeCompareKey(inBrand);
                for (Map.Entry<String, List<String>> otherEntry : otherBrands.entrySet()) {
                    if (!inBrandKey.equals(normalizeCompareKey(otherEntry.getKey()))) {
                        continue;
                    }
                    List<String> inModels = inEntry.getValue();
                    List<String> otherModels = otherEntry.getValue();
                    if (inModels.isEmpty() && otherModels.isEmpty()) {
                        throw new TaskTitleException("Brand '" + inBrand + "' already exists in product '" + other.getProductName() + "'.");
                    }
                    Set<String> otherModelKeys = otherModels.stream()
                            .map(this::normalizeCompareKey)
                            .collect(Collectors.toSet());
                    for (String inModel : inModels) {
                        if (otherModelKeys.contains(normalizeCompareKey(inModel))) {
                            throw new TaskTitleException("Same Brand '" + inBrand + "' and Model '" + inModel
                                    + "' already exists in product '" + other.getProductName() + "'.");
                        }
                    }
                }
            }
        }
    }

    private Map<String, List<String>> extractBrandsMap(String variantsJson) {
        String trimmed = safeTrim(variantsJson);
        if (trimmed.isEmpty()) {
            return Collections.emptyMap();
        }
        try {
            JsonNode root = objectMapper.readTree(trimmed);
            if (root == null || !root.has("brands") || !root.get("brands").isObject()) {
                return Collections.emptyMap();
            }
            Map<String, List<String>> map = new LinkedHashMap<>();
            Iterator<Map.Entry<String, JsonNode>> fields = root.get("brands").fields();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> entry = fields.next();
                String brand = safeTrim(entry.getKey()).replaceAll("\\s+", " ");
                if (brand.isEmpty()) continue;
                List<String> models = new ArrayList<>();
                if (entry.getValue() != null && entry.getValue().isArray()) {
                    for (JsonNode m : entry.getValue()) {
                        String model = safeTrim(m.asText("")).replaceAll("\\s+", " ");
                        if (!model.isEmpty()) models.add(model);
                    }
                }
                map.put(brand, models);
            }
            return map;
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    private String normalizeCompareKey(String val) {
        return safeTrim(val).replaceAll("\\s+", " ").toLowerCase();
    }

    private String normalizeImagesJson(String rawImages) {
        String trimmed = safeTrim(rawImages);
        if (trimmed.isEmpty() || "[]".equals(trimmed)) {
            return null;
        }
        try {
            List<String> parsed = objectMapper.readValue(trimmed, new TypeReference<List<String>>() {});
            List<String> cleaned = new ArrayList<>();
            for (String item : parsed) {
                String url = safeTrim(item);
                if (!url.isEmpty() && !cleaned.contains(url)) {
                    cleaned.add(url);
                }
            }
            if (cleaned.size() > 5) {
                throw new TaskTitleException("Maximum 5 photos are allowed per product.");
            }
            return cleaned.isEmpty() ? null : objectMapper.writeValueAsString(cleaned);
        } catch (TaskTitleException ex) {
            throw ex;
        } catch (Exception e) {
            throw new TaskTitleException("Product images format is invalid.");
        }
    }

    private List<String> parseImagesList(String imagesJson) {
        String trimmed = safeTrim(imagesJson);
        if (trimmed.isEmpty()) {
            return Collections.emptyList();
        }
        try {
            List<String> parsed = objectMapper.readValue(trimmed, new TypeReference<List<String>>() {});
            List<String> result = new ArrayList<>();
            for (String item : parsed) {
                String url = safeTrim(item);
                if (!url.isEmpty() && result.size() < 5) {
                    result.add(url);
                }
            }
            return result;
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    // ─── Helper Methods ────────────────────────────────────────

    private OrderComputation computeOrderFromDatabase(List<OnlineOrderRequestDto.OrderItemInput> inputs) {
        OrderComputation comp = new OrderComputation();
        boolean hasHardware = false;
        boolean hasSoftware = false;
        double maxHardwareDelivery = 0.0;

        for (OnlineOrderRequestDto.OrderItemInput input : inputs) {
            if (input == null) continue;
            int qty = input.getQuantity() != null ? input.getQuantity() : 0;
            if (qty < 1) {
                throw new TaskTitleException("Product quantity must be at least 1.");
            }

            OnlineProduct product = null;
            if (input.getProductId() != null) {
                product = onlineOrderDao.findProductById(input.getProductId());
            }
            if (product == null && input.getProductCode() != null) {
                product = onlineOrderDao.findProductByCode(input.getProductCode());
            }
            if (product == null || !Boolean.TRUE.equals(product.getActive())) {
                throw new TaskTitleException("Selected product is unavailable or invalid.");
            }

            if ("HARDWARE".equalsIgnoreCase(product.getProductType())) {
                hasHardware = true;
                double d = product.getDeliveryCharge() != null ? product.getDeliveryCharge() : 0.0;
                if (d > maxHardwareDelivery) {
                    maxHardwareDelivery = d;
                }
            } else {
                hasSoftware = true;
            }

            double unitPrice = product.getUnitPrice();
            double lineGross = round2(unitPrice * qty);
            double discPct = product.getDiscountPercent() != null ? product.getDiscountPercent() : 0.0;
            double lineDiscount = round2(lineGross * discPct / 100.0);
            double taxable = round2(lineGross - lineDiscount);
            double gstPct = product.getGstPercent() != null ? product.getGstPercent() : 18.0;
            double lineTax = round2(taxable * gstPct / 100.0);
            double lineTotal = round2(taxable + lineTax);

            comp.subtotal = round2(comp.subtotal + lineGross);
            comp.discount = round2(comp.discount + lineDiscount);
            comp.tax = round2(comp.tax + lineTax);

            OnlineOrderItem entity = OnlineOrderItem.builder()
                    .productId(product.getId())
                    .productCode(product.getProductCode())
                    .productName(product.getProductName())
                    .productType(product.getProductType())
                    .platform(product.getPlatform())
                    .brand(safeTrim(input.getBrand()))
                    .model(safeTrim(input.getModel()))
                    .configuration(safeTrim(input.getConfiguration()))
                    .quantity(qty)
                    .unitPrice(unitPrice)
                    .discountAmount(lineDiscount)
                    .gstPercent(gstPct)
                    .taxAmount(lineTax)
                    .totalPrice(lineTotal)
                    .build();
            comp.entities.add(entity);

            Map<String, Object> summary = new HashMap<>();
            summary.put("productId", product.getId());
            summary.put("productCode", product.getProductCode());
            summary.put("productName", product.getProductName());
            summary.put("productType", product.getProductType());
            summary.put("platform", product.getPlatform());
            summary.put("brand", entity.getBrand());
            summary.put("model", entity.getModel());
            summary.put("configuration", entity.getConfiguration());
            summary.put("quantity", qty);
            summary.put("unitPrice", unitPrice);
            summary.put("discountAmount", lineDiscount);
            summary.put("gstPercent", gstPct);
            summary.put("taxAmount", lineTax);
            summary.put("totalPrice", lineTotal);
            comp.itemSummaries.add(summary);
        }

        if (comp.entities.isEmpty()) {
            throw new TaskTitleException("Please select at least one valid product.");
        }

        comp.deliveryCharge = hasHardware ? round2(maxHardwareDelivery) : 0.0;
        comp.totalAmount = round2((comp.subtotal - comp.discount) + comp.tax + comp.deliveryCharge);
        if (hasHardware && hasSoftware) {
            comp.orderType = "MIXED";
        } else if (hasHardware) {
            comp.orderType = "HARDWARE_ONLY";
        } else {
            comp.orderType = "SOFTWARE_ONLY";
        }

        return comp;
    }

    private OnlineOrderDetailDto buildOrderDetailDto(OnlineOrder order) {
        List<OnlineOrderDetailDto.ItemDto> itemDtos = order.getItems().stream()
                .map(i -> OnlineOrderDetailDto.ItemDto.builder()
                        .id(i.getId())
                        .productId(i.getProductId())
                        .productCode(i.getProductCode())
                        .productName(i.getProductName())
                        .productType(i.getProductType())
                        .platform(i.getPlatform())
                        .brand(i.getBrand())
                        .model(i.getModel())
                        .configuration(i.getConfiguration())
                        .quantity(i.getQuantity())
                        .unitPrice(i.getUnitPrice())
                        .discountAmount(i.getDiscountAmount())
                        .gstPercent(i.getGstPercent())
                        .taxAmount(i.getTaxAmount())
                        .totalPrice(i.getTotalPrice())
                        .build())
                .collect(Collectors.toList());

        List<OnlineOrderDetailDto.PaymentInfoDto> paymentDtos = onlineOrderDao.findPaymentsByOnlineOrderId(order.getId())
                .stream()
                .map(p -> OnlineOrderDetailDto.PaymentInfoDto.builder()
                        .id(p.getId())
                        .gateway(p.getGateway())
                        .orderId(p.getOrderId())
                        .paymentId(p.getPaymentId())
                        .transactionId(p.getTransactionId())
                        .amount(p.getAmount())
                        .currency(p.getCurrency())
                        .status(p.getStatus())
                        .paymentTimestamp(p.getPaymentTimestamp())
                        .createdAt(p.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<OnlineOrderDetailDto.HistoryDto> historyDtos = onlineOrderDao.findHistoryByOrderId(order.getId())
                .stream()
                .map(h -> OnlineOrderDetailDto.HistoryDto.builder()
                        .id(h.getId())
                        .status(h.getStatus())
                        .remarks(h.getRemarks())
                        .changedBy(h.getChangedBy())
                        .changedAt(h.getChangedAt())
                        .build())
                .collect(Collectors.toList());

        return OnlineOrderDetailDto.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .orderDate(order.getCreatedAt())
                .orderType(order.getOrderType())
                .customerName(order.getCustomerName())
                .companyName(order.getCompanyName())
                .mobile(order.getMobile())
                .whatsapp(order.getWhatsapp())
                .email(order.getEmail())
                .address(order.getAddress())
                .city(order.getCity())
                .state(order.getState())
                .pincode(order.getPincode())
                .gstNumber(order.getGstNumber())
                .additionalRequirement(order.getAdditionalRequirement())
                .subtotal(order.getSubtotal())
                .discount(order.getDiscount())
                .tax(order.getTax())
                .deliveryCharge(order.getDeliveryCharge())
                .totalAmount(order.getTotalAmount())
                .currency(order.getCurrency())
                .paymentStatus(order.getPaymentStatus())
                .orderStatus(order.getOrderStatus())
                .paymentId(order.getPaymentId())
                .gatewayOrderId(order.getGatewayOrderId())
                .source(order.getSource())
                .updatedBy(order.getUpdatedBy())
                .courierName(order.getCourierName())
                .trackingNumber(order.getTrackingNumber())
                .trackingUrl(order.getTrackingUrl())
                .shippedAt(order.getShippedAt())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .items(itemDtos)
                .payments(paymentDtos)
                .statusHistory(historyDtos)
                .allowedNextStatuses(getAllowedNextStatuses(order.getOrderType(), order.getOrderStatus()))
                .build();
    }

    private List<String> getAllowedNextStatuses(String orderType, String currentStatus) {
        boolean isSoftwareOnly = "SOFTWARE_ONLY".equalsIgnoreCase(orderType);
        String curr = currentStatus != null ? currentStatus.toUpperCase() : "PENDING_PAYMENT";

        switch (curr) {
            case "PENDING_PAYMENT":
                return Arrays.asList("PAYMENT_SUCCESS", "CANCELLED");
            case "PAYMENT_SUCCESS":
                return isSoftwareOnly
                        ? Arrays.asList("ORDER_CONFIRMED", "ACTIVATION_PENDING", "CANCELLED", "REFUNDED")
                        : Arrays.asList("ORDER_CONFIRMED", "PROCESSING", "CANCELLED", "REFUNDED");
            case "ORDER_CONFIRMED":
                return isSoftwareOnly
                        ? Arrays.asList("ACTIVATION_PENDING", "ACTIVATED", "COMPLETED", "CANCELLED", "REFUNDED")
                        : Arrays.asList("PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED");
            case "PROCESSING":
                return Arrays.asList("SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED");
            case "SHIPPED":
                return Arrays.asList("DELIVERED", "CANCELLED", "REFUNDED");
            case "ACTIVATION_PENDING":
                return Arrays.asList("ACTIVATED", "COMPLETED", "CANCELLED", "REFUNDED");
            case "ACTIVATED":
                return Arrays.asList("COMPLETED", "REFUNDED");
            case "DELIVERED":
            case "COMPLETED":
            case "CANCELLED":
                return Collections.singletonList("REFUNDED");
            default:
                return Collections.emptyList();
        }
    }

    private Map<String, Object> buildOrderResponse(OnlineOrder order, boolean duplicate) {
        Map<String, Object> data = new HashMap<>();
        data.put("orderId", order.getId());
        data.put("orderNumber", order.getOrderNumber());
        data.put("orderType", order.getOrderType());
        data.put("customerName", order.getCustomerName());
        data.put("companyName", order.getCompanyName());
        data.put("mobile", order.getMobile());
        data.put("whatsapp", order.getWhatsapp());
        data.put("email", order.getEmail());
        data.put("address", order.getAddress());
        data.put("city", order.getCity());
        data.put("state", order.getState());
        data.put("pincode", order.getPincode());
        data.put("gstNumber", order.getGstNumber());
        data.put("subtotal", order.getSubtotal());
        data.put("discount", order.getDiscount());
        data.put("tax", order.getTax());
        data.put("deliveryCharge", order.getDeliveryCharge());
        data.put("totalAmount", order.getTotalAmount());
        data.put("currency", order.getCurrency());
        data.put("paymentStatus", order.getPaymentStatus());
        data.put("orderStatus", order.getOrderStatus());
        data.put("paymentId", order.getPaymentId());
        data.put("createdAt", order.getCreatedAt());
        data.put("duplicate", duplicate);
        data.put("items", order.getItems().stream().map(i -> {
            Map<String, Object> m = new HashMap<>();
            m.put("productName", i.getProductName());
            m.put("productType", i.getProductType());
            m.put("platform", i.getPlatform());
            m.put("brand", i.getBrand());
            m.put("model", i.getModel());
            m.put("configuration", i.getConfiguration());
            m.put("quantity", i.getQuantity());
            m.put("unitPrice", i.getUnitPrice());
            m.put("discountAmount", i.getDiscountAmount());
            m.put("gstPercent", i.getGstPercent());
            m.put("taxAmount", i.getTaxAmount());
            m.put("totalPrice", i.getTotalPrice());
            return m;
        }).collect(Collectors.toList()));
        return data;
    }

    private void sendOrderPlacedEmail(OnlineOrder order) {
        try {
            if (order.getEmail() != null && !order.getEmail().isEmpty()) {
                StringBuilder itemsHtml = new StringBuilder("<ul>");
                for (OnlineOrderItem item : order.getItems()) {
                    itemsHtml.append("<li><b>").append(escapeHtml(item.getProductName())).append("</b>");
                    if (item.getPlatform() != null && !"NONE".equalsIgnoreCase(item.getPlatform())) {
                        itemsHtml.append(" (").append(escapeHtml(item.getPlatform())).append(")");
                    }
                    itemsHtml.append(" &times; ").append(item.getQuantity())
                            .append(" — &#8377;").append(String.format("%.2f", item.getTotalPrice()))
                            .append("</li>");
                }
                itemsHtml.append("</ul>");

                String body = "<p>Hello <b>" + escapeHtml(order.getCustomerName()) + "</b>,</p>"
                        + "<p>Your online order <b>" + escapeHtml(order.getOrderNumber()) + "</b> has been received and is awaiting payment completion.</p>"
                        + "<p><b>Order Total:</b> &#8377;" + String.format("%.2f", order.getTotalAmount()) + "</p>"
                        + "<p><b>Items:</b></p>" + itemsHtml;

                emailService.sendGenericHtmlEmailAsync(
                        order.getEmail(),
                        "Order Received: " + order.getOrderNumber() + " | QunicApp",
                        emailService.wrapBrandedEmail("Order Received", "Order #" + escapeHtml(order.getOrderNumber()), body)
                );
            }
        } catch (Exception e) {
            logger.warn("Failed to queue order placed email: {}", e.getMessage());
        }
    }

    private void sendOrderConfirmationEmails(OnlineOrder order) {
        try {
            StringBuilder itemsHtml = new StringBuilder("<ul>");
            for (OnlineOrderItem item : order.getItems()) {
                itemsHtml.append("<li><b>").append(escapeHtml(item.getProductName())).append("</b>");
                if (item.getPlatform() != null && !"NONE".equalsIgnoreCase(item.getPlatform())) {
                    itemsHtml.append(" (").append(escapeHtml(item.getPlatform())).append(")");
                }
                if (item.getBrand() != null && !item.getBrand().isEmpty()) {
                    itemsHtml.append(" - ").append(escapeHtml(item.getBrand()));
                    if (item.getModel() != null && !item.getModel().isEmpty()) {
                        itemsHtml.append(" ").append(escapeHtml(item.getModel()));
                    }
                }
                itemsHtml.append(" &times; ").append(item.getQuantity())
                        .append(" — &#8377;").append(String.format("%.2f", item.getTotalPrice()))
                        .append("</li>");
            }
            itemsHtml.append("</ul>");

            if (order.getEmail() != null && !order.getEmail().isEmpty()) {
                String customerBody = "<p>Hello <b>" + escapeHtml(order.getCustomerName()) + "</b>,</p>"
                        + "<p>Thank you for your order with QunicApp! Your payment has been verified and your order is confirmed.</p>"
                        + "<p><b>Order Number:</b> " + escapeHtml(order.getOrderNumber()) + "<br/>"
                        + "<b>Payment ID:</b> " + escapeHtml(order.getPaymentId()) + "<br/>"
                        + "<b>Total Paid:</b> &#8377;" + String.format("%.2f", order.getTotalAmount()) + "</p>"
                        + "<p><b>Order Items:</b></p>" + itemsHtml;

                emailService.sendGenericHtmlEmailAsync(
                        order.getEmail(),
                        "Order Confirmed: " + order.getOrderNumber() + " | QunicApp",
                        emailService.wrapBrandedEmail("Order Confirmed!", "Order #" + escapeHtml(order.getOrderNumber()), customerBody)
                );
            }

            SuperAdmin admin = superAdminDao.findByUsername("superadmin");
            if (admin != null && admin.getEmail() != null && !admin.getEmail().isEmpty()) {
                String adminBody = "<p>A new online order payment has been confirmed:</p>"
                        + "<p><b>Order Number:</b> " + escapeHtml(order.getOrderNumber()) + "<br/>"
                        + "<b>Customer:</b> " + escapeHtml(order.getCustomerName()) + " (" + escapeHtml(order.getMobile()) + ")<br/>"
                        + "<b>Company:</b> " + escapeHtml(order.getCompanyName()) + "<br/>"
                        + "<b>Total Amount:</b> &#8377;" + String.format("%.2f", order.getTotalAmount()) + "<br/>"
                        + "<b>Payment ID:</b> " + escapeHtml(order.getPaymentId()) + "</p>"
                        + itemsHtml;

                emailService.sendGenericHtmlEmailAsync(
                        admin.getEmail(),
                        "New Paid Online Order: " + order.getOrderNumber(),
                        emailService.wrapBrandedEmail("New Paid Online Order", "SuperAdmin Notification", adminBody)
                );
            }
        } catch (Exception e) {
            logger.warn("Failed to queue order confirmation email: {}", e.getMessage());
        }
    }

    private void saveAudit(String adminUsername, String action, String entityId, String details, HttpServletRequest request) {
        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action(action)
                    .entityType("ONLINE_ORDER")
                    .entityId(entityId)
                    .details(details)
                    .ipAddress(request != null ? request.getRemoteAddr() : "UNKNOWN")
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception e) {
            logger.warn("Could not save audit log: {}", e.getMessage());
        }
    }

    private LocalDateTime[] resolveDateRange(String dateFilter, String startDate, String endDate) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        if (dateFilter == null || dateFilter.trim().isEmpty() || "ALL".equalsIgnoreCase(dateFilter.trim())) {
            return new LocalDateTime[]{null, null};
        }
        String df = dateFilter.trim().toUpperCase();
        LocalDate today = LocalDate.now();
        switch (df) {
            case "TODAY":
                start = today.atStartOfDay();
                end = today.atTime(LocalTime.MAX);
                break;
            case "YESTERDAY":
                start = today.minusDays(1).atStartOfDay();
                end = today.minusDays(1).atTime(LocalTime.MAX);
                break;
            case "LAST_7_DAYS":
                start = today.minusDays(6).atStartOfDay();
                end = today.atTime(LocalTime.MAX);
                break;
            case "LAST_30_DAYS":
                start = today.minusDays(29).atStartOfDay();
                end = today.atTime(LocalTime.MAX);
                break;
            case "CUSTOM":
                try {
                    if (startDate != null && !startDate.trim().isEmpty()) {
                        start = LocalDate.parse(startDate.trim()).atStartOfDay();
                    }
                    if (endDate != null && !endDate.trim().isEmpty()) {
                        end = LocalDate.parse(endDate.trim()).atTime(LocalTime.MAX);
                    }
                } catch (Exception ignored) {}
                break;
            default:
                break;
        }
        return new LocalDateTime[]{start, end};
    }

    private String generateOrderNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String randPart = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "ORD-" + datePart + "-" + randPart;
    }

    private String safeTrim(String val) {
        return val != null ? val.trim() : "";
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private static class OrderComputation {
        String orderType;
        double subtotal = 0.0;
        double discount = 0.0;
        double tax = 0.0;
        double deliveryCharge = 0.0;
        double totalAmount = 0.0;
        List<OnlineOrderItem> entities = new ArrayList<>();
        List<Map<String, Object>> itemSummaries = new ArrayList<>();
    }
}
