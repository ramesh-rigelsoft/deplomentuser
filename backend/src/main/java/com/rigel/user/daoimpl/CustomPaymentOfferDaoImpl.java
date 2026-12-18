package com.rigel.user.daoimpl;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import com.rigel.user.dao.ICustomPaymentOfferDao;
import com.rigel.user.model.CustomPaymentOffer;

import jakarta.persistence.EntityManager;
import jakarta.persistence.NoResultException;
import jakarta.persistence.TypedQuery;
import jakarta.transaction.Transactional;

@Repository
@Transactional
public class CustomPaymentOfferDaoImpl implements ICustomPaymentOfferDao {

    @Autowired
    private EntityManager entityManager;

    @Override
    public CustomPaymentOffer save(CustomPaymentOffer offer) {
        if (offer.getId() != null && !offer.getId().isBlank()) {
            return entityManager.merge(offer);
        }
        offer.setId(null);
        entityManager.persist(offer);
        return offer;
    }

    @Override
    public CustomPaymentOffer findById(String id) {
        if (id == null || id.trim().isEmpty()) {
            return null;
        }
        return entityManager.find(CustomPaymentOffer.class, id.trim());
    }

    @Override
    public CustomPaymentOffer findByOfferCode(String offerCode) {
        if (offerCode == null || offerCode.trim().isEmpty()) {
            return null;
        }
        try {
            return entityManager.createQuery(
                    "SELECT o FROM CustomPaymentOffer o WHERE LOWER(o.offerCode) = LOWER(:code)",
                    CustomPaymentOffer.class)
                    .setParameter("code", offerCode.trim())
                    .setMaxResults(1)
                    .getSingleResult();
        } catch (NoResultException e) {
            return null;
        }
    }

    @Override
    public List<CustomPaymentOffer> getAllOffers(String search, String status, Long ownerId) {
        StringBuilder jpql = new StringBuilder("SELECT o FROM CustomPaymentOffer o WHERE 1=1 ");
        Map<String, Object> params = new HashMap<>();

        if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
            jpql.append("AND UPPER(o.status) = UPPER(:status) ");
            params.put("status", status.trim());
        }

        if (ownerId != null && ownerId > 0L) {
            jpql.append("AND o.ownerId = :ownerId ");
            params.put("ownerId", ownerId);
        }

        if (search != null && !search.trim().isEmpty()) {
            jpql.append("AND (LOWER(o.serviceName) LIKE :search OR LOWER(o.offerCode) LIKE :search OR LOWER(o.description) LIKE :search OR LOWER(o.branchCode) LIKE :search) ");
            params.put("search", "%" + search.trim().toLowerCase() + "%");
        }

        jpql.append("ORDER BY o.createdAt DESC");
        TypedQuery<CustomPaymentOffer> query = entityManager.createQuery(jpql.toString(), CustomPaymentOffer.class);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    @Override
    public List<CustomPaymentOffer> getOffersByOwnerId(Long ownerId) {
        if (ownerId == null) {
            return Collections.emptyList();
        }
        return entityManager.createQuery(
                "SELECT o FROM CustomPaymentOffer o WHERE o.ownerId = :ownerId ORDER BY o.createdAt DESC",
                CustomPaymentOffer.class)
                .setParameter("ownerId", ownerId)
                .getResultList();
    }

    @Override
    public void delete(String id) {
        if (id == null || id.trim().isEmpty()) {
            return;
        }
        CustomPaymentOffer offer = entityManager.find(CustomPaymentOffer.class, id.trim());
        if (offer != null) {
            entityManager.remove(offer);
        }
    }

    @Override
    public Map<String, Object> getSummaryStats() {
        Map<String, Object> stats = new HashMap<>();
        try {
            Long totalOffers = entityManager.createQuery("SELECT COUNT(o) FROM CustomPaymentOffer o", Long.class)
                    .getSingleResult();
            Long pendingOffers = entityManager.createQuery(
                    "SELECT COUNT(o) FROM CustomPaymentOffer o WHERE UPPER(o.status) = 'PENDING'", Long.class)
                    .getSingleResult();
            Long paidOffers = entityManager.createQuery(
                    "SELECT COUNT(o) FROM CustomPaymentOffer o WHERE UPPER(o.status) = 'PAID'", Long.class)
                    .getSingleResult();
            Double totalPaidAmount = entityManager.createQuery(
                    "SELECT COALESCE(SUM(o.amount), 0.0) FROM CustomPaymentOffer o WHERE UPPER(o.status) = 'PAID'",
                    Double.class)
                    .getSingleResult();
            Double totalPendingAmount = entityManager.createQuery(
                    "SELECT COALESCE(SUM(o.amount), 0.0) FROM CustomPaymentOffer o WHERE UPPER(o.status) = 'PENDING'",
                    Double.class)
                    .getSingleResult();

            stats.put("totalOffers", totalOffers != null ? totalOffers : 0L);
            stats.put("pendingOffers", pendingOffers != null ? pendingOffers : 0L);
            stats.put("paidOffers", paidOffers != null ? paidOffers : 0L);
            stats.put("totalPaidAmount", totalPaidAmount != null ? Math.round(totalPaidAmount * 100.0) / 100.0 : 0.0);
            stats.put("totalPendingAmount", totalPendingAmount != null ? Math.round(totalPendingAmount * 100.0) / 100.0 : 0.0);
        } catch (Exception e) {
            stats.put("totalOffers", 0L);
            stats.put("pendingOffers", 0L);
            stats.put("paidOffers", 0L);
            stats.put("totalPaidAmount", 0.0);
            stats.put("totalPendingAmount", 0.0);
        }
        return stats;
    }
}
