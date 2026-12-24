package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdminAuditLog;

import jakarta.servlet.http.HttpServletRequest;

public interface ISuperAdminService {

    Map<String, Object> login(String username, String password, HttpServletRequest request);

    void resetSuperAdminPassword(String usernameOrEmail, String encodedPassword);

    Map<String, Object> getProfile(String username);

    Map<String, Object> updateGstin(String username, String gstin);

    Map<String, Object> getCompanyBillingInfo();

    Map<String, Object> getDashboardStats(String filterType, String startDate, String endDate);

    List<SubscriptionPlan> getAllPlans(String search, Boolean status);

    SubscriptionPlan getPlanById(String id);

    SubscriptionPlan createPlan(SubscriptionPlan plan, String adminUsername);

    SubscriptionPlan updatePlan(String id, SubscriptionPlan plan, String adminUsername);

    boolean togglePlanStatus(String id, boolean status, String adminUsername);

    Map<String, Object> getSalesReport(String filterType, String startDateStr, String endDateStr, String search);

    List<Map<String, Object>> getOwnersList(String search);

    Map<String, Object> getOwnerDetail(Long ownerId);

    Map<String, Object> processBranchCashSubscription(Long ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String adminUsername, HttpServletRequest request);

    Map<String, Object> processBranchCashSubscription(Long ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String couponCode, String adminUsername, HttpServletRequest request);

    List<Map<String, Object>> getAllSubscriptions(String search, String status, String filterType, String startDate, String endDate);

    List<PaymentTransaction> getAllPayments(String search, String status, String startDate, String endDate);

    Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate);

    Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate,
            int page, int size, boolean exportAll);

    Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate,
            String financialYear, int page, int size, boolean exportAll);

    Map<String, Object> getInvoiceSequenceInfo();

    Map<String, Object> updateInvoiceSequence(String lastInvoiceOrNumber, String adminUsername);

    List<SuperAdminAuditLog> getAuditLogs(int limit);

    void processSubscriptionLifecycle();

    Map<String, Object> processRazorpayWebhook(String payload, String signature);
}
