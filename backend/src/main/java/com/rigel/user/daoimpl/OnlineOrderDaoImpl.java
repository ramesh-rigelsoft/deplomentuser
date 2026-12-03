package com.rigel.user.daoimpl;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import com.rigel.user.dao.IOnlineOrderDao;
import com.rigel.user.model.OnlineOrder;
import com.rigel.user.model.OnlineOrderItem;
import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.OrderStatusHistory;
import com.rigel.user.model.PaymentTransaction;

import jakarta.persistence.EntityManager;
import jakarta.persistence.NoResultException;
import jakarta.persistence.TypedQuery;
import jakarta.transaction.Transactional;

@Repository
@Transactional
public class OnlineOrderDaoImpl implements IOnlineOrderDao {

    @Autowired
    private EntityManager entityManager;

    @Override
    public List<OnlineProduct> findAllActiveProducts() {
        return entityManager.createQuery(
                "SELECT p FROM OnlineProduct p WHERE p.active = true ORDER BY p.sortOrder ASC, p.id ASC",
                OnlineProduct.class)
                .getResultList();
    }

    @Override
    public List<OnlineProduct> findAllProducts() {
        return entityManager.createQuery(
                "SELECT p FROM OnlineProduct p ORDER BY p.sortOrder ASC, p.id ASC",
                OnlineProduct.class)
                .getResultList();
    }

    @Override
    public long countProducts() {
        Long count = entityManager.createQuery("SELECT COUNT(p) FROM OnlineProduct p", Long.class)
                .getSingleResult();
        return count != null ? count : 0L;
    }

    @Override
    public OnlineProduct saveProduct(OnlineProduct product) {
        if (product.getId() != null && product.getId() > 0) {
            return entityManager.merge(product);
        }
        entityManager.persist(product);
        return product;
    }

    @Override
    public OnlineProduct findProductById(Long id) {
        if (id == null) return null;
        return entityManager.find(OnlineProduct.class, id);
    }

