package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.DiscountCoupon;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.UserSubscription;

public interface IDiscountCouponService {

    Map<String, Object> getAllCouponsWithStats(String search, Boolean active, String assignmentMode);

    Map<String, Object> getCouponDetail(int id);

    DiscountCoupon createCoupon(Map<String, Object> payload, String adminUsername);

    DiscountCoupon updateCoupon(int id, Map<String, Object> payload, String adminUsername);

    DiscountCoupon toggleCouponStatus(int id, boolean active, String adminUsername);

    void deleteCoupon(int id, String adminUsername);

    Map<String, Object> assignCouponToOwners(int couponId, List<Long> ownerIds, String remarks, boolean sendEmail,
            String adminUsername);

    void revokeAssignment(int couponId, Long ownerId, String adminUsername);

    List<Map<String, Object>> getCouponAssignments(int couponId);

    List<Map<String, Object>> getOwnerAssignedCoupons(Long ownerId);

    List<Map<String, Object>> getCouponRedemptions(int couponId);

    Map<String, Object> validateAndCalculate(String couponCode, Long ownerId, SubscriptionPlan plan);

    CouponRedemptionLog recordRedemption(String couponCode, Long ownerId, String branchCode, UserSubscription sub,
            String gateway, String paymentId);

    List<Map<String, Object>> getAvailableCouponsForOwner(Long ownerId, String subscriptionCode);

    Map<String, Object> getCouponSummaryStats();
}
