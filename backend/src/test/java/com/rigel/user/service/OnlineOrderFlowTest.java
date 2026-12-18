package com.rigel.user.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

import com.rigel.user.config.RazorpayConfig;
import com.rigel.user.controller.OnlineOrderController;
import com.rigel.user.dao.IDemoRequestDao;
import com.rigel.user.dao.IOnlineOrderDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.exception.UnauthorizedException;
import com.rigel.user.model.DemoRequest;
import com.rigel.user.model.OnlineOrder;
import com.rigel.user.model.OnlineOrderItem;
import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.OrderStatusHistory;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.dto.DemoRequestDto;
import com.rigel.user.model.dto.OnlineOrderDetailDto;
import com.rigel.user.model.dto.OnlineOrderRequestDto;
import com.rigel.user.security.JwtConfig;
import com.rigel.user.serviceimpl.DemoRequestServiceImpl;
import com.rigel.user.serviceimpl.EmailService;
import com.rigel.user.serviceimpl.OnlineOrderServiceImpl;
import com.rigel.user.serviceimpl.RazorpayServiceImpl;

public class OnlineOrderFlowTest {

    private IOnlineOrderDao onlineOrderDao;
    private IDemoRequestDao demoRequestDao;
    private ISuperAdminDao superAdminDao;
    private RazorpayConfig razorpayConfig;
    private RazorpayServiceImpl razorpayService;
    private EmailService emailService;
    private OnlineOrderServiceImpl onlineOrderService;
    private DemoRequestServiceImpl demoRequestService;
    private OnlineOrderController onlineOrderController;

    private OnlineProduct barcodePrinter;
    private OnlineProduct thermalPrinter;
    private OnlineProduct desktopSoftware;
    private OnlineProduct androidSoftware;

