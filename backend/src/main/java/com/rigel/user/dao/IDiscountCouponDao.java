package com.rigel.user.dao;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CouponUserAssignment;
import com.rigel.user.model.DiscountCoupon;

public interface IDiscountCouponDao {

    DiscountCoupon saveCoupon(DiscountCoupon coupon);

    DiscountCoupon findById(String id);

    DiscountCoupon findByCode(String code);

    List<DiscountCoupon> getAllCoupons(String search, Boolean active, String assignmentMode);

    void deleteCoupon(String id);

    CouponUserAssignment saveAssignment(CouponUserAssignment assignment);

    CouponUserAssignment findAssignment(String couponId, Long ownerId);

    List<CouponUserAssignment> getAssignmentsByCouponId(String couponId);

    List<CouponUserAssignment> getAssignmentsByOwnerId(Long ownerId);

    void deleteAssignment(String id);

    void deleteAssignmentsByCouponId(String couponId);

    CouponRedemptionLog saveRedemptionLog(CouponRedemptionLog log);

    long countRedemptionsByCouponAndOwner(String couponId, Long ownerId);

    List<CouponRedemptionLog> getRedemptionsByCouponId(String couponId);

    Map<String, Object> getCouponSummaryStats();

    double getTotalDiscountByCouponId(String couponId);

    long countActiveAssignmentsByCouponId(String couponId);
}
