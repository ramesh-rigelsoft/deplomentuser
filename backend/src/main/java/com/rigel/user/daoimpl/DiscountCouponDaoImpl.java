package com.rigel.user.daoimpl;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import com.rigel.user.dao.IDiscountCouponDao;
import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CouponUserAssignment;
import com.rigel.user.model.DiscountCoupon;

import jakarta.persistence.EntityManager;
import jakarta.persistence.NoResultException;
import jakarta.persistence.TypedQuery;
import jakarta.transaction.Transactional;

@Repository
@Transactional
public class DiscountCouponDaoImpl implements IDiscountCouponDao {

    @Autowired
    private EntityManager entityManager;

    @Override
    public DiscountCoupon saveCoupon(DiscountCoupon coupon) {
        if (coupon.getId() > 0) {
            return entityManager.merge(coupon);
        }
        entityManager.persist(coupon);
        return coupon;
    }

    @Override
    public DiscountCoupon findById(int id) {
        return entityManager.find(DiscountCoupon.class, id);
    }

    @Override
    public DiscountCoupon findByCode(String code) {
        if (code == null || code.trim().isEmpty()) {
            return null;
        }
        try {
            return entityManager.createQuery(
                    "SELECT c FROM DiscountCoupon c WHERE LOWER(c.code) = LOWER(:code)", DiscountCoupon.class)
                    .setParameter("code", code.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public List<DiscountCoupon> getAllCoupons(String search, Boolean active, String assignmentMode) {
        StringBuilder jpql = new StringBuilder("SELECT c FROM DiscountCoupon c WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (active != null) {
            jpql.append("AND c.active = :active ");
            params.put("active", active);
        }

        if (assignmentMode != null && !assignmentMode.trim().isEmpty() && !"ALL_MODES".equalsIgnoreCase(assignmentMode)) {
            jpql.append("AND UPPER(c.assignmentMode) = UPPER(:assignmentMode) ");
            params.put("assignmentMode", assignmentMode.trim());
        }

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (LOWER(c.code) LIKE :search OR LOWER(c.title) LIKE :search OR LOWER(c.description) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        jpql.append("ORDER BY c.id DESC");
        TypedQuery<DiscountCoupon> query = entityManager.createQuery(jpql.toString(), DiscountCoupon.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public void deleteCoupon(int id) {
        DiscountCoupon coupon = entityManager.find(DiscountCoupon.class, id);
        if (coupon != null) {
            entityManager.remove(coupon);
        }
    }

    @Override
    public CouponUserAssignment saveAssignment(CouponUserAssignment assignment) {
        if (assignment.getId() > 0) {
            return entityManager.merge(assignment);
        }
        entityManager.persist(assignment);
        return assignment;
    }

    @Override
    public CouponUserAssignment findAssignment(int couponId, Long ownerId) {
        if (ownerId == null) {
            return null;
        }
        try {
            return entityManager.createQuery(
                    "SELECT a FROM CouponUserAssignment a WHERE a.couponId = :couponId AND a.ownerId = :ownerId",
                    CouponUserAssignment.class)
                    .setParameter("couponId", couponId)
                    .setParameter("ownerId", ownerId)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public List<CouponUserAssignment> getAssignmentsByCouponId(int couponId) {
        return entityManager.createQuery(
                "SELECT a FROM CouponUserAssignment a WHERE a.couponId = :couponId ORDER BY a.assignedAt DESC",
                CouponUserAssignment.class)
                .setParameter("couponId", couponId)
                .getResultList();
    }

    @Override
    public List<CouponUserAssignment> getAssignmentsByOwnerId(Long ownerId) {
        return entityManager.createQuery(
                "SELECT a FROM CouponUserAssignment a WHERE a.ownerId = :ownerId AND a.active = true ORDER BY a.assignedAt DESC",
                CouponUserAssignment.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public void deleteAssignment(int id) {
        CouponUserAssignment assignment = entityManager.find(CouponUserAssignment.class, id);
        if (assignment != null) {
            entityManager.remove(assignment);
        }
    }

    @Override
    public void deleteAssignmentsByCouponId(int couponId) {
        entityManager.createQuery("DELETE FROM CouponUserAssignment a WHERE a.couponId = :couponId")
                .setParameter("couponId", couponId)
                .executeUpdate();
    }

    @Override
    public CouponRedemptionLog saveRedemptionLog(CouponRedemptionLog log) {
        if (log.getId() > 0) {
            return entityManager.merge(log);
        }
        entityManager.persist(log);
        return log;
    }

    @Override
    public long countRedemptionsByCouponAndOwner(int couponId, Long ownerId) {
        try {
            return entityManager.createQuery(
                    "SELECT COUNT(r) FROM CouponRedemptionLog r WHERE r.couponId = :couponId AND r.ownerId = :ownerId",
                    Long.class)
                    .setParameter("couponId", couponId)
                    .setParameter("ownerId", ownerId)
                    .getSingleResult();
        } catch (Exception e) {
            return 0L;
        }
    }

    @Override
    public List<CouponRedemptionLog> getRedemptionsByCouponId(int couponId) {
        return entityManager.createQuery(
                "SELECT r FROM CouponRedemptionLog r WHERE r.couponId = :couponId ORDER BY r.redeemedAt DESC",
                CouponRedemptionLog.class)
                .setParameter("couponId", couponId)
                .getResultList();
    }

    @Override
    public Map<String, Object> getCouponSummaryStats() {
        Map<String, Object> stats = new HashMap<>();
        try {
            Long totalCoupons = entityManager.createQuery("SELECT COUNT(c) FROM DiscountCoupon c", Long.class)
                    .getSingleResult();
            Long activeCoupons = entityManager.createQuery("SELECT COUNT(c) FROM DiscountCoupon c WHERE c.active = true", Long.class)
                    .getSingleResult();
            Long totalRedemptions = entityManager.createQuery("SELECT COUNT(r) FROM CouponRedemptionLog r", Long.class)
                    .getSingleResult();
            Double totalDiscountGiven = entityManager.createQuery(
                    "SELECT COALESCE(SUM(r.discountAmount), 0.0) FROM CouponRedemptionLog r", Double.class)
                    .getSingleResult();

            stats.put("totalCoupons", totalCoupons != null ? totalCoupons : 0L);
            stats.put("activeCoupons", activeCoupons != null ? activeCoupons : 0L);
            stats.put("totalRedemptions", totalRedemptions != null ? totalRedemptions : 0L);
            stats.put("totalDiscountGiven", totalDiscountGiven != null ? Math.round(totalDiscountGiven * 100.0) / 100.0 : 0.0);
        } catch (Exception e) {
            stats.put("totalCoupons", 0L);
            stats.put("activeCoupons", 0L);
            stats.put("totalRedemptions", 0L);
            stats.put("totalDiscountGiven", 0.0);
        }
        return stats;
    }

    @Override
    public double getTotalDiscountByCouponId(int couponId) {
        try {
            Double sum = entityManager.createQuery(
                    "SELECT COALESCE(SUM(r.discountAmount), 0.0) FROM CouponRedemptionLog r WHERE r.couponId = :couponId",
                    Double.class)
                    .setParameter("couponId", couponId)
                    .getSingleResult();
            return sum != null ? Math.round(sum * 100.0) / 100.0 : 0.0;
        } catch (Exception e) {
            return 0.0;
        }
    }

    @Override
    public long countActiveAssignmentsByCouponId(int couponId) {
        try {
            Long cnt = entityManager.createQuery(
                    "SELECT COUNT(a) FROM CouponUserAssignment a WHERE a.couponId = :couponId AND a.active = true",
                    Long.class)
                    .setParameter("couponId", couponId)
                    .getSingleResult();
            return cnt != null ? cnt : 0L;
        } catch (Exception e) {
            return 0L;
        }
    }
}