    @Override
    public OnlineProduct findProductByCode(String code) {
        if (code == null || code.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT p FROM OnlineProduct p WHERE LOWER(p.productCode) = LOWER(:code)",
                    OnlineProduct.class)
                    .setParameter("code", code.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public void deleteProduct(OnlineProduct product) {
        if (product == null) return;
        OnlineProduct managed = entityManager.contains(product) ? product : entityManager.merge(product);
        entityManager.remove(managed);
    }

    @Override
    public OnlineOrder saveOrder(OnlineOrder order) {
        if (order.getId() != null && order.getId() > 0) {
            return entityManager.merge(order);
        }
        entityManager.persist(order);
        return order;
    }

    @Override
    public OnlineOrder findOrderById(Long id) {
        if (id == null) return null;
        return entityManager.find(OnlineOrder.class, id);
    }

    @Override
    public OnlineOrder findOrderWithItemsById(Long id) {
        if (id == null) return null;
        try {
            return entityManager.createQuery(
                    "SELECT DISTINCT o FROM OnlineOrder o LEFT JOIN FETCH o.items WHERE o.id = :id",
                    OnlineOrder.class)
                    .setParameter("id", id)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public OnlineOrder findOrderByNumber(String orderNumber) {
        if (orderNumber == null || orderNumber.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT DISTINCT o FROM OnlineOrder o LEFT JOIN FETCH o.items WHERE LOWER(o.orderNumber) = LOWER(:orderNumber)",
                    OnlineOrder.class)
                    .setParameter("orderNumber", orderNumber.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public OnlineOrder findOrderByIdempotencyKey(String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT DISTINCT o FROM OnlineOrder o LEFT JOIN FETCH o.items WHERE o.idempotencyKey = :key",
                    OnlineOrder.class)
                    .setParameter("key", idempotencyKey.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public OnlineOrder findOrderByGatewayOrderId(String gatewayOrderId) {
        if (gatewayOrderId == null || gatewayOrderId.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT DISTINCT o FROM OnlineOrder o LEFT JOIN FETCH o.items WHERE o.gatewayOrderId = :goid",
                    OnlineOrder.class)
                    .setParameter("goid", gatewayOrderId.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public Map<String, Object> searchOrders(String search, String paymentStatus, String orderStatus,
                                            LocalDateTime start, LocalDateTime end,
                                            String sortBy, String sortDir, int page, int size) {
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (search != null && !search.trim().isEmpty()) {
            where.append("AND (LOWER(o.orderNumber) LIKE :search "
                    + "OR LOWER(o.customerName) LIKE :search "
                    + "OR LOWER(o.companyName) LIKE :search "
                    + "OR LOWER(o.mobile) LIKE :search "
                    + "OR LOWER(o.email) LIKE :search "
                    + "OR LOWER(o.paymentId) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        if (paymentStatus != null && !paymentStatus.trim().isEmpty() && !"ALL".equalsIgnoreCase(paymentStatus.trim())) {
            where.append("AND UPPER(o.paymentStatus) = :paymentStatus ");
            params.put("paymentStatus", paymentStatus.trim().toUpperCase());
        }

        if (orderStatus != null && !orderStatus.trim().isEmpty() && !"ALL".equalsIgnoreCase(orderStatus.trim())) {
            String os = orderStatus.trim().toUpperCase();
            if ("PENDING".equals(os)) {
                where.append("AND o.orderStatus IN ('PENDING_PAYMENT', 'PAYMENT_SUCCESS', 'ACTIVATION_PENDING') ");
            } else if ("CONFIRMED".equals(os)) {
                where.append("AND o.orderStatus = 'ORDER_CONFIRMED' ");
            } else {
                where.append("AND UPPER(o.orderStatus) = :orderStatus ");
                params.put("orderStatus", os);
            }
        }

        if (start != null) {
            where.append("AND o.createdAt >= :start ");
            params.put("start", start);
        }
        if (end != null) {
            where.append("AND o.createdAt <= :end ");
            params.put("end", end);
        }

        // Count query
        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(o) FROM OnlineOrder o" + where.toString(), Long.class);
        params.forEach(countQuery::setParameter);
        long totalElements = countQuery.getSingleResult();

        // Sort sanitization
        String orderColumn = "o.createdAt";
        if ("totalAmount".equalsIgnoreCase(sortBy)) orderColumn = "o.totalAmount";
        else if ("orderNumber".equalsIgnoreCase(sortBy)) orderColumn = "o.orderNumber";
        else if ("customerName".equalsIgnoreCase(sortBy)) orderColumn = "o.customerName";
        else if ("orderStatus".equalsIgnoreCase(sortBy)) orderColumn = "o.orderStatus";
        else if ("paymentStatus".equalsIgnoreCase(sortBy)) orderColumn = "o.paymentStatus";

        String direction = "ASC".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";

        TypedQuery<OnlineOrder> dataQuery = entityManager.createQuery(
                "SELECT o FROM OnlineOrder o" + where.toString() + " ORDER BY " + orderColumn + " " + direction,
                OnlineOrder.class);
        params.forEach(dataQuery::setParameter);

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        dataQuery.setFirstResult(safePage * safeSize);
        dataQuery.setMaxResults(safeSize);

        List<OnlineOrder> orders = dataQuery.getResultList();

        Map<String, Object> result = new HashMap<>();
        result.put("orders", orders);
        result.put("totalElements", totalElements);
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("totalPages", (int) Math.ceil((double) totalElements / safeSize));
        return result;
    }

    @Override
    public List<OnlineOrderItem> findItemsByOrderIds(List<Long> orderIds) {
        if (orderIds == null || orderIds.isEmpty()) {
            return Collections.emptyList();
        }
        return entityManager.createQuery(
                "SELECT i FROM OnlineOrderItem i WHERE i.order.id IN :orderIds ORDER BY i.id ASC",
                OnlineOrderItem.class)
                .setParameter("orderIds", orderIds)
                .getResultList();
    }

    @Override
    public Map<String, Object> getOrderDashboardStats(LocalDateTime todayStart, LocalDateTime todayEnd) {
        Map<String, Object> stats = new HashMap<>();

        Object[] agg = entityManager.createQuery(
                "SELECT "
                + "COUNT(o), "
                + "SUM(CASE WHEN o.orderStatus IN ('PENDING_PAYMENT') THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN o.paymentStatus = 'SUCCESS' THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN o.orderStatus IN ('ORDER_CONFIRMED', 'PROCESSING', 'SHIPPED', 'ACTIVATION_PENDING', 'ACTIVATED') THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN o.orderStatus IN ('DELIVERED', 'COMPLETED') THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN o.orderStatus IN ('CANCELLED', 'REFUNDED') THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN o.createdAt >= :todayStart AND o.createdAt <= :todayEnd THEN 1 ELSE 0 END), "
                + "COALESCE(SUM(CASE WHEN o.createdAt >= :todayStart AND o.createdAt <= :todayEnd AND o.paymentStatus = 'SUCCESS' THEN o.totalAmount ELSE 0.0 END), 0.0), "
                + "COALESCE(SUM(CASE WHEN o.paymentStatus = 'SUCCESS' THEN o.totalAmount ELSE 0.0 END), 0.0) "
                + "FROM OnlineOrder o",
                Object[].class)
                .setParameter("todayStart", todayStart)
                .setParameter("todayEnd", todayEnd)
                .getSingleResult();

        stats.put("totalOrders", agg[0] != null ? ((Number) agg[0]).longValue() : 0L);
        stats.put("pendingOrders", agg[1] != null ? ((Number) agg[1]).longValue() : 0L);
        stats.put("paidOrders", agg[2] != null ? ((Number) agg[2]).longValue() : 0L);
        stats.put("processingOrders", agg[3] != null ? ((Number) agg[3]).longValue() : 0L);
        stats.put("completedOrders", agg[4] != null ? ((Number) agg[4]).longValue() : 0L);
        stats.put("cancelledOrders", agg[5] != null ? ((Number) agg[5]).longValue() : 0L);
        stats.put("todaysOrders", agg[6] != null ? ((Number) agg[6]).longValue() : 0L);
        stats.put("todaysRevenue", agg[7] != null ? ((Number) agg[7]).doubleValue() : 0.0);
        stats.put("totalRevenue", agg[8] != null ? ((Number) agg[8]).doubleValue() : 0.0);

        return stats;
    }

    @Override
    public OrderStatusHistory saveStatusHistory(OrderStatusHistory history) {
        entityManager.persist(history);
        return history;
    }

    @Override
    public List<OrderStatusHistory> findHistoryByOrderId(Long orderId) {
        if (orderId == null) return Collections.emptyList();
        return entityManager.createQuery(
                "SELECT h FROM OrderStatusHistory h WHERE h.orderId = :orderId ORDER BY h.changedAt ASC, h.id ASC",
                OrderStatusHistory.class)
                .setParameter("orderId", orderId)
                .getResultList();
    }

    @Override
    public List<PaymentTransaction> findPaymentsByOnlineOrderId(Long onlineOrderId) {
        if (onlineOrderId == null) return Collections.emptyList();
        return entityManager.createQuery(
                "SELECT pt FROM PaymentTransaction pt WHERE pt.onlineOrderId = :onlineOrderId ORDER BY pt.createdAt DESC",
                PaymentTransaction.class)
                .setParameter("onlineOrderId", onlineOrderId)
                .getResultList();
    }
}
