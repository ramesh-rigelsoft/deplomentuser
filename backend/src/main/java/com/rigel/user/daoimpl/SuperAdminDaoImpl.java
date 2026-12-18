package com.rigel.user.daoimpl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.model.CustomPaymentOffer;
import com.rigel.user.model.InvoiceSequence;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.PaymentWebhookEvent;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.NoResultException;
import jakarta.persistence.TypedQuery;
import jakarta.transaction.Transactional;

@Repository
@Transactional
public class SuperAdminDaoImpl implements ISuperAdminDao {

    @Autowired
    private EntityManager entityManager;

    @Override
    public SuperAdmin findByUsername(String username) {
        try {
            return entityManager.createQuery(
                    "SELECT sa FROM SuperAdmin sa WHERE sa.username = :username", SuperAdmin.class)
                    .setParameter("username", username)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public SuperAdmin findByEmail(String email) {
        try {
            return entityManager.createQuery(
                    "SELECT sa FROM SuperAdmin sa WHERE sa.email = :email", SuperAdmin.class)
                    .setParameter("email", email)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public SuperAdmin saveSuperAdmin(SuperAdmin admin) {
        if (admin.getId() > 0) {
            return entityManager.merge(admin);
        } else {
            entityManager.persist(admin);
            return admin;
        }
    }

    @Override
    public List<SubscriptionPlan> getAllPlans(String search, Boolean status) {
        StringBuilder jpql = new StringBuilder("SELECT p FROM SubscriptionPlan p WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (status != null) {
            jpql.append("AND p.status = :status ");
            params.put("status", status);
        }

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (LOWER(p.subscriptionName) LIKE :search OR LOWER(p.subscriptionCode) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        jpql.append("ORDER BY p.createdAt DESC");
        TypedQuery<SubscriptionPlan> query = entityManager.createQuery(jpql.toString(), SubscriptionPlan.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public SubscriptionPlan getPlanById(String id) {
        if (id == null || id.trim().isEmpty()) {
            return null;
        }
        return entityManager.find(SubscriptionPlan.class, id.trim());
    }

    @Override
    public SubscriptionPlan getPlanByCode(String code) {
        try {
            return entityManager.createQuery(
                    "SELECT p FROM SubscriptionPlan p WHERE LOWER(p.subscriptionCode) = LOWER(:code)", SubscriptionPlan.class)
                    .setParameter("code", code.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public SubscriptionPlan savePlan(SubscriptionPlan plan) {
        if (plan.getId() != null && !plan.getId().isBlank()) {
            return entityManager.merge(plan);
        } else {
            plan.setId(null);
            entityManager.persist(plan);
            return plan;
        }
    }

    @Override
    public void deletePlan(String id) {
        if (id == null || id.trim().isEmpty()) {
            return;
        }
        SubscriptionPlan plan = entityManager.find(SubscriptionPlan.class, id.trim());
        if (plan != null) {
            entityManager.remove(plan);
        }
    }

    @Override
    public List<User> getAllOwners(String search) {
        StringBuilder jpql = new StringBuilder("SELECT u FROM User u WHERE (LOWER(u.role) = 'admin' OR u.ownerId = u.id) ");
        Map<String, Object> params = new HashMap<>();

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (LOWER(u.name) LIKE :search OR LOWER(u.email_id) LIKE :search OR u.mobile_no LIKE :search OR LOWER(u.softwareKey) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        jpql.append("ORDER BY u.id DESC");
        TypedQuery<User> query = entityManager.createQuery(jpql.toString(), User.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public User getOwnerById(Long ownerId) {
        if (ownerId == null) {
            return null;
        }
        return entityManager.find(User.class, ownerId);
    }

    @Override
    public List<User> getChildUsersByOwnerId(Long ownerId) {
        if (ownerId == null) {
            return Collections.emptyList();
        }
        return entityManager.createQuery(
                "SELECT u FROM User u WHERE u.ownerId = :ownerId AND u.id != :ownerId AND LOWER(u.role) <> 'admin' ORDER BY u.id DESC", User.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public long countChildUsers(Long ownerId) {
        if (ownerId == null) {
            return 0L;
        }
        try {
            return entityManager.createQuery(
                    "SELECT COUNT(u) FROM User u WHERE u.ownerId = :ownerId AND u.id != :ownerId AND LOWER(u.role) <> 'admin'", Long.class)
                    .setParameter("ownerId", ownerId)
                    .getSingleResult();
        } catch (Exception e) {
            return 0L;
        }
    }

    @Override
    public List<UserSubscription> getSubscriptionsByOwnerId(Long ownerId) {
        if (ownerId == null) {
            return Collections.emptyList();
        }
        return entityManager.createQuery(
                "SELECT us FROM UserSubscription us WHERE us.ownerId = :ownerId ORDER BY us.createdAt DESC", UserSubscription.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public List<UserSubscription> getAllSubscriptions(String search, String status, LocalDateTime start, LocalDateTime end) {
        StringBuilder jpql = new StringBuilder("SELECT us FROM UserSubscription us WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (status != null && !status.trim().isEmpty()) {
            if ("ACTIVE".equalsIgnoreCase(status)) {
                jpql.append("AND us.status = true AND us.active = true ");
            } else if ("QUEUED".equalsIgnoreCase(status)) {
                jpql.append("AND us.isQueued = true ");
            } else if ("EXPIRED".equalsIgnoreCase(status)) {
                jpql.append("AND (us.status = false OR us.active = false) ");
            }
        }

        if (start != null) {
            jpql.append("AND us.createdAt >= :start ");
            params.put("start", start);
        }

        if (end != null) {
            jpql.append("AND us.createdAt <= :end ");
            params.put("end", end);
        }

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (LOWER(us.subscriptionName) LIKE :search OR LOWER(us.subscriptionCode) LIKE :search OR us.branchCode LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        jpql.append("ORDER BY us.createdAt DESC");
        TypedQuery<UserSubscription> query = entityManager.createQuery(jpql.toString(), UserSubscription.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public Map<String, Object> getSalesMetrics(LocalDateTime start, LocalDateTime end) {
        Map<String, Object> metrics = new HashMap<>();

        StringBuilder jpql = new StringBuilder("SELECT COUNT(us), COALESCE(SUM(us.totalAmount), 0.0) FROM UserSubscription us WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (start != null) {
            jpql.append("AND us.createdAt >= :start ");
            params.put("start", start);
        }
        if (end != null) {
            jpql.append("AND us.createdAt <= :end ");
            params.put("end", end);
        }

        TypedQuery<Object[]> query = entityManager.createQuery(jpql.toString(), Object[].class);
        params.forEach(query::setParameter);

        try {
            Object[] result = query.getSingleResult();
            long count = ((Number) result[0]).longValue();
            double revenue = ((Number) result[1]).doubleValue();
            metrics.put("totalSalesCount", count);
            metrics.put("totalRevenue", revenue);
        } catch (Exception e) {
            metrics.put("totalSalesCount", 0L);
            metrics.put("totalRevenue", 0.0);
        }

        return metrics;
    }

    @Override
    public List<Map<String, Object>> getSalesTimeline(String granularity, LocalDateTime start, LocalDateTime end) {
        List<Map<String, Object>> timeline = new ArrayList<>();
        List<UserSubscription> list = getAllSubscriptions(null, null, start, end);

        Map<String, double[]> grouped = new HashMap<>(); // [count, revenue]

        for (UserSubscription sub : list) {
            if (sub.getCreatedAt() == null) continue;
            String key;
            LocalDateTime dt = sub.getCreatedAt();
            if ("yearly".equalsIgnoreCase(granularity)) {
                key = String.valueOf(dt.getYear());
            } else if ("monthly".equalsIgnoreCase(granularity)) {
                key = dt.getYear() + "-" + String.format("%02d", dt.getMonthValue());
            } else { // daily
                key = dt.toLocalDate().toString();
            }

            double[] val = grouped.computeIfAbsent(key, k -> new double[]{0, 0});
            val[0] += 1;
            val[1] += sub.getTotalAmount();
        }

        grouped.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("label", entry.getKey());
                    item.put("count", (long) entry.getValue()[0]);
                    item.put("revenue", entry.getValue()[1]);
                    timeline.add(item);
                });

        return timeline;
    }

    @Override
    public List<Map<String, Object>> getPlanPopularity() {
        List<Map<String, Object>> popularity = new ArrayList<>();
        String jpql = "SELECT us.subscriptionName, COUNT(us), COALESCE(SUM(us.totalAmount), 0.0) FROM UserSubscription us GROUP BY us.subscriptionName";
        List<Object[]> rows = entityManager.createQuery(jpql, Object[].class).getResultList();

        for (Object[] row : rows) {
            Map<String, Object> item = new HashMap<>();
            item.put("planName", row[0] != null ? row[0] : "Standard");
            item.put("count", ((Number) row[1]).longValue());
            item.put("revenue", ((Number) row[2]).doubleValue());
            popularity.add(item);
        }

        return popularity;
    }

    public static String resolveFinancialYear(LocalDateTime dateTime) {
        LocalDateTime dt = dateTime != null ? dateTime : LocalDateTime.now();
        int year = dt.getYear();
        int month = dt.getMonthValue();
        int startYear = (month >= 4) ? (year % 100) : ((year - 1) % 100);
        int endYear = (startYear + 1) % 100;
        return String.format("%02d-%02d", startYear, endYear);
    }

    @Override
    public String generateNextInvoiceNumber(LocalDateTime dateTime) {
        LocalDateTime dt = dateTime != null ? dateTime : LocalDateTime.now();
        String fy = resolveFinancialYear(dt);
        InvoiceSequence seq = entityManager.find(InvoiceSequence.class, fy, LockModeType.PESSIMISTIC_WRITE);
        long nextSeq;
        if (seq == null) {
            nextSeq = 1L;
            seq = InvoiceSequence.builder()
                    .financialYear(fy)
                    .lastSeq(nextSeq)
                    .updatedAt(LocalDateTime.now())
                    .build();
            entityManager.persist(seq);
        } else {
            nextSeq = seq.getLastSeq() + 1L;
            seq.setLastSeq(nextSeq);
            seq.setUpdatedAt(LocalDateTime.now());
            entityManager.merge(seq);
        }
        return String.format("RA/%s/%05d", fy, nextSeq);
    }

    private long findMaxIssuedSequenceForFy(String fy) {
        String prefix = "RA/" + fy + "/";
        List<String> nums = entityManager.createQuery(
                "SELECT pt.invoiceNumber FROM PaymentTransaction pt WHERE pt.invoiceNumber LIKE :prefix",
                String.class)
                .setParameter("prefix", prefix + "%")
                .getResultList();
        long max = 0L;
        for (String inv : nums) {
            if (inv != null && inv.startsWith(prefix)) {
                String tail = inv.substring(prefix.length()).trim();
                try {
                    long parsed = Long.parseLong(tail);
                    if (parsed > max) {
                        max = parsed;
                    }
                } catch (NumberFormatException ignored) {}
            }
        }
        return max;
    }

    @Override
    public Map<String, Object> getInvoiceSequenceInfo() {
        String fy = resolveFinancialYear(LocalDateTime.now());
        InvoiceSequence seq = entityManager.find(InvoiceSequence.class, fy);
        long storedLast = seq != null ? seq.getLastSeq() : 0L;
        long minAllowed = findMaxIssuedSequenceForFy(fy);
        long effectiveLast = Math.max(storedLast, minAllowed);

        Map<String, Object> info = new HashMap<>();
        info.put("financialYear", fy);
        info.put("prefix", "RA/" + fy + "/");
        info.put("lastSeq", effectiveLast);
        info.put("lastInvoiceNo", effectiveLast > 0 ? String.format("RA/%s/%05d", fy, effectiveLast) : "None");
        info.put("nextSeq", effectiveLast + 1L);
        info.put("nextInvoiceNo", String.format("RA/%s/%05d", fy, effectiveLast + 1L));
        info.put("minAllowedSeq", minAllowed);
        info.put("updatedAt", seq != null ? seq.getUpdatedAt() : null);
        return info;
    }

    @Override
    public Map<String, Object> updateInvoiceSequence(long newLastSeq) {
        if (newLastSeq < 0 || newLastSeq > 9999999L) {
            throw new BadGatewayRequest("Invoice sequence number must be between 0 and 9999999.");
        }
        String fy = resolveFinancialYear(LocalDateTime.now());
        long minAllowed = findMaxIssuedSequenceForFy(fy);
        if (newLastSeq < minAllowed) {
            throw new BadGatewayRequest("Last invoice number cannot be lower than already issued invoice "
                    + String.format("RA/%s/%05d", fy, minAllowed) + ".");
        }

        InvoiceSequence seq = entityManager.find(InvoiceSequence.class, fy, LockModeType.PESSIMISTIC_WRITE);
        LocalDateTime now = LocalDateTime.now();
        if (seq == null) {
            seq = InvoiceSequence.builder()
                    .financialYear(fy)
                    .lastSeq(newLastSeq)
                    .updatedAt(now)
                    .build();
            entityManager.persist(seq);
        } else {
            seq.setLastSeq(newLastSeq);
            seq.setUpdatedAt(now);
            entityManager.merge(seq);
        }
        return getInvoiceSequenceInfo();
    }

    @Override
    public int backfillMissingInvoiceNumbers() {
        List<PaymentTransaction> missing = entityManager.createQuery(
                "SELECT pt FROM PaymentTransaction pt WHERE pt.status = 'SUCCESS' AND (pt.invoiceNumber IS NULL OR TRIM(pt.invoiceNumber) = '') ORDER BY pt.createdAt ASC",
                PaymentTransaction.class)
                .getResultList();

        int assignedCount = 0;
        for (PaymentTransaction tx : missing) {
            LocalDateTime invDt = tx.getPaymentTimestamp() != null
                    ? tx.getPaymentTimestamp()
                    : (tx.getCreatedAt() != null ? tx.getCreatedAt() : LocalDateTime.now());
            tx.setInvoiceNumber(generateNextInvoiceNumber(invDt));
            if (tx.getInvoiceDate() == null) {
                tx.setInvoiceDate(invDt);
            }
            entityManager.merge(tx);
            assignedCount++;
        }

        List<PaymentTransaction> allPaid = entityManager.createQuery(
                "SELECT pt FROM PaymentTransaction pt WHERE pt.status = 'SUCCESS' AND pt.invoiceNumber IS NOT NULL ORDER BY pt.createdAt ASC",
                PaymentTransaction.class)
                .getResultList();

        for (PaymentTransaction tx : allPaid) {
            if (tx.getSubscriptionId() != null && !tx.getSubscriptionId().isBlank()) {
                UserSubscription sub = entityManager.find(UserSubscription.class, tx.getSubscriptionId());
                if (sub != null && (sub.getInvoiceNumber() == null || sub.getInvoiceNumber().trim().isEmpty())) {
                    sub.setInvoiceNumber(tx.getInvoiceNumber());
                    sub.setInvoiceDate(tx.getInvoiceDate());
                    entityManager.merge(sub);
                }
            }
            if (tx.getSubscriptionCode() != null && tx.getSubscriptionCode().startsWith("QOFF-")) {
                try {
                    CustomPaymentOffer offer = entityManager.createQuery(
                            "SELECT c FROM CustomPaymentOffer c WHERE c.offerCode = :code", CustomPaymentOffer.class)
                            .setParameter("code", tx.getSubscriptionCode())
                            .setMaxResults(1)
                            .getSingleResult();
                    if (offer != null && (offer.getInvoiceNumber() == null || offer.getInvoiceNumber().trim().isEmpty())) {
                        offer.setInvoiceNumber(tx.getInvoiceNumber());
                        offer.setInvoiceDate(tx.getInvoiceDate());
                        entityManager.merge(offer);
                    }
                } catch (NoResultException ignored) {}
            }
        }
        return assignedCount;
    }

    @Override
    public PaymentTransaction savePaymentTransaction(PaymentTransaction tx) {
        tx.setUpdatedAt(LocalDateTime.now());
        if (tx.getCreatedAt() == null) {
            tx.setCreatedAt(LocalDateTime.now());
        }
        if ("SUCCESS".equalsIgnoreCase(tx.getStatus())
                && (tx.getInvoiceNumber() == null || tx.getInvoiceNumber().trim().isEmpty())) {
            LocalDateTime invDt = tx.getPaymentTimestamp() != null ? tx.getPaymentTimestamp() : LocalDateTime.now();
            tx.setInvoiceNumber(generateNextInvoiceNumber(invDt));
            if (tx.getInvoiceDate() == null) {
                tx.setInvoiceDate(invDt);
            }
        }
        if (tx.getId() != null && !tx.getId().isBlank()) {
            return entityManager.merge(tx);
        } else {
            tx.setId(null);
            entityManager.persist(tx);
            return tx;
        }
    }

    @Override
    public PaymentTransaction findPaymentTransactionByOrderId(String orderId) {
        try {
            return entityManager.createQuery(
                    "SELECT pt FROM PaymentTransaction pt WHERE pt.orderId = :orderId", PaymentTransaction.class)
                    .setParameter("orderId", orderId)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public PaymentTransaction findPaymentTransactionByPaymentId(String paymentId) {
        try {
            return entityManager.createQuery(
                    "SELECT pt FROM PaymentTransaction pt WHERE pt.paymentId = :paymentId", PaymentTransaction.class)
                    .setParameter("paymentId", paymentId)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public List<PaymentTransaction> getAllPaymentTransactions(String search, String status, LocalDateTime start, LocalDateTime end) {
        StringBuilder jpql = new StringBuilder("SELECT pt FROM PaymentTransaction pt WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (status != null && !status.trim().isEmpty()) {
            jpql.append("AND pt.status = :status ");
            params.put("status", status.trim().toUpperCase());
        }

        if (start != null) {
            jpql.append("AND pt.createdAt >= :start ");
            params.put("start", start);
        }

        if (end != null) {
            jpql.append("AND pt.createdAt <= :end ");
            params.put("end", end);
        }

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (pt.orderId LIKE :search OR pt.paymentId LIKE :search OR pt.subscriptionCode LIKE :search) ");
            params.put("search", "%" + search.trim() + "%");
        }

        jpql.append("ORDER BY pt.createdAt DESC");
        TypedQuery<PaymentTransaction> query = entityManager.createQuery(jpql.toString(), PaymentTransaction.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public PaymentWebhookEvent saveWebhookEvent(PaymentWebhookEvent event) {
        if (event.getCreatedAt() == null) {
            event.setCreatedAt(LocalDateTime.now());
        }
        if (event.getId() != null && !event.getId().isBlank()) {
            return entityManager.merge(event);
        } else {
            event.setId(null);
            entityManager.persist(event);
            return event;
        }
    }

    @Override
    public PaymentWebhookEvent findWebhookEventById(String eventId) {
        try {
            return entityManager.createQuery(
                    "SELECT we FROM PaymentWebhookEvent we WHERE we.eventId = :eventId", PaymentWebhookEvent.class)
                    .setParameter("eventId", eventId)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public SuperAdminAuditLog saveAuditLog(SuperAdminAuditLog log) {
        if (log.getCreatedAt() == null) {
            log.setCreatedAt(LocalDateTime.now());
        }
        if (log.getId() != null && !log.getId().isBlank()) {
            return entityManager.merge(log);
        }
        log.setId(null);
        entityManager.persist(log);
        return log;
    }

    @Override
    public List<SuperAdminAuditLog> getAuditLogs(int limit) {
        return entityManager.createQuery(
                "SELECT al FROM SuperAdminAuditLog al ORDER BY al.createdAt DESC", SuperAdminAuditLog.class)
                .setMaxResults(limit > 0 ? limit : 50)
                .getResultList();
    }

    @Override
    public List<UserSubscription> getQueuedSubscriptionsToActivate(LocalDateTime now) {
        return entityManager.createQuery(
                "SELECT us FROM UserSubscription us WHERE us.isQueued = true AND us.status = true AND us.subscriptionStartAt <= :now",
                UserSubscription.class)
                .setParameter("now", now)
                .getResultList();
    }

    @Override
    public List<UserSubscription> getExpiredActiveSubscriptions(LocalDateTime now) {
        return entityManager.createQuery(
                "SELECT us FROM UserSubscription us WHERE us.active = true AND us.subscriptionEndAt IS NOT NULL AND us.subscriptionEndAt <= :now",
                UserSubscription.class)
                .setParameter("now", now)
                .getResultList();
    }

    @Override
    public List<OfficeBranch> getBranchesByOwnerId(Long ownerId) {
        if (ownerId == null) {
            return Collections.emptyList();
        }
        return entityManager.createQuery(
                "SELECT b FROM OfficeBranch b WHERE b.ownerId = :ownerId ORDER BY b.createdAt ASC", OfficeBranch.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public List<OfficeBranch> getAllBranches() {
        return entityManager.createQuery(
                "SELECT b FROM OfficeBranch b ORDER BY b.ownerId ASC, b.createdAt ASC", OfficeBranch.class)
                .getResultList();
    }

    @Override
    public OfficeBranch getBranchByCode(String branchCode) {
        try {
            return entityManager.createQuery(
                    "SELECT b FROM OfficeBranch b WHERE b.branchCode = :code", OfficeBranch.class)
                    .setParameter("code", branchCode)
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public OfficeBranch updateBranchLanguage(String branchCode, String language) {
        OfficeBranch branch = getBranchByCode(branchCode);
        if (branch != null) {
            branch.setLanguage(language);
            branch.setUpdatedAt(LocalDateTime.now());
            return entityManager.merge(branch);
        }
        return null;
    }

    @Override
    public UserSubscription saveUserSubscription(UserSubscription sub) {
        if (sub.getId() != null && !sub.getId().isBlank()) {
            return entityManager.merge(sub);
        }
        sub.setId(null);
        entityManager.persist(sub);
        return sub;
    }
}
