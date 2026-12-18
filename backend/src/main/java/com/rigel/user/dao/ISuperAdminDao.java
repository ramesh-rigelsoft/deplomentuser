package com.rigel.user.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.PaymentWebhookEvent;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;

public interface ISuperAdminDao {

    SuperAdmin findByUsername(String username);

    SuperAdmin findByEmail(String email);

    SuperAdmin saveSuperAdmin(SuperAdmin admin);

    List<SubscriptionPlan> getAllPlans(String search, Boolean status);

    SubscriptionPlan getPlanById(String id);

    SubscriptionPlan getPlanByCode(String code);

    SubscriptionPlan savePlan(SubscriptionPlan plan);

    void deletePlan(String id);

    List<User> getAllOwners(String search);

    User getOwnerById(Long ownerId);

    List<User> getChildUsersByOwnerId(Long ownerId);

    long countChildUsers(Long ownerId);

    List<OfficeBranch> getBranchesByOwnerId(Long ownerId);

    List<OfficeBranch> getAllBranches();

    OfficeBranch getBranchByCode(String branchCode);

    OfficeBranch updateBranchLanguage(String branchCode, String language);

    List<UserSubscription> getSubscriptionsByOwnerId(Long ownerId);

    UserSubscription saveUserSubscription(UserSubscription sub);

    List<UserSubscription> getAllSubscriptions(String search, String status, LocalDateTime start, LocalDateTime end);

    Map<String, Object> getSalesMetrics(LocalDateTime start, LocalDateTime end);

    List<Map<String, Object>> getSalesTimeline(String granularity, LocalDateTime start, LocalDateTime end);

    List<Map<String, Object>> getPlanPopularity();

    PaymentTransaction savePaymentTransaction(PaymentTransaction tx);

    String generateNextInvoiceNumber(LocalDateTime dateTime);

    int backfillMissingInvoiceNumbers();

    Map<String, Object> getInvoiceSequenceInfo();

    Map<String, Object> updateInvoiceSequence(long newLastSeq);

    PaymentTransaction findPaymentTransactionByOrderId(String orderId);

    PaymentTransaction findPaymentTransactionByPaymentId(String paymentId);

    List<PaymentTransaction> getAllPaymentTransactions(String search, String status, LocalDateTime start, LocalDateTime end);

    PaymentWebhookEvent saveWebhookEvent(PaymentWebhookEvent event);

    PaymentWebhookEvent findWebhookEventById(String eventId);

    SuperAdminAuditLog saveAuditLog(SuperAdminAuditLog log);

    List<SuperAdminAuditLog> getAuditLogs(int limit);

    List<UserSubscription> getQueuedSubscriptionsToActivate(LocalDateTime now);

    List<UserSubscription> getExpiredActiveSubscriptions(LocalDateTime now);
}
