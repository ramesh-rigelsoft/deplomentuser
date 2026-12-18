package com.rigel.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.rigel.user.dao.IDiscountCouponDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CouponUserAssignment;
import com.rigel.user.model.DiscountCoupon;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.serviceimpl.DiscountCouponServiceImpl;

public class DiscountCouponServiceTest {

    private IDiscountCouponDao couponDao;
    private ISuperAdminDao superAdminDao;
    private DiscountCouponServiceImpl couponService;

    private SubscriptionPlan samplePlan;

    @BeforeEach
    public void setup() {
        couponDao = mock(IDiscountCouponDao.class);
        superAdminDao = mock(ISuperAdminDao.class);

        couponService = new DiscountCouponServiceImpl();
        ReflectionTestUtils.setField(couponService, "couponDao", couponDao);
        ReflectionTestUtils.setField(couponService, "superAdminDao", superAdminDao);

        samplePlan = SubscriptionPlan.builder()
                .id("plan-1")
                .subscriptionCode("RASUB02")
                .subscriptionName("STANDARD")
                .totalAmount(1000.0)
                .status(true)
                .build();
    }

    @Test
    public void testPercentageDiscountWithoutAndWithCap() {
        DiscountCoupon uncapped = DiscountCoupon.builder()
                .id("cpn-1")
                .code("SAVE20")
                .discountType("PERCENTAGE")
                .discountValue(20.0)
                .assignmentMode("ALL")
                .maxUsesPerUser(1)
                .active(true)
                .build();
        when(couponDao.findByCode("SAVE20")).thenReturn(uncapped);
        when(couponDao.countRedemptionsByCouponAndOwner("cpn-1", 10L)).thenReturn(0L);

        Map<String, Object> res1 = couponService.validateAndCalculate("save20", 10L, samplePlan);
        assertTrue((Boolean) res1.get("valid"));
        assertEquals(200.0, ((Number) res1.get("discountAmount")).doubleValue());
        assertEquals(800.0, ((Number) res1.get("finalAmount")).doubleValue());

        DiscountCoupon capped = DiscountCoupon.builder()
                .id("cpn-2")
                .code("SAVE50CAP")
                .discountType("PERCENTAGE")
                .discountValue(50.0)
                .maxDiscountAmount(150.0)
                .assignmentMode("ALL")
                .maxUsesPerUser(1)
                .active(true)
                .build();
        when(couponDao.findByCode("SAVE50CAP")).thenReturn(capped);
        when(couponDao.countRedemptionsByCouponAndOwner("cpn-2", 10L)).thenReturn(0L);

        Map<String, Object> res2 = couponService.validateAndCalculate("SAVE50CAP", 10L, samplePlan);
        assertEquals(150.0, ((Number) res2.get("discountAmount")).doubleValue());
        assertEquals(850.0, ((Number) res2.get("finalAmount")).doubleValue());
    }

    @Test
    public void testFixedDiscountAndClampToZero() {
        DiscountCoupon fixedBig = DiscountCoupon.builder()
                .id("cpn-3")
                .code("FLAT2000")
                .discountType("FIXED")
                .discountValue(2000.0)
                .assignmentMode("ALL")
                .maxUsesPerUser(1)
                .active(true)
                .build();
        when(couponDao.findByCode("FLAT2000")).thenReturn(fixedBig);
        when(couponDao.countRedemptionsByCouponAndOwner("cpn-3", 10L)).thenReturn(0L);

        Map<String, Object> res = couponService.validateAndCalculate("FLAT2000", 10L, samplePlan);
        assertEquals(1000.0, ((Number) res.get("discountAmount")).doubleValue());
        assertEquals(0.0, ((Number) res.get("finalAmount")).doubleValue());
    }

    @Test
    public void testExpiredInactiveInapplicableAndMinOrderValidation() {
        DiscountCoupon expired = DiscountCoupon.builder()
                .id("cpn-4")
                .code("EXPIRED")
                .discountType("FIXED")
                .discountValue(100.0)
                .validUntil(LocalDateTime.now().minusDays(1))
                .active(true)
                .build();
        when(couponDao.findByCode("EXPIRED")).thenReturn(expired);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("EXPIRED", 10L, samplePlan));

