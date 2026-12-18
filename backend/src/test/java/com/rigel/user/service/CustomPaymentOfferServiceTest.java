package com.rigel.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.rigel.user.dao.ICustomPaymentOfferDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.model.CustomPaymentOffer;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.User;
import com.rigel.user.serviceimpl.CustomPaymentOfferServiceImpl;

public class CustomPaymentOfferServiceTest {

    private ICustomPaymentOfferDao offerDao;
    private ISuperAdminDao superAdminDao;
    private IRazorpayService razorpayService;
    private CustomPaymentOfferServiceImpl offerService;

    @BeforeEach
    public void setup() {
        offerDao = mock(ICustomPaymentOfferDao.class);
        superAdminDao = mock(ISuperAdminDao.class);
        razorpayService = mock(IRazorpayService.class);

        offerService = new CustomPaymentOfferServiceImpl();
        ReflectionTestUtils.setField(offerService, "offerDao", offerDao);
        ReflectionTestUtils.setField(offerService, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(offerService, "razorpayService", razorpayService);
    }

    @Test
    public void testCreateOffersForOwnersSuccessAndValidation() {
        Map<String, Object> badPayload = new HashMap<>();
        badPayload.put("serviceName", "");
        badPayload.put("amount", 1000);
        assertThrows(BadGatewayRequest.class, () -> offerService.createOffersForOwners(badPayload, "superadmin"));

        Map<String, Object> badAmount = new HashMap<>();
        badAmount.put("serviceName", "Setup Fee");
        badAmount.put("amount", 0);
        assertThrows(BadGatewayRequest.class, () -> offerService.createOffersForOwners(badAmount, "superadmin"));

        User owner1 = new User();
        owner1.setId(1L);
        owner1.setName("Owner One");
        owner1.setEmail_id("owner1@qunicapp.com|admin");
        when(superAdminDao.getOwnerById(1L)).thenReturn(owner1);
        when(offerDao.findByOfferCode(anyString())).thenReturn(null);
        when(offerDao.save(any(CustomPaymentOffer.class))).thenAnswer(inv -> {
            CustomPaymentOffer o = inv.getArgument(0);
            if (o.getId() == null) o.setId("offer-10");
            return o;
        });

        Map<String, Object> payload = new HashMap<>();
        payload.put("ownerIds", Arrays.asList(1L));
        payload.put("serviceName", "Custom Setup Service");
        payload.put("amount", 1000);
        payload.put("sendEmail", false);

        Map<String, Object> res = offerService.createOffersForOwners(payload, "superadmin");
        assertEquals(1, res.get("createdCount"));
        List<?> created = (List<?>) res.get("offers");
        assertEquals(1, created.size());
        verify(offerDao).save(any(CustomPaymentOffer.class));
        verify(superAdminDao).saveAuditLog(any());
    }

    @Test
    public void testInitiateOfferPaymentValidationsAndSuccess() {
        CustomPaymentOffer offer = CustomPaymentOffer.builder()
                .id("offer-15")
                .offerCode("QOFF-ABC123")
                .ownerId(1L)
                .serviceName("Branch Migration")
                .amount(1000.0)
                .currency("INR")
                .status("PENDING")
                .build();
        when(offerDao.findById("offer-15")).thenReturn(offer);
        when(offerDao.save(any(CustomPaymentOffer.class))).thenAnswer(inv -> inv.getArgument(0));

        // Wrong owner rejected
        assertThrows(BadGatewayRequest.class, () -> offerService.initiateOfferPayment(2L, "offer-15", "BR01"));

        // Expired offer rejected
        offer.setValidUntil(LocalDateTime.now().minusDays(1));
        assertThrows(BadGatewayRequest.class, () -> offerService.initiateOfferPayment(1L, "offer-15", "BR01"));

        // Valid pending offer creates Razorpay order
        offer.setValidUntil(LocalDateTime.now().plusDays(5));
        Map<String, Object> orderMock = new HashMap<>();
        orderMock.put("orderId", "order_mock_offer15");
        orderMock.put("amount", 100000L);
        orderMock.put("currency", "INR");
        orderMock.put("mockMode", true);
        when(razorpayService.createOrder(anyDouble(), anyString(), anyString(), any())).thenReturn(orderMock);
        when(razorpayService.getKeyId()).thenReturn("rzp_test_123");

        Map<String, Object> res = offerService.initiateOfferPayment(1L, "offer-15", "BR01");
        assertEquals("order_mock_offer15", res.get("orderId"));
        assertEquals(1000.0, ((Number) res.get("amount")).doubleValue());
        assertEquals("BR01", res.get("branchCode"));
        verify(superAdminDao).savePaymentTransaction(any(PaymentTransaction.class));
    }

    @Test
    public void testVerifyOfferPaymentMarksPaidAndRejectsInvalidSignature() {
        CustomPaymentOffer offer = CustomPaymentOffer.builder()
                .id("offer-20")
                .offerCode("QOFF-XYZ999")
                .ownerId(1L)
                .serviceName("Priority Support")
                .amount(1000.0)
                .currency("INR")
                .status("PENDING")
                .branchCode("BR01")
                .build();
        when(offerDao.findById("offer-20")).thenReturn(offer);
        when(offerDao.save(any(CustomPaymentOffer.class))).thenAnswer(inv -> inv.getArgument(0));

        when(razorpayService.verifyPaymentSignature("ord_1", "pay_1", "bad_sig")).thenReturn(false);
        assertThrows(BadGatewayRequest.class,
                () -> offerService.verifyOfferPayment(1L, "offer-20", "BR01", "ord_1", "pay_1", "bad_sig"));

        PaymentTransaction existingTx = PaymentTransaction.builder()
                .id("tx-99")
                .orderId("ord_1")
                .status("CREATED")
                .build();
        when(razorpayService.verifyPaymentSignature("ord_1", "pay_1", "good_sig")).thenReturn(true);
        when(superAdminDao.findPaymentTransactionByOrderId("ord_1")).thenReturn(existingTx);

        Map<String, Object> res = offerService.verifyOfferPayment(1L, "offer-20", "BR01", "ord_1", "pay_1", "good_sig");
        assertNotNull(res.get("offer"));
        assertEquals("PAID", offer.getStatus());
        assertEquals("pay_1", offer.getRazorpayPaymentId());
        assertEquals("SUCCESS", existingTx.getStatus());
        verify(superAdminDao).savePaymentTransaction(existingTx);
    }

    @Test
    public void testAssignedBranchValidationOnCreateAndPay() {
        User owner1 = new User();
        owner1.setId(1L);
        owner1.setName("Owner One");
        OfficeBranch br1 = new OfficeBranch();
        br1.setOwnerId(1L);
        br1.setBranchCode("BR01");

        when(superAdminDao.getOwnerById(1L)).thenReturn(owner1);
        when(superAdminDao.getBranchesByOwnerId(1L)).thenReturn(Arrays.asList(br1));
        when(offerDao.findByOfferCode(anyString())).thenReturn(null);
        when(offerDao.save(any(CustomPaymentOffer.class))).thenAnswer(inv -> {
            CustomPaymentOffer o = inv.getArgument(0);
            if (o.getId() == null) o.setId("offer-30");
            return o;
        });

        // Foreign branch rejected on create
        Map<String, Object> badTarget = new HashMap<>();
        badTarget.put("ownerId", 1L);
        badTarget.put("branchCode", "OTHER_BR");
        Map<String, Object> badReq = new HashMap<>();
        badReq.put("targets", Arrays.asList(badTarget));
        badReq.put("serviceName", "Branch Add-on");
        badReq.put("amount", 1000);
        badReq.put("sendEmail", false);
        assertThrows(BadGatewayRequest.class, () -> offerService.createOffersForOwners(badReq, "superadmin"));

        // Valid owner branch accepted
        Map<String, Object> goodTarget = new HashMap<>();
        goodTarget.put("ownerId", 1L);
        goodTarget.put("branchCode", "br01");
        Map<String, Object> goodReq = new HashMap<>();
        goodReq.put("targets", Arrays.asList(goodTarget));
        goodReq.put("serviceName", "Branch Add-on");
        goodReq.put("amount", 1000);
        goodReq.put("sendEmail", false);
        Map<String, Object> created = offerService.createOffersForOwners(goodReq, "superadmin");
        List<?> list = (List<?>) created.get("offers");
        Map<?, ?> first = (Map<?, ?>) list.get(0);
        assertEquals("BR01", first.get("assignedBranchCode"));

        // Enforce assigned branch on payment initiation
        CustomPaymentOffer assignedOffer = CustomPaymentOffer.builder()
                .id("offer-30")
                .offerCode("QOFF-BR01")
                .ownerId(1L)
                .serviceName("Branch Add-on")
                .amount(1000.0)
                .currency("INR")
                .status("PENDING")
                .assignedBranchCode("BR01")
                .build();
        when(offerDao.findById("offer-30")).thenReturn(assignedOffer);

        assertThrows(BadGatewayRequest.class, () -> offerService.initiateOfferPayment(1L, "offer-30", "BR02"));

        Map<String, Object> orderMock = new HashMap<>();
        orderMock.put("orderId", "order_mock_br01");
        orderMock.put("amount", 100000L);
        orderMock.put("currency", "INR");
        orderMock.put("mockMode", true);
        when(razorpayService.createOrder(anyDouble(), anyString(), anyString(), any())).thenReturn(orderMock);
        when(razorpayService.getKeyId()).thenReturn("rzp_test_123");

        Map<String, Object> payOk = offerService.initiateOfferPayment(1L, "offer-30", "BR01");
        assertEquals("BR01", payOk.get("branchCode"));
        assertEquals("order_mock_br01", payOk.get("orderId"));
    }
}