    @BeforeEach
    public void setup() {
        onlineOrderDao = mock(IOnlineOrderDao.class);
        demoRequestDao = mock(IDemoRequestDao.class);
        superAdminDao = mock(ISuperAdminDao.class);
        emailService = mock(EmailService.class);

        razorpayConfig = new RazorpayConfig();
        razorpayConfig.setKeyId("rzp_test_Tq0RoZ2YthqiqP");
        razorpayConfig.setKeySecret("zYalDyZYGBKCOlwc05bN2TWT");
        razorpayConfig.setMockMode(false);

        razorpayService = new RazorpayServiceImpl();
        ReflectionTestUtils.setField(razorpayService, "razorpayConfig", razorpayConfig);

        onlineOrderService = new OnlineOrderServiceImpl();
        ReflectionTestUtils.setField(onlineOrderService, "onlineOrderDao", onlineOrderDao);
        ReflectionTestUtils.setField(onlineOrderService, "demoRequestDao", demoRequestDao);
        ReflectionTestUtils.setField(onlineOrderService, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(onlineOrderService, "razorpayService", razorpayService);
        ReflectionTestUtils.setField(onlineOrderService, "emailService", emailService);

        demoRequestService = new DemoRequestServiceImpl();
        ReflectionTestUtils.setField(demoRequestService, "demoRequestDao", demoRequestDao);
        ReflectionTestUtils.setField(demoRequestService, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(demoRequestService, "emailService", emailService);

        JwtConfig jwtConfig = new JwtConfig("6f9655cabe4fc36ca8f01d6c8606021e2b048c91ac0e4a7edda4875c86d3452c", 86400000L);
        ReflectionTestUtils.setField(jwtConfig, "header", "Authorization");

        onlineOrderController = new OnlineOrderController();
        ReflectionTestUtils.setField(onlineOrderController, "onlineOrderService", onlineOrderService);
        ReflectionTestUtils.setField(onlineOrderController, "demoRequestService", demoRequestService);
        ReflectionTestUtils.setField(onlineOrderController, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(onlineOrderController, "jwtConfig", jwtConfig);

        barcodePrinter = OnlineProduct.builder()
                .id(1L).productCode("BARCODE_PRINTER").productName("Barcode Printer")
                .productType("HARDWARE").platform("NONE").unitPrice(8500.0)
                .discountPercent(5.0).gstPercent(18.0).deliveryCharge(250.0).active(true).build();

        thermalPrinter = OnlineProduct.builder()
                .id(2L).productCode("THERMAL_PRINTER").productName("Thermal Printer")
                .productType("HARDWARE").platform("NONE").unitPrice(5500.0)
                .discountPercent(5.0).gstPercent(18.0).deliveryCharge(200.0).active(true).build();

        desktopSoftware = OnlineProduct.builder()
                .id(3L).productCode("SOFTWARE_DESKTOP").productName("Software Desktop")
                .productType("SOFTWARE").platform("DESKTOP").unitPrice(6000.0)
                .discountPercent(10.0).gstPercent(18.0).deliveryCharge(0.0).active(true).build();

        androidSoftware = OnlineProduct.builder()
                .id(4L).productCode("SOFTWARE_MOBILE_ANDROID").productName("Software Mobile (Android)")
                .productType("SOFTWARE").platform("ANDROID").unitPrice(3500.0)
                .discountPercent(0.0).gstPercent(18.0).deliveryCharge(0.0).active(true).build();

        when(onlineOrderDao.findProductById(1L)).thenReturn(barcodePrinter);
        when(onlineOrderDao.findProductById(2L)).thenReturn(thermalPrinter);
        when(onlineOrderDao.findProductById(3L)).thenReturn(desktopSoftware);
        when(onlineOrderDao.findProductById(4L)).thenReturn(androidSoftware);
    }

    @Test
    public void testDemoBookingAndDuplicatePrevention() {
        // Offline without address/city/state should fail validation
        DemoRequestDto invalidOffline = DemoRequestDto.builder()
                .name("Amit Verma")
                .mobile("9876543210")
                .demoMode("Offline")
                .build();
        assertThrows(TaskTitleException.class, () -> demoRequestService.submitDemoRequest(invalidOffline));

        DemoRequestDto dto = DemoRequestDto.builder()
                .idempotencyKey("demo-key-1")
                .name("Amit Verma")
                .companyName("Verma Electronics")
                .mobile("9876543210")
                .email("amit@example.com")
                .address("123 Main Market")
                .city("Patna")
                .state("Bihar")
                .demoMode("Offline")
                .build();

        when(demoRequestDao.findByIdempotencyKey("demo-key-1")).thenReturn(null);
        when(demoRequestDao.findRecentDuplicate(eq("9876543210"), eq("Offline"), any())).thenReturn(null);
        when(demoRequestDao.save(any(DemoRequest.class))).thenAnswer(inv -> {
            DemoRequest d = inv.getArgument(0);
            d.setId("demo-10");
            return d;
        });

        Map<String, Object> res = demoRequestService.submitDemoRequest(dto);
        assertNotNull(res.get("requestNumber"));
        assertTrue(res.get("requestNumber").toString().startsWith("DEMO-"));
        assertEquals("Offline", res.get("demoMode"));
        assertEquals(false, res.get("duplicate"));

        // Duplicate submission with same idempotencyKey
        DemoRequest saved = DemoRequest.builder().id("demo-10").requestNumber(res.get("requestNumber").toString())
                .name("Amit Verma").mobile("9876543210").status("NEW").build();
        when(demoRequestDao.findByIdempotencyKey("demo-key-1")).thenReturn(saved);
        Map<String, Object> dupRes = demoRequestService.submitDemoRequest(dto);
        assertEquals(true, dupRes.get("duplicate"));
        assertEquals(saved.getRequestNumber(), dupRes.get("requestNumber"));

        // Scheduled status update sends detailed email
        DemoRequest fullSaved = DemoRequest.builder()
                .id("demo-10").requestNumber(res.get("requestNumber").toString())
                .name("Amit Verma").companyName("Verma Electronics").mobile("9876543210")
                .email("amit@example.com").address("123 Main Market").city("Patna").state("Bihar")
                .demoMode("Offline").status("NEW").build();
        when(demoRequestDao.findById("demo-10")).thenReturn(fullSaved);
        DemoRequest scheduled = demoRequestService.updateDemoStatus(
                "demo-10", "SCHEDULED", "Meet link: https://meet.example.com/demo", "2026-12-10", "11:00 AM - 12:00 PM", "superadmin", null);
        assertEquals("SCHEDULED", scheduled.getStatus());
        assertEquals("2026-12-10", scheduled.getPreferredDate());
        assertEquals("11:00 AM - 12:00 PM", scheduled.getPreferredTime());
        verify(emailService).wrapBrandedEmail(
                eq("QunicApp Demo SCHEDULED"),
                eq("Demo Schedule Confirmed (Offline)"),
                org.mockito.ArgumentMatchers.contains("Meet link: https://meet.example.com/demo")
        );
        verify(emailService).sendGenericHtmlEmailAsync(
                eq("amit@example.com"),
                org.mockito.ArgumentMatchers.contains("Demo Scheduled:"),
                any()
        );
    }

    @Test
    public void testOrderCalculationAndQuantityValidation() {
        OnlineOrderRequestDto badQty = OnlineOrderRequestDto.builder()
                .items(Collections.singletonList(
                        OnlineOrderRequestDto.OrderItemInput.builder().productId(1L).quantity(0).build()))
                .build();
        assertThrows(TaskTitleException.class, () -> onlineOrderService.calculateOrderQuote(badQty));

        OnlineOrderRequestDto valid = OnlineOrderRequestDto.builder()
                .items(Arrays.asList(
                        OnlineOrderRequestDto.OrderItemInput.builder().productId(1L).quantity(2).brand("TSC").model("TE244").build(),
                        OnlineOrderRequestDto.OrderItemInput.builder().productId(3L).quantity(1).build(),
                        OnlineOrderRequestDto.OrderItemInput.builder().productId(4L).quantity(2).build()
                ))
                .build();

        Map<String, Object> quote = onlineOrderService.calculateOrderQuote(valid);
        assertEquals("MIXED", quote.get("orderType"));
        assertEquals(30000.0, (Double) quote.get("subtotal"), 0.01);
        assertEquals(250.0, (Double) quote.get("deliveryCharge"), 0.01);
        assertTrue((Double) quote.get("totalAmount") > 30000.0);
    }

    @Test
    public void testOrderCreationAndIdempotency() {
        OnlineOrderRequestDto req = OnlineOrderRequestDto.builder()
                .idempotencyKey("ord-key-1")
                .customerName("Rakesh Sharma")
                .companyName("Sharma Retail")
                .mobile("9876543211")
                .email("rakesh@example.com")
                .address("MG Road")
                .city("Bhopal")
                .state("MP")
                .pincode("462001")
                .items(Collections.singletonList(
                        OnlineOrderRequestDto.OrderItemInput.builder().productId(1L).quantity(2).build()))
                .build();

        when(onlineOrderDao.findOrderByIdempotencyKey("ord-key-1")).thenReturn(null);
        when(onlineOrderDao.saveOrder(any(OnlineOrder.class))).thenAnswer(inv -> {
            OnlineOrder o = inv.getArgument(0);
            o.setId(101L);
            return o;
        });

        Map<String, Object> created = onlineOrderService.createOrder(req);
        assertEquals("PENDING_PAYMENT", created.get("orderStatus"));
        assertEquals("PENDING", created.get("paymentStatus"));
        assertEquals(false, created.get("duplicate"));

        // Duplicate order submission
        OnlineOrder existing = OnlineOrder.builder().id(101L).orderNumber(created.get("orderNumber").toString())
                .customerName("Rakesh Sharma").mobile("9876543211").orderType("HARDWARE_ONLY")
                .subtotal(17000.0).discount(850.0).tax(2907.0).deliveryCharge(250.0).totalAmount(19307.0)
                .paymentStatus("PENDING").orderStatus("PENDING_PAYMENT").items(Collections.emptyList()).build();
        when(onlineOrderDao.findOrderByIdempotencyKey("ord-key-1")).thenReturn(existing);

        Map<String, Object> dup = onlineOrderService.createOrder(req);
        assertEquals(true, dup.get("duplicate"));
        assertEquals(existing.getOrderNumber(), dup.get("orderNumber"));
    }

    @Test
    public void testPaymentVerificationIdempotencyAndFailure() throws Exception {
        OnlineOrder order = OnlineOrder.builder()
                .id(200L)
                .orderNumber("ORD-20261203-ABC123")
                .customerName("Priya")
                .mobile("9876543212")
                .email("priya@example.com")
                .orderType("SOFTWARE_ONLY")
                .subtotal(6000.0).discount(600.0).tax(972.0).deliveryCharge(0.0).totalAmount(6372.0)
                .currency("INR")
                .paymentStatus("PENDING")
                .orderStatus("PENDING_PAYMENT")
                .gatewayOrderId("order_rzp_123")
                .items(Collections.singletonList(OnlineOrderItem.builder()
                        .productId(3L).productName("Software Desktop").productType("SOFTWARE")
                        .platform("DESKTOP").quantity(1).unitPrice(6000.0).totalPrice(6372.0).build()))
                .build();

        PaymentTransaction tx = PaymentTransaction.builder()
                .id("tx-1").orderId("order_rzp_123").onlineOrderId(200L).amount(6372.0).status("PENDING").build();

        when(onlineOrderDao.findOrderWithItemsById(200L)).thenReturn(order);
        when(onlineOrderDao.findOrderById(200L)).thenReturn(order);
        when(superAdminDao.findPaymentTransactionByOrderId("order_rzp_123")).thenReturn(tx);
        when(onlineOrderDao.saveOrder(any(OnlineOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1. Invalid signature must fail
        Map<String, Object> badVerify = new HashMap<>();
        badVerify.put("orderId", 200L);
        badVerify.put("razorpayOrderId", "order_rzp_123");
        badVerify.put("razorpayPaymentId", "pay_999");
        badVerify.put("razorpaySignature", "tampered_sig");
        assertThrows(TaskTitleException.class, () -> onlineOrderService.verifyPayment(badVerify));
        assertEquals("FAILED", order.getPaymentStatus());

        // 2. Valid HMAC SHA256 signature must succeed
        order.setPaymentStatus("PENDING");
        tx.setStatus("PENDING");
        String validSig = hmacSha256("order_rzp_123|pay_valid_001", "zYalDyZYGBKCOlwc05bN2TWT");
        Map<String, Object> goodVerify = new HashMap<>();
        goodVerify.put("orderId", 200L);
        goodVerify.put("razorpayOrderId", "order_rzp_123");
        goodVerify.put("razorpayPaymentId", "pay_valid_001");
        goodVerify.put("razorpaySignature", validSig);

        Map<String, Object> verifiedRes = onlineOrderService.verifyPayment(goodVerify);
        assertEquals("SUCCESS", verifiedRes.get("paymentStatus"));
        assertEquals("ORDER_CONFIRMED", verifiedRes.get("orderStatus"));
        assertEquals(false, verifiedRes.get("alreadyVerified"));

        // 3. Duplicate callback must be idempotent
        Map<String, Object> dupCallback = onlineOrderService.verifyPayment(goodVerify);
        assertEquals(true, dupCallback.get("alreadyVerified"));
    }

    @Test
    public void testSoftwareAndHardwareOrderLifecycle() {
        OnlineOrder swOrder = OnlineOrder.builder()
                .id(300L).orderNumber("ORD-SW-1").customerName("Dev").mobile("9876543213")
                .orderType("SOFTWARE_ONLY").orderStatus("ORDER_CONFIRMED").paymentStatus("SUCCESS")
                .subtotal(3500.0).discount(0.0).tax(630.0).deliveryCharge(0.0).totalAmount(4130.0)
                .items(Collections.emptyList()).build();
        when(onlineOrderDao.findOrderWithItemsById(300L)).thenReturn(swOrder);
        when(onlineOrderDao.saveOrder(any(OnlineOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(onlineOrderDao.findHistoryByOrderId(300L)).thenReturn(Collections.singletonList(
                OrderStatusHistory.builder().id(1L).orderId(300L).status("ACTIVATED").changedBy("superadmin").changedAt(LocalDateTime.now()).build()
        ));

        // Hardware shipping status should be rejected for SOFTWARE_ONLY order
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.updateOrderStatus(300L, "SHIPPED", "Attempt invalid", "superadmin", new MockHttpServletRequest()));

        OnlineOrderDetailDto activated = onlineOrderService.updateOrderStatus(
                300L, "ACTIVATED", "License activated", "superadmin", new MockHttpServletRequest());
        assertEquals("ACTIVATED", activated.getOrderStatus());

        // HARDWARE_ONLY order moving to SHIPPED requires courier & tracking and sends tracking email
        OnlineOrder hwOrder = OnlineOrder.builder()
                .id(301L).orderNumber("ORD-HW-1").customerName("Karan").mobile("9876543214")
                .email("karan@example.com").address("Plot 9").city("Delhi").state("Delhi").pincode("110001")
                .orderType("HARDWARE_ONLY").orderStatus("ORDER_CONFIRMED").paymentStatus("SUCCESS")
                .subtotal(8500.0).discount(425.0).tax(1453.5).deliveryCharge(250.0).totalAmount(9778.5)
                .items(Collections.singletonList(OnlineOrderItem.builder()
                        .productId(1L).productName("Barcode Printer").productType("HARDWARE")
                        .platform("NONE").quantity(1).unitPrice(8500.0).totalPrice(9528.5).build()))
                .build();
        when(onlineOrderDao.findOrderWithItemsById(301L)).thenReturn(hwOrder);
        when(onlineOrderDao.findHistoryByOrderId(301L)).thenReturn(Collections.emptyList());

        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.updateOrderStatus(301L, "SHIPPED", "Missing courier", "superadmin", new MockHttpServletRequest()));

        OnlineOrderDetailDto shipped = onlineOrderService.updateOrderStatus(
                301L, "SHIPPED", "Dispatched today", "BlueDart", "AWB99887766", "https://track.example.com/AWB99887766",
                "superadmin", new MockHttpServletRequest());
        assertEquals("SHIPPED", shipped.getOrderStatus());
        assertEquals("BlueDart", shipped.getCourierName());
        assertEquals("AWB99887766", shipped.getTrackingNumber());
        assertEquals("https://track.example.com/AWB99887766", shipped.getTrackingUrl());
        verify(emailService).wrapBrandedEmail(
                eq("Order Status Updated: SHIPPED"),
                eq("Order #ORD-HW-1"),
                org.mockito.ArgumentMatchers.contains("AWB99887766")
        );
        verify(emailService).sendGenericHtmlEmailAsync(
                eq("karan@example.com"),
                eq("QunicApp Order ORD-HW-1 - SHIPPED"),
                any()
        );
    }

    @Test
    public void testUnauthorizedAccessToSuperAdminOnlineApis() {
        MockHttpServletRequest unauthReq = new MockHttpServletRequest();
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getOnlineDashboard(unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getAllOrders(null, null, null, null, null, null, "createdAt", "DESC", 0, 10, unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getOrderDetail(1L, unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.updateOrderStatus(1L, Collections.singletonMap("status", "CANCELLED"), unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getDemoRequests(null, null, null, null, null, 0, 10, unauthReq));

        // Non-SuperAdmin / owner token in header
        MockHttpServletRequest badTokenReq = new MockHttpServletRequest();
        badTokenReq.addHeader("Authorization", "Bearer invalid.jwt.token");
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getOnlineDashboard(badTokenReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.getAllProductsForAdmin(unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.createOnlineProduct(new OnlineProduct(), unauthReq));
        assertThrows(UnauthorizedException.class, () -> onlineOrderController.deleteOnlineProduct(1L, unauthReq));
    }

    @Test
    public void testSuperAdminOnlineProductCrud() {
        when(onlineOrderDao.findProductByCode("POS_DRAWER_XL")).thenReturn(null);
        when(onlineOrderDao.countProducts()).thenReturn(6L);
        when(onlineOrderDao.saveProduct(any(OnlineProduct.class))).thenAnswer(inv -> {
            OnlineProduct p = inv.getArgument(0);
            if (p.getId() == null) p.setId(55L);
            return p;
        });

        OnlineProduct req = OnlineProduct.builder()
                .productCode("pos_drawer_xl")
                .productName("Cash Drawer XL")
                .productType("HARDWARE")
                .description("Heavy duty 5-note metal cash drawer")
                .unitPrice(3200.0)
                .discountPercent(5.0)
                .gstPercent(18.0)
                .deliveryCharge(120.0)
                .variantsJson("{\"brands\":{\"TVS\":[\"CD-405\"],\"Epson\":[\"TM-Drawer\"]}}")
                .imagesJson("[\"/online/products/photos/p1.jpg\",\"/online/products/photos/p2.jpg\"]")
                .build();

        OnlineProduct created = onlineOrderService.createOnlineProduct(req, "superadmin", new MockHttpServletRequest());
        assertEquals(55L, created.getId());
        assertEquals("POS_DRAWER_XL", created.getProductCode());
        assertEquals("NONE", created.getPlatform());
        assertTrue(Boolean.TRUE.equals(created.getActive()));
        assertEquals(7, created.getSortOrder());
        assertTrue(created.getImagesJson().contains("/online/products/photos/p1.jpg"));

        OnlineProduct tooManyPhotos = OnlineProduct.builder()
                .productCode("TOO_MANY_PHOTOS")
                .productName("Over Limit")
                .productType("HARDWARE")
                .unitPrice(1000.0)
                .imagesJson("[\"/1.jpg\",\"/2.jpg\",\"/3.jpg\",\"/4.jpg\",\"/5.jpg\",\"/6.jpg\"]")
                .build();
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.createOnlineProduct(tooManyPhotos, "superadmin", new MockHttpServletRequest()));

        when(onlineOrderDao.findProductByCode("POS_DRAWER_XL")).thenReturn(created);
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.createOnlineProduct(req, "superadmin", new MockHttpServletRequest()));

        when(onlineOrderDao.findProductById(55L)).thenReturn(created);
        OnlineProduct updateReq = OnlineProduct.builder()
                .productName("Cash Drawer XL Pro")
                .unitPrice(3500.0)
                .active(false)
                .build();
        OnlineProduct updated = onlineOrderService.updateOnlineProduct(55L, updateReq, "superadmin", new MockHttpServletRequest());
        assertEquals("Cash Drawer XL Pro", updated.getProductName());
        assertEquals(3500.0, updated.getUnitPrice());
        assertFalse(Boolean.TRUE.equals(updated.getActive()));

        OnlineProduct toggled = onlineOrderService.toggleOnlineProductStatus(55L, true, "superadmin", new MockHttpServletRequest());
        assertTrue(Boolean.TRUE.equals(toggled.getActive()));

        // Adding another product with the same name but a distinct brand/model auto-generates unique productCode
        when(onlineOrderDao.findAllProducts()).thenReturn(Arrays.asList(barcodePrinter, created));
        when(onlineOrderDao.findProductByCode("BARCODE_PRINTER")).thenReturn(barcodePrinter);
        when(onlineOrderDao.findProductByCode("BARCODE_PRINTER_2")).thenReturn(null);

        OnlineProduct sameNameDifferentBrand = OnlineProduct.builder()
                .productName("Barcode Printer")
                .productType("HARDWARE")
                .unitPrice(7900.0)
                .variantsJson("{\"brands\":{\"Godex\":[\"G500\"]}}")
                .build();
        OnlineProduct createdSameName = onlineOrderService.createOnlineProduct(
                sameNameDifferentBrand, "superadmin", new MockHttpServletRequest());
        assertEquals("BARCODE_PRINTER_2", createdSameName.getProductCode());
        assertEquals("Barcode Printer", createdSameName.getProductName());

        OnlineProduct dupModelInSameProduct = OnlineProduct.builder()
                .productCode("NEW_SCANNER")
                .productName("2D Scanner")
                .productType("HARDWARE")
                .unitPrice(3200.0)
                .variantsJson("{\"brands\":{\"Honeywell\":[\"1450g\",\"1450G\"]}}")
                .build();
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.createOnlineProduct(dupModelInSameProduct, "superadmin", new MockHttpServletRequest()));

        OnlineProduct dupBrandInSameProduct = OnlineProduct.builder()
                .productCode("NEW_SCANNER_2")
                .productName("Wireless Scanner")
                .productType("HARDWARE")
                .unitPrice(3800.0)
                .variantsJson("{\"brands\":{\"Zebra\":[\"DS2208\"],\"zebra\":[\"DS4608\"]}}")
                .build();
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.createOnlineProduct(dupBrandInSameProduct, "superadmin", new MockHttpServletRequest()));

        OnlineProduct crossProductDupBrandModel = OnlineProduct.builder()
                .productCode("ANOTHER_DRAWER")
                .productName("Metal Cash Box")
                .productType("HARDWARE")
                .unitPrice(2900.0)
                .variantsJson("{\"brands\":{\"TVS\":[\"cd-405\"]}}")
                .build();
        assertThrows(TaskTitleException.class, () ->
                onlineOrderService.createOnlineProduct(crossProductDupBrandModel, "superadmin", new MockHttpServletRequest()));

        onlineOrderService.deleteOnlineProduct(55L, "superadmin", new MockHttpServletRequest());
        verify(onlineOrderDao).deleteProduct(created);

        when(onlineOrderDao.findProductById(999L)).thenReturn(null);
        assertThrows(TaskTitleNotFound.class, () ->
                onlineOrderService.deleteOnlineProduct(999L, "superadmin", new MockHttpServletRequest()));
    }

    private String hmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) sb.append('0');
            sb.append(hex);
        }
        return sb.toString();
    }
}
