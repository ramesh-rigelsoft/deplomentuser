package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.DiscountCoupon;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.UserSubscription;

public interface IDiscountCouponService {

    Map<String, Object> getAllCouponsWithStats(String search, Boolean active, String assignmentMode);

    Map<String, Object> getCouponDetail(String id);

    DiscountCoupon createCoupon(Map<String, Object> payload, String adminUsername);

    DiscountCoupon updateCoupon(String id, Map<String, Object> payload, String adminUsername);

    DiscountCoupon toggleCouponStatus(String id, boolean active, String adminUsername);

    void deleteCoupon(String id, String adminUsername);

    Map<String, Object> assignCouponToOwners(String couponId, List<Long> ownerIds, String remarks, boolean sendEmail,
            String adminUsername);

    void revokeAssignment(String couponId, Long ownerId, String adminUsername);

    List<Map<String, Object>> getCouponAssignments(String couponId);

    List<Map<String, Object>> getOwnerAssignedCoupons(Long ownerId);

    List<Map<String, Object>> getCouponRedemptions(String couponId);

    Map<String, Object> validateAndCalculate(String couponCode, Long ownerId, SubscriptionPlan plan);

    CouponRedemptionLog recordRedemption(String couponCode, Long ownerId, String branchCode, UserSubscription sub,
            String gateway, String paymentId);

    List<Map<String, Object>> getAvailableCouponsForOwner(Long ownerId, String subscriptionCode);

    Map<String, Object> getCouponSummaryStats();
}
