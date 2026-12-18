package com.rigel.user.daoimpl;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import com.rigel.user.dao.IDemoRequestDao;
import com.rigel.user.model.DemoRequest;

import jakarta.persistence.EntityManager;
import jakarta.persistence.NoResultException;
import jakarta.persistence.TypedQuery;
import jakarta.transaction.Transactional;

@Repository
@Transactional
public class DemoRequestDaoImpl implements IDemoRequestDao {

    @Autowired
    private EntityManager entityManager;

    @Override
    public DemoRequest save(DemoRequest demoRequest) {
        if (demoRequest.getId() != null && !demoRequest.getId().isBlank()) {
            return entityManager.merge(demoRequest);
        }
        demoRequest.setId(null);
        entityManager.persist(demoRequest);
        return demoRequest;
    }

    @Override
    public DemoRequest findById(String id) {
        if (id == null || id.trim().isEmpty()) return null;
        return entityManager.find(DemoRequest.class, id.trim());
    }

    @Override
    public DemoRequest findByRequestNumber(String requestNumber) {
        if (requestNumber == null || requestNumber.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT d FROM DemoRequest d WHERE LOWER(d.requestNumber) = LOWER(:num)",
                    DemoRequest.class)
                    .setParameter("num", requestNumber.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public DemoRequest findByIdempotencyKey(String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) return null;
        try {
            return entityManager.createQuery(
                    "SELECT d FROM DemoRequest d WHERE d.idempotencyKey = :key",
                    DemoRequest.class)
                    .setParameter("key", idempotencyKey.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public DemoRequest findRecentDuplicate(String mobile, String productInterest, LocalDateTime since) {
        if (mobile == null || mobile.trim().isEmpty()) return null;
        try {
            StringBuilder jpql = new StringBuilder(
                    "SELECT d FROM DemoRequest d WHERE d.mobile = :mobile AND d.createdAt >= :since ");
            if (productInterest != null && !productInterest.trim().isEmpty()) {
                jpql.append("AND (LOWER(d.demoMode) = LOWER(:interest) OR LOWER(d.productInterest) = LOWER(:interest)) ");
            }
            jpql.append("ORDER BY d.createdAt DESC");

            TypedQuery<DemoRequest> query = entityManager.createQuery(jpql.toString(), DemoRequest.class)
                    .setParameter("mobile", mobile.trim())
                    .setParameter("since", since);
            if (productInterest != null && !productInterest.trim().isEmpty()) {
                query.setParameter("interest", productInterest.trim());
            }
            return query.setMaxResults(1).getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public Map<String, Object> searchDemoRequests(String search, String status,
                                                  LocalDateTime start, LocalDateTime end,
                                                  int page, int size) {
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (search != null && !search.trim().isEmpty()) {
            where.append("AND (LOWER(d.requestNumber) LIKE :search "
                    + "OR LOWER(d.name) LIKE :search "
                    + "OR LOWER(d.companyName) LIKE :search "
                    + "OR LOWER(d.mobile) LIKE :search "
                    + "OR LOWER(d.email) LIKE :search "
                    + "OR LOWER(d.city) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
            where.append("AND UPPER(d.status) = :status ");
            params.put("status", status.trim().toUpperCase());
        }

        if (start != null) {
            where.append("AND d.createdAt >= :start ");
            params.put("start", start);
        }
        if (end != null) {
            where.append("AND d.createdAt <= :end ");
            params.put("end", end);
        }

        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(d) FROM DemoRequest d" + where.toString(), Long.class);
        params.forEach(countQuery::setParameter);
        long totalElements = countQuery.getSingleResult();

        TypedQuery<DemoRequest> dataQuery = entityManager.createQuery(
                "SELECT d FROM DemoRequest d" + where.toString() + " ORDER BY d.createdAt DESC",
                DemoRequest.class);
        params.forEach(dataQuery::setParameter);

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        dataQuery.setFirstResult(safePage * safeSize);
        dataQuery.setMaxResults(safeSize);

        List<DemoRequest> list = dataQuery.getResultList();

        Map<String, Object> result = new HashMap<>();
        result.put("demoRequests", list);
        result.put("totalElements", totalElements);
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("totalPages", (int) Math.ceil((double) totalElements / safeSize));
        return result;
    }

    @Override
    public Map<String, Long> getDemoStats() {
        Map<String, Long> stats = new HashMap<>();
        Object[] agg = entityManager.createQuery(
                "SELECT "
                + "COUNT(d), "
                + "SUM(CASE WHEN d.status = 'NEW' THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN d.status = 'SCHEDULED' THEN 1 ELSE 0 END), "
                + "SUM(CASE WHEN d.status = 'COMPLETED' THEN 1 ELSE 0 END) "
                + "FROM DemoRequest d",
                Object[].class)
                .getSingleResult();

        stats.put("totalDemos", agg[0] != null ? ((Number) agg[0]).longValue() : 0L);
        stats.put("newDemos", agg[1] != null ? ((Number) agg[1]).longValue() : 0L);
        stats.put("scheduledDemos", agg[2] != null ? ((Number) agg[2]).longValue() : 0L);
        stats.put("completedDemos", agg[3] != null ? ((Number) agg[3]).longValue() : 0L);
        return stats;
    }
}
