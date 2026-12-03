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
            d.setId(10L);
            return d;
        });

        Map<String, Object> res = demoRequestService.submitDemoRequest(dto);
        assertNotNull(res.get("requestNumber"));
        assertTrue(res.get("requestNumber").toString().startsWith("DEMO-"));
        assertEquals("Offline", res.get("demoMode"));
        assertEquals(false, res.get("duplicate"));

        // Duplicate submission with same idempotencyKey
        DemoRequest saved = DemoRequest.builder().id(10L).requestNumber(res.get("requestNumber").toString())
                .name("Amit Verma").mobile("9876543210").status("NEW").build();
        when(demoRequestDao.findByIdempotencyKey("demo-key-1")).thenReturn(saved);
        Map<String, Object> dupRes = demoRequestService.submitDemoRequest(dto);
        assertEquals(true, dupRes.get("duplicate"));
        assertEquals(saved.getRequestNumber(), dupRes.get("requestNumber"));

        // Scheduled status update sends detailed email
        DemoRequest fullSaved = DemoRequest.builder()
                .id(10L).requestNumber(res.get("requestNumber").toString())
                .name("Amit Verma").companyName("Verma Electronics").mobile("9876543210")
                .email("amit@example.com").address("123 Main Market").city("Patna").state("Bihar")
                .demoMode("Offline").status("NEW").build();
        when(demoRequestDao.findById(10L)).thenReturn(fullSaved);
        DemoRequest scheduled = demoRequestService.updateDemoStatus(
                10L, "SCHEDULED", "Meet link: https://meet.example.com/demo", "2026-12-10", "11:00 AM - 12:00 PM", "superadmin", null);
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
                .id(1).orderId("order_rzp_123").onlineOrderId(200L).amount(6372.0).status("PENDING").build();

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
