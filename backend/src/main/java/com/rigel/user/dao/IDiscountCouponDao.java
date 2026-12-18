package com.rigel.user.dao;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CouponUserAssignment;
import com.rigel.user.model.DiscountCoupon;

public interface IDiscountCouponDao {

    DiscountCoupon saveCoupon(DiscountCoupon coupon);

    DiscountCoupon findById(int id);

    DiscountCoupon findByCode(String code);

    List<DiscountCoupon> getAllCoupons(String search, Boolean active, String assignmentMode);

    void deleteCoupon(int id);

    CouponUserAssignment saveAssignment(CouponUserAssignment assignment);

    CouponUserAssignment findAssignment(int couponId, Long ownerId);

    List<CouponUserAssignment> getAssignmentsByCouponId(int couponId);

    List<CouponUserAssignment> getAssignmentsByOwnerId(Long ownerId);

    void deleteAssignment(int id);

    void deleteAssignmentsByCouponId(int couponId);

    CouponRedemptionLog saveRedemptionLog(CouponRedemptionLog log);

    long countRedemptionsByCouponAndOwner(int couponId, Long ownerId);

    List<CouponRedemptionLog> getRedemptionsByCouponId(int couponId);

    Map<String, Object> getCouponSummaryStats();

    double getTotalDiscountByCouponId(int couponId);

    long countActiveAssignmentsByCouponId(int couponId);
}