        DiscountCoupon inactive = DiscountCoupon.builder()
                .id("cpn-5")
                .code("OFFLINE")
                .discountType("FIXED")
                .discountValue(100.0)
                .active(false)
                .build();
        when(couponDao.findByCode("OFFLINE")).thenReturn(inactive);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("OFFLINE", 10L, samplePlan));

        DiscountCoupon wrongPlan = DiscountCoupon.builder()
                .id("cpn-6")
                .code("PROONLY")
                .discountType("FIXED")
                .discountValue(100.0)
                .applicablePlanCodes("RASUB03")
                .assignmentMode("ALL")
                .active(true)
                .build();
        when(couponDao.findByCode("PROONLY")).thenReturn(wrongPlan);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("PROONLY", 10L, samplePlan));

        DiscountCoupon minOrder = DiscountCoupon.builder()
                .id("cpn-7")
                .code("MIN2000")
                .discountType("FIXED")
                .discountValue(100.0)
                .minOrderAmount(2000.0)
                .assignmentMode("ALL")
                .active(true)
                .build();
        when(couponDao.findByCode("MIN2000")).thenReturn(minOrder);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("MIN2000", 10L, samplePlan));
    }

    @Test
    public void testAssignedModeEnforcement() {
        DiscountCoupon assignedOnly = DiscountCoupon.builder()
                .id("cpn-8")
                .code("VIP10")
                .discountType("PERCENTAGE")
                .discountValue(10.0)
                .assignmentMode("ASSIGNED")
                .maxUsesPerUser(1)
                .active(true)
                .build();
        when(couponDao.findByCode("VIP10")).thenReturn(assignedOnly);
        when(couponDao.findAssignment("cpn-8", 10L)).thenReturn(null);

        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("VIP10", 10L, samplePlan));

        when(couponDao.findAssignment("cpn-8", 11L)).thenReturn(CouponUserAssignment.builder()
                .id("asgn-101")
                .couponId("cpn-8")
                .ownerId(11L)
                .active(true)
                .build());
        when(couponDao.countRedemptionsByCouponAndOwner("cpn-8", 11L)).thenReturn(0L);

        Map<String, Object> ok = couponService.validateAndCalculate("VIP10", 11L, samplePlan);
        assertEquals(100.0, ((Number) ok.get("discountAmount")).doubleValue());
    }

    @Test
    public void testUsageLimitsEnforcement() {
        DiscountCoupon perUserMax = DiscountCoupon.builder()
                .id("cpn-9")
                .code("ONCE")
                .discountType("FIXED")
                .discountValue(50.0)
                .assignmentMode("ALL")
                .maxUsesPerUser(1)
                .active(true)
                .build();
        when(couponDao.findByCode("ONCE")).thenReturn(perUserMax);
        when(couponDao.countRedemptionsByCouponAndOwner("cpn-9", 10L)).thenReturn(1L);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("ONCE", 10L, samplePlan));

        DiscountCoupon totalMax = DiscountCoupon.builder()
                .id("cpn-10")
                .code("LIMIT5")
                .discountType("FIXED")
                .discountValue(50.0)
                .assignmentMode("ALL")
                .maxTotalUses(5)
                .usedCount(5)
                .active(true)
                .build();
        when(couponDao.findByCode("LIMIT5")).thenReturn(totalMax);
        assertThrows(BadGatewayRequest.class, () -> couponService.validateAndCalculate("LIMIT5", 10L, samplePlan));
    }

    @Test
    public void testRecordRedemptionIncrementsCountsAndLogs() {
        DiscountCoupon coupon = DiscountCoupon.builder()
                .id("cpn-12")
                .code("SAVE100")
                .discountType("FIXED")
                .discountValue(100.0)
                .usedCount(2)
                .active(true)
                .build();
        CouponUserAssignment assignment = CouponUserAssignment.builder()
                .id("asgn-201")
                .couponId("cpn-12")
                .ownerId(15L)
                .usedCount(0)
                .active(true)
                .build();
        when(couponDao.findByCode("SAVE100")).thenReturn(coupon);
        when(couponDao.findAssignment("cpn-12", 15L)).thenReturn(assignment);
        when(couponDao.saveRedemptionLog(any(CouponRedemptionLog.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        UserSubscription sub = UserSubscription.builder()
                .id("sub-500")
                .subscriptionCode("RASUB02")
                .originalAmount(1000.0)
                .discountAmount(100.0)
                .totalAmount(900.0)
                .build();

        CouponRedemptionLog log = couponService.recordRedemption("SAVE100", 15L, "BR01", sub, "RAZORPAY", "pay_123");
        assertNotNull(log);
        assertEquals(3, coupon.getUsedCount());
        assertEquals(1, assignment.getUsedCount());
        assertEquals(100.0, log.getDiscountAmount());
        assertEquals(900.0, log.getFinalAmount());
        verify(couponDao).saveCoupon(coupon);
        verify(couponDao).saveAssignment(assignment);
        verify(couponDao).saveRedemptionLog(any(CouponRedemptionLog.class));
    }
}
