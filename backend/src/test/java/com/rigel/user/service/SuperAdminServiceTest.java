package com.rigel.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.security.JwtTokenUtil;
import com.rigel.user.serviceimpl.SuperAdminServiceImpl;

public class SuperAdminServiceTest {

    private ISuperAdminDao superAdminDao;
    private JwtTokenUtil jwtTokenUtil;
    private IRazorpayService razorpayService;
    private SuperAdminServiceImpl superAdminService;

    @BeforeEach
    public void setup() {
        superAdminDao = mock(ISuperAdminDao.class);
        jwtTokenUtil = mock(JwtTokenUtil.class);
        razorpayService = mock(IRazorpayService.class);

        superAdminService = new SuperAdminServiceImpl();
        ReflectionTestUtils.setField(superAdminService, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(superAdminService, "jwtTokenUtil", jwtTokenUtil);
        ReflectionTestUtils.setField(superAdminService, "razorpayService", razorpayService);
    }

    @Test
    public void testLoginValidationEmptyUsername() {
        assertThrows(BadGatewayRequest.class, () -> {
            superAdminService.login("", "password", null);
        });
    }

    @Test
    public void testLoginNotFound() {
        when(superAdminDao.findByUsername("unknown")).thenReturn(null);
        when(superAdminDao.findByEmail("unknown")).thenReturn(null);

        assertThrows(TaskTitleNotFound.class, () -> {
            superAdminService.login("unknown", "password", null);
        });
    }

    @Test
    public void testLoginWrongPassword() {
        SuperAdmin admin = SuperAdmin.builder()
                .id(1)
                .username("superadmin")
                .password(SuperAdmin.PASSWORD_ENCODER.encode("CorrectPassword"))
                .status(1)
                .build();
        when(superAdminDao.findByUsername("superadmin")).thenReturn(admin);

        assertThrows(TaskTitleException.class, () -> {
            superAdminService.login("superadmin", "WrongPassword", null);
        });
    }

    @Test
    public void testLoginSuccess() {
        SuperAdmin admin = SuperAdmin.builder()
                .id(1)
                .username("superadmin")
                .email("superadmin@qunicapp.com")
                .name("Super Admin")
                .password(SuperAdmin.PASSWORD_ENCODER.encode("SuperAdmin@123"))
                .role("SUPERADMIN")
                .status(1)
                .createdAt(new Timestamp(System.currentTimeMillis()))
                .build();
        when(superAdminDao.findByUsername("superadmin")).thenReturn(admin);
        when(jwtTokenUtil.generateToken(any(), any())).thenReturn("mock.jwt.token");

        Map<String, Object> result = superAdminService.login("superadmin", "SuperAdmin@123", null);

        assertNotNull(result);
        assertEquals("mock.jwt.token", result.get("token"));
        assertEquals("superadmin", result.get("username"));
        assertEquals("SUPERADMIN", result.get("role"));
    }

    @Test
    public void testCreatePlanSuccess() {
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .subscriptionName("Standard")
                .subscriptionCode("STD01")
                .amountPerMonth(500.0)
                .month(12)
                .build();

        when(superAdminDao.getPlanByCode("STD01")).thenReturn(null);
        when(superAdminDao.savePlan(any(SubscriptionPlan.class))).thenAnswer(i -> {
            SubscriptionPlan p = i.getArgument(0);
            p.setId("plan-10");
            return p;
        });

        SubscriptionPlan created = superAdminService.createPlan(plan, "superadmin");
        assertNotNull(created);
        assertEquals("plan-10", created.getId());
        assertEquals(true, created.isStatus());
        assertNotNull(created.getGst());
    }

    @Test
    public void testTogglePlanStatus() {
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .id("plan-5")
                .subscriptionName("Basic")
                .subscriptionCode("BAS01")
                .status(true)
                .build();
        when(superAdminDao.getPlanById("plan-5")).thenReturn(plan);

        boolean toggled = superAdminService.togglePlanStatus("plan-5", false, "superadmin");
        assertTrue(toggled);
        assertFalse(plan.isStatus());
    }

    @Test
    public void testBranchCashSubscribeAndRenewal() {
        User owner = new User();
        owner.setId(2L);
        owner.setName("Ravi Store");
        owner.setEmail_id("ravi@example.com");
        owner.setStatus(1);
        OfficeBranch branch = OfficeBranch.builder().id("b-1").ownerId(2L).branchCode("BR001").branchName("Main Branch").status(true).build();
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .id("plan-1").subscriptionName("BASIC").subscriptionCode("RASUB01").subscriptionType("YEARLY")
                .amountPerMonth(899.0).month(12).gst(1941.84).totalAmount(12729.84).status(true).build();

        when(superAdminDao.getOwnerById(2L)).thenReturn(owner);
        when(superAdminDao.getBranchesByOwnerId(2L)).thenReturn(Collections.singletonList(branch));
        when(superAdminDao.getPlanByCode("RASUB01")).thenReturn(plan);
        when(superAdminDao.saveUserSubscription(any(UserSubscription.class))).thenAnswer(inv -> {
            UserSubscription us = inv.getArgument(0);
            if (us.getId() == null) us.setId("sub-101");
            return us;
        });

        // 1. Fresh branch subscription via Cash -> ACTIVE immediately
        when(superAdminDao.getSubscriptionsByOwnerId(2L)).thenReturn(Collections.emptyList());
        Map<String, Object> activeRes = superAdminService.processBranchCashSubscription(
                2L, "BR001", "RASUB01", "RCPT-001", "Cash at counter", "superadmin", null);
        assertEquals("ACTIVE", activeRes.get("status"));
        assertEquals(false, activeRes.get("isQueued"));
        assertEquals("CASH", activeRes.get("gateway"));
        assertEquals(12729.84, activeRes.get("amount"));
        verify(superAdminDao).savePaymentTransaction(any(PaymentTransaction.class));

        // 2. Renewal on active branch via Cash -> QUEUED starting at current expiry
        LocalDateTime exp = LocalDateTime.now().plusDays(15);
        UserSubscription existingActive = UserSubscription.builder()
                .id("sub-101").ownerId(2L).subscriptionName("BASIC")
                .status(true).active(true).isQueued(false)
                .subscriptionStartAt(LocalDateTime.now().minusMonths(11)).subscriptionEndAt(exp).month(12)
                .build();
        when(superAdminDao.getSubscriptionsByOwnerId(2L)).thenReturn(Collections.singletonList(existingActive));
        Map<String, Object> queuedRes = superAdminService.processBranchCashSubscription(
                2L, null, "RASUB01", "RCPT-002", "Early renewal cash", "superadmin", null);
        assertEquals("QUEUED", queuedRes.get("status"));
        assertEquals(true, queuedRes.get("isQueued"));
        assertEquals(exp, queuedRes.get("startDate"));
    }

    @Test
    public void testGstinProfileUpdateAndBillingInfo() {
        SuperAdmin admin = SuperAdmin.builder()
                .id(1)
                .username("superadmin")
                .email("superadmin@qunicapp.com")
                .name("System Super Admin")
                .password(SuperAdmin.PASSWORD_ENCODER.encode("SuperAdmin@123"))
                .role("SUPERADMIN")
                .status(1)
                .createdAt(new Timestamp(System.currentTimeMillis()))
                .build();
        when(superAdminDao.findByUsername("superadmin")).thenReturn(admin);
        when(jwtTokenUtil.generateToken(any(), any())).thenReturn("mock.jwt.token");

        Map<String, Object> loginRes = superAdminService.login("superadmin", "SuperAdmin@123", null);
        assertEquals("03EQIPD8256B1Z5", loginRes.get("gstin"));

        Map<String, Object> profileRes = superAdminService.getProfile("superadmin");
        assertEquals("03EQIPD8256B1Z5", profileRes.get("gstin"));

        Map<String, Object> billingRes = superAdminService.getCompanyBillingInfo();
        assertEquals("QunicApp", billingRes.get("companyName"));
        assertEquals("03EQIPD8256B1Z5", billingRes.get("gstin"));

        Map<String, Object> updatedRes = superAdminService.updateGstin("superadmin", "03eqipd8256b1z5");
        assertEquals("03EQIPD8256B1Z5", updatedRes.get("gstin"));
        assertEquals("03EQIPD8256B1Z5", admin.getGstin());
        verify(superAdminDao, org.mockito.Mockito.atLeastOnce()).saveAuditLog(any());

        assertThrows(BadGatewayRequest.class, () -> {
            superAdminService.updateGstin("superadmin", "   ");
        });
    }

    @Test
    public void testFinancialYearInvoiceNumberFormat() {
        assertEquals("26-27", com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.of(2026, 4, 1, 0, 0)));
        assertEquals("26-27", com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.of(2026, 12, 16, 3, 0)));
        assertEquals("26-27", com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.of(2027, 3, 31, 23, 59)));
        assertEquals("27-28", com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.of(2027, 4, 1, 0, 0)));
        String sample = String.format("RA/%s/%05d", "26-27", 1L);
        assertEquals("RA/26-27/00001", sample);
        assertTrue(sample.length() <= 16);
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testGetAllInvoicesSummaryAndGst() {
        User owner1 = new User();
        owner1.setId(1L);
        owner1.setName("Ramesh Kumar Das");
        owner1.setEmail_id("ramesh@gmail.com|admin");
        owner1.setMobile_no("9872904782|admin");

        OfficeBranch pbBranch = OfficeBranch.builder()
                .branchCode("BRT00101")
                .branchName("Lucky Mobile Shop")
                .state("Punjab")
                .gstNumber("27AAACR4849R1ZL")
                .build();
        OfficeBranch cgBranch = OfficeBranch.builder()
                .branchCode("BRT00701")
                .branchName("SHREE SHIVAM MOBILE")
                .state("Chhattisgarh")
                .build();

        String currentFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now());

        PaymentTransaction tx1 = PaymentTransaction.builder()
                .id("tx-101")
                .ownerId(1L)
                .branchCode("BRT00101")
                .subscriptionCode("RASUB03")
                .subscriptionName("PREMIUM")
                .invoiceNumber("RA/" + currentFy + "/00001")
                .invoiceDate(LocalDateTime.now())
                .orderId("order_1")
                .paymentId("pay_1")
                .amount(21225.84)
                .status("SUCCESS")
                .build();
        PaymentTransaction tx2 = PaymentTransaction.builder()
                .id("tx-102")
                .ownerId(1L)
                .branchCode("BRT00701")
                .subscriptionCode("QOFF-ABC123")
                .subscriptionName("Setup Fee")
                .invoiceNumber("RA/" + currentFy + "/00002")
                .invoiceDate(LocalDateTime.now())
                .orderId("order_2")
                .paymentId("pay_2")
                .amount(1180.0)
                .status("SUCCESS")
                .build();

        when(superAdminDao.getAllPaymentTransactions(null, "SUCCESS", null, null))
                .thenReturn(java.util.Arrays.asList(tx1, tx2));
        when(superAdminDao.getOwnerById(1L)).thenReturn(owner1);
        when(superAdminDao.getBranchByCode("BRT00101")).thenReturn(pbBranch);
        when(superAdminDao.getBranchByCode("BRT00701")).thenReturn(cgBranch);
        when(superAdminDao.getSubscriptionsByOwnerId(1L)).thenReturn(Collections.emptyList());

        Map<String, Object> allRes = superAdminService.getAllInvoices(null, "ALL", null, null);
        assertEquals(currentFy, allRes.get("currentFinancialYear"));
        assertEquals(currentFy, allRes.get("selectedFinancialYear"));
        List<Map<String, Object>> rows = (List<Map<String, Object>>) allRes.get("invoices");
        assertEquals(2, rows.size());

        Map<String, Object> pbInv = rows.get(0);
        assertEquals("Lucky Mobile Shop", pbInv.get("shopName"));
        assertEquals("Subscription Plan", pbInv.get("categoryType"));
        assertEquals(true, pbInv.get("isIntraState"));
        assertTrue(((Number) pbInv.get("cgstAmount")).doubleValue() > 0);
        assertEquals(0.0, ((Number) pbInv.get("igstAmount")).doubleValue());

        Map<String, Object> cgInv = rows.get(1);
        assertEquals("SHREE SHIVAM MOBILE", cgInv.get("shopName"));
        assertEquals("Custom Service Offer", cgInv.get("categoryType"));
        assertEquals(false, cgInv.get("isIntraState"));
        assertEquals("Unregistered", cgInv.get("customerGstin"));
        assertEquals(180.0, ((Number) cgInv.get("igstAmount")).doubleValue());
        assertEquals(0.0, ((Number) cgInv.get("cgstAmount")).doubleValue());

        Map<String, Object> summary = (Map<String, Object>) allRes.get("summary");
        assertEquals(2, summary.get("totalInvoices"));
        assertEquals(22405.84, ((Number) summary.get("totalPayableAmount")).doubleValue());

        Map<String, Object> filtered = superAdminService.getAllInvoices(null, "Custom Service Offer", null, null);
        assertEquals(1, ((List<?>) filtered.get("invoices")).size());

        // Paginated query: page 0 size 1 -> 1 row of 2 total
        Map<String, Object> page0 = superAdminService.getAllInvoices(null, "ALL", null, null, 0, 1, false);
        assertEquals(1, ((List<?>) page0.get("invoices")).size());
        Map<String, Object> p0Meta = (Map<String, Object>) page0.get("pagination");
        assertEquals(0, p0Meta.get("page"));
        assertEquals(1, p0Meta.get("size"));
        assertEquals(2, p0Meta.get("totalElements"));
        assertEquals(2, p0Meta.get("totalPages"));
        assertEquals(true, p0Meta.get("hasNext"));
        assertEquals(false, p0Meta.get("hasPrevious"));
        assertEquals(1, p0Meta.get("from"));
        assertEquals(1, p0Meta.get("to"));

        // Page 1 size 1 -> 2nd row
        Map<String, Object> page1 = superAdminService.getAllInvoices(null, "ALL", null, null, 1, 1, false);
        List<Map<String, Object>> page1Rows = (List<Map<String, Object>>) page1.get("invoices");
        assertEquals(1, page1Rows.size());
        assertEquals("RA/" + currentFy + "/00002", page1Rows.get(0).get("invoiceNo"));
        Map<String, Object> p1Meta = (Map<String, Object>) page1.get("pagination");
        assertEquals(false, p1Meta.get("hasNext"));
        assertEquals(true, p1Meta.get("hasPrevious"));
        assertEquals(2, p1Meta.get("from"));
        assertEquals(2, p1Meta.get("to"));

        // Export all -> returns all 2 rows regardless of page/size
        Map<String, Object> expAll = superAdminService.getAllInvoices(null, "ALL", null, null, 0, 1, true);
        assertEquals(2, ((List<?>) expAll.get("invoices")).size());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testGetAllInvoicesDefaultsToCurrentFyAndSwitchesFy() {
        String currentFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now());
        String prevFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now().minusYears(1));

        User owner1 = new User();
        owner1.setId(1L);
        owner1.setName("Ramesh Kumar Das");
        owner1.setEmail_id("ramesh@gmail.com|admin");
        owner1.setMobile_no("9872904782|admin");

        OfficeBranch pbBranch = OfficeBranch.builder()
                .branchCode("BRT00101")
                .branchName("Lucky Mobile Shop")
                .state("Punjab")
                .build();

        PaymentTransaction curTx = PaymentTransaction.builder()
                .id("tx-201")
                .ownerId(1L)
                .branchCode("BRT00101")
                .subscriptionCode("RASUB03")
                .subscriptionName("PREMIUM")
                .invoiceNumber("RA/" + currentFy + "/00001")
                .invoiceDate(LocalDateTime.now())
                .orderId("order_cur")
                .paymentId("pay_cur")
                .amount(1180.0)
                .status("SUCCESS")
                .build();

        PaymentTransaction prevTx = PaymentTransaction.builder()
                .id("tx-202")
                .ownerId(1L)
                .branchCode("BRT00101")
                .subscriptionCode("RASUB01")
                .subscriptionName("BASIC")
                .invoiceNumber("RA/" + prevFy + "/00009")
                .invoiceDate(LocalDateTime.now().minusYears(1))
                .orderId("order_prev")
                .paymentId("pay_prev")
                .amount(590.0)
                .status("SUCCESS")
                .build();

        when(superAdminDao.getAllPaymentTransactions(null, "SUCCESS", null, null))
                .thenReturn(java.util.Arrays.asList(curTx, prevTx));
        when(superAdminDao.getOwnerById(1L)).thenReturn(owner1);
        when(superAdminDao.getBranchByCode("BRT00101")).thenReturn(pbBranch);
        when(superAdminDao.getSubscriptionsByOwnerId(1L)).thenReturn(Collections.emptyList());

        // Default call (financialYear = null) -> returns ONLY current FY invoice
        Map<String, Object> defaultRes = superAdminService.getAllInvoices(null, "ALL", null, null, null, 0, 10, false);
        assertEquals(currentFy, defaultRes.get("currentFinancialYear"));
        assertEquals(currentFy, defaultRes.get("selectedFinancialYear"));
        List<String> availableFys = (List<String>) defaultRes.get("availableFinancialYears");
        assertTrue(availableFys.contains(currentFy));
        assertTrue(availableFys.contains(prevFy));
        assertEquals(currentFy, availableFys.get(0));

        List<Map<String, Object>> curRows = (List<Map<String, Object>>) defaultRes.get("invoices");
        assertEquals(1, curRows.size());
        assertEquals("RA/" + currentFy + "/00001", curRows.get(0).get("invoiceNo"));
        Map<String, Object> curSummary = (Map<String, Object>) defaultRes.get("summary");
        assertEquals(1, curSummary.get("totalInvoices"));
        assertEquals(1180.0, ((Number) curSummary.get("totalPayableAmount")).doubleValue());

        // Previous FY filter -> returns ONLY previous FY invoice
        Map<String, Object> prevRes = superAdminService.getAllInvoices(null, "ALL", null, null, prevFy, 0, 10, false);
        assertEquals(prevFy, prevRes.get("selectedFinancialYear"));
        List<Map<String, Object>> prevRows = (List<Map<String, Object>>) prevRes.get("invoices");
        assertEquals(1, prevRows.size());
        assertEquals("RA/" + prevFy + "/00009", prevRows.get(0).get("invoiceNo"));
        Map<String, Object> prevSummary = (Map<String, Object>) prevRes.get("summary");
        assertEquals(1, prevSummary.get("totalInvoices"));
        assertEquals(590.0, ((Number) prevSummary.get("totalPayableAmount")).doubleValue());

        // ALL FY filter -> returns both invoices
        Map<String, Object> allFyRes = superAdminService.getAllInvoices(null, "ALL", null, null, "ALL", 0, 10, false);
        assertEquals("ALL", allFyRes.get("selectedFinancialYear"));
        assertEquals(2, ((List<?>) allFyRes.get("invoices")).size());
        assertEquals(2, ((Map<String, Object>) allFyRes.get("summary")).get("totalInvoices"));
    }

    @Test
    public void testUpdateInvoiceSequenceParsingAndAudit() {
        String currentFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now());
        when(superAdminDao.updateInvoiceSequence(105L)).thenReturn(
                Map.of(
                        "financialYear", currentFy,
                        "lastSeq", 105L,
                        "lastInvoiceNo", String.format("RA/%s/%05d", currentFy, 105L),
                        "nextSeq", 106L,
                        "nextInvoiceNo", String.format("RA/%s/%05d", currentFy, 106L)
                )
        );
        when(superAdminDao.updateInvoiceSequence(250L)).thenReturn(
                Map.of(
                        "financialYear", currentFy,
                        "lastSeq", 250L,
                        "lastInvoiceNo", String.format("RA/%s/%05d", currentFy, 250L),
                        "nextSeq", 251L,
                        "nextInvoiceNo", String.format("RA/%s/%05d", currentFy, 251L)
                )
        );

        Map<String, Object> res1 = superAdminService.updateInvoiceSequence("RA/" + currentFy + "/00105", "superadmin");
        assertEquals(String.format("RA/%s/%05d", currentFy, 106L), res1.get("nextInvoiceNo"));

        Map<String, Object> res2 = superAdminService.updateInvoiceSequence("250", "superadmin");
        assertEquals(String.format("RA/%s/%05d", currentFy, 251L), res2.get("nextInvoiceNo"));

        verify(superAdminDao).updateInvoiceSequence(105L);
        verify(superAdminDao).updateInvoiceSequence(250L);

        assertThrows(BadGatewayRequest.class, () -> {
            superAdminService.updateInvoiceSequence("   ", "superadmin");
        });
        assertThrows(BadGatewayRequest.class, () -> {
            superAdminService.updateInvoiceSequence("RA/20-21/00001", "superadmin");
        });
        assertThrows(BadGatewayRequest.class, () -> {
            superAdminService.updateInvoiceSequence("ABC", "superadmin");
        });
    }

    @Test
    public void testUpdatePlanUpdatesAllNewSubscriptionPlanFields() {
        SubscriptionPlan existing = SubscriptionPlan.builder()
                .id("plan-20")
                .subscriptionName("Old Name")
                .subscriptionCode("PRO20")
                .branchCount(1)
                .perBranchUser(1)
                .totalUserCount(1)
                .isMultipleBranch(false)
                .isAllowMultiUserLogin(false)
                .status(true)
                .build();

        SubscriptionPlan updates = SubscriptionPlan.builder()
                .subscriptionName("Pro Updated")
                .subscriptionType("YEARLY")
                .amountPerMonth(999.0)
                .month(12)
                .gst(2157.84)
                .totalAmount(14145.84)
                .proof("proof-url")
                .branchCount(5)
                .perBranchUser(4)
                .totalUserCount(20)
                .employeeCount(15)
                .isMultipleBranch(true)
                .isAllowMultiUserLogin(true)
                .durationUnit("YEAR")
                .durationValue(1)
                .description("Full plan")
                .currency("INR")
                .features("All features")
                .allowedApiList("DASHBOARD_VIEW")
                .isAllowToRepaireManagement(true)
                .isAllowToEmployeeManagement(true)
                .isAllowToCreateCatalog(true)
                .isAllowToViewDashboard(true)
                .isAllowToDownloadInvoice(true)
                .isAllowToShareInvoiceOnWhatsApps(true)
                .isAllowToPrintBarcode(true)
                .isAllowToViewTransitionHistory(true)
                .isAllowToDownloadCAReport(true)
                .isAllowToDownloadSalesReport(true)
                .isAllowToDownloadEntryReport(true)
                .isAllowToDownloadExpenseReport(true)
                .isAllowToDownloadRepaireReport(true)
                .isAllowToDownloadStockReport(true)
                .tabId(List.of(Map.of(1, "Dashboard"), Map.of(2, "Inventory")))
                .build();

        when(superAdminDao.getPlanById("plan-20")).thenReturn(existing);
        when(superAdminDao.savePlan(any(SubscriptionPlan.class))).thenAnswer(inv -> inv.getArgument(0));

        SubscriptionPlan saved = superAdminService.updatePlan("plan-20", updates, "superadmin");

        assertEquals("Pro Updated", saved.getSubscriptionName());
        assertEquals("proof-url", saved.getProof());
        assertEquals(5, saved.getBranchCount());
        assertEquals(4, saved.getPerBranchUser());
        assertEquals(20, saved.getTotalUserCount());
        assertEquals(15, saved.getEmployeeCount());
        assertTrue(saved.isMultipleBranch());
        assertTrue(saved.isAllowMultiUserLogin());
        assertEquals("YEAR", saved.getDurationUnit());
        assertEquals(1, saved.getDurationValue());
        assertTrue(saved.isAllowToRepaireManagement());
        assertTrue(saved.isAllowToEmployeeManagement());
        assertTrue(saved.isAllowToCreateCatalog());
        assertTrue(saved.isAllowToViewDashboard());
        assertTrue(saved.isAllowToDownloadInvoice());
        assertTrue(saved.isAllowToShareInvoiceOnWhatsApps());
        assertTrue(saved.isAllowToPrintBarcode());
        assertTrue(saved.isAllowToViewTransitionHistory());
        assertTrue(saved.isAllowToDownloadCAReport());
        assertTrue(saved.isAllowToDownloadSalesReport());
        assertTrue(saved.isAllowToDownloadEntryReport());
        assertTrue(saved.isAllowToDownloadExpenseReport());
        assertTrue(saved.isAllowToDownloadRepaireReport());
        assertTrue(saved.isAllowToDownloadStockReport());
        assertNotNull(saved.getTabId());
        assertEquals(2, saved.getTabId().size());
        assertEquals("Dashboard", saved.getTabId().get(0).get(1));
        assertEquals("DASHBOARD_VIEW", saved.getAllowedApiList());
    }

    @Test
    public void testProcessBranchCashSubscriptionCopiesNewPlanFlags() {
        User owner = new User();
        owner.setId(5L);
        owner.setName("Test Owner");
        owner.setEmail_id("owner@example.com");
        owner.setStatus(1);
        OfficeBranch branch = OfficeBranch.builder()
                .id("b-5")
                .ownerId(5L)
                .branchCode("BR005")
                .branchName("Branch 5")
                .status(true)
                .build();
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .id("plan-55")
                .subscriptionName("ENTERPRISE")
                .subscriptionCode("ENT55")
                .subscriptionType("YEARLY")
                .amountPerMonth(1500.0)
                .month(12)
                .gst(3240.0)
                .totalAmount(21240.0)
                .branchCount(10)
                .perBranchUser(5)
                .totalUserCount(50)
                .employeeCount(25)
                .isMultipleBranch(true)
                .isAllowMultiUserLogin(true)
                .isAllowToRepaireManagement(true)
                .isAllowToEmployeeManagement(false)
                .isAllowToCreateCatalog(true)
                .isAllowToViewDashboard(true)
                .isAllowToDownloadInvoice(true)
                .isAllowToShareInvoiceOnWhatsApps(true)
                .isAllowToPrintBarcode(false)
                .isAllowToViewTransitionHistory(true)
                .isAllowToDownloadCAReport(true)
                .isAllowToDownloadSalesReport(true)
                .isAllowToDownloadEntryReport(false)
                .isAllowToDownloadExpenseReport(true)
                .isAllowToDownloadRepaireReport(false)
                .isAllowToDownloadStockReport(true)
                .allowedApiList("DASHBOARD_VIEW,INVENTORY_VIEW")
                .tabId(List.of(Map.of(1, "Dashboard"), Map.of(2, "Inventory"), Map.of(3, "Entry")))
                .status(true)
                .build();

        final UserSubscription[] captured = new UserSubscription[1];
        when(superAdminDao.getOwnerById(5L)).thenReturn(owner);
        when(superAdminDao.getBranchesByOwnerId(5L)).thenReturn(Collections.singletonList(branch));
        when(superAdminDao.getPlanByCode("ENT55")).thenReturn(plan);
        when(superAdminDao.getSubscriptionsByOwnerId(5L)).thenReturn(Collections.emptyList());
        when(superAdminDao.saveUserSubscription(any(UserSubscription.class))).thenAnswer(inv -> {
            UserSubscription us = inv.getArgument(0);
            if (us.getId() == null) us.setId("sub-555");
            captured[0] = us;
            return us;
        });

        superAdminService.processBranchCashSubscription(5L, null, "ENT55", "RCPT-55", "Cash", "superadmin", null);

        UserSubscription sub = captured[0];
        assertNotNull(sub);
        assertEquals(10, sub.getBranchCount());
        assertEquals(5, sub.getPerBranchUser());
        assertEquals(50, sub.getTotalUserCount());
        assertEquals(25, sub.getEmployeeCount());
        assertTrue(sub.isMultipleBranch());
        assertTrue(sub.isAllowMultiUserLogin());
        assertTrue(sub.isAllowToRepaireManagement());
        assertFalse(sub.isAllowToEmployeeManagement());
        assertTrue(sub.isAllowToCreateCatalog());
        assertTrue(sub.isAllowToViewDashboard());
        assertTrue(sub.isAllowToDownloadInvoice());
        assertTrue(sub.isAllowToShareInvoiceOnWhatsApps());
        assertFalse(sub.isAllowToPrintBarcode());
        assertTrue(sub.isAllowToViewTransitionHistory());
        assertTrue(sub.isAllowToDownloadCAReport());
        assertTrue(sub.isAllowToDownloadSalesReport());
        assertFalse(sub.isAllowToDownloadEntryReport());
        assertTrue(sub.isAllowToDownloadExpenseReport());
        assertFalse(sub.isAllowToDownloadRepaireReport());
        assertTrue(sub.isAllowToDownloadStockReport());
        assertNotNull(sub.getTabId());
        assertEquals(3, sub.getTabId().size());
        assertEquals("DASHBOARD_VIEW,INVENTORY_VIEW", sub.getAllowedApiList());
    }

    @Test
    public void testSubscriptionPlanJacksonSerializationAndConvertPipeline() throws Exception {
        com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        mapper.registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());

        SubscriptionPlan plan = SubscriptionPlan.builder()
                .id("plan-json-1")
                .subscriptionName("JSON Plan")
                .subscriptionCode("JSON01")
                .subscriptionType("YEARLY")
                .amountPerMonth(500.0)
                .month(12)
                .gst(1080.0)
                .totalAmount(7080.0)
                .proof("p1")
                .branchCount(3)
                .isMultipleBranch(true)
                .perBranchUser(2)
                .isAllowMultiUserLogin(true)
                .totalUserCount(6)
                .employeeCount(10)
                .status(true)
                .description("desc")
                .currency("INR")
                .durationUnit("MONTH")
                .durationValue(12)
                .features("f1,f2")
                .allowedApiList("DASHBOARD_VIEW")
                .isAllowToRepaireManagement(true)
                .isAllowToEmployeeManagement(true)
                .isAllowToCreateCatalog(true)
                .isAllowToViewDashboard(true)
                .isAllowToDownloadInvoice(true)
                .isAllowToShareInvoiceOnWhatsApps(true)
                .isAllowToPrintBarcode(true)
                .isAllowToViewTransitionHistory(true)
                .isAllowToDownloadCAReport(true)
                .isAllowToDownloadSalesReport(true)
                .isAllowToDownloadEntryReport(true)
                .isAllowToDownloadExpenseReport(true)
                .isAllowToDownloadRepaireReport(true)
                .isAllowToDownloadStockReport(true)
                .tabId(List.of(Map.of(1, "Dashboard"), Map.of(2, "Inventory")))
                .build();

        String json = mapper.writeValueAsString(plan);
        assertTrue(json.contains("\"tabId\""));
        assertTrue(json.contains("\"allowedApiList\""));
        assertTrue(json.contains("\"employeeCount\":10"));
        assertFalse(json.contains("\"pagesId\""));
        assertFalse(json.contains("\"permissions\""));
        String[] expectedKeys = {
                "\"multipleBranch\":true",
                "\"allowMultiUserLogin\":true",
                "\"allowToRepaireManagement\":true",
                "\"allowToEmployeeManagement\":true",
                "\"allowToCreateCatalog\":true",
                "\"allowToViewDashboard\":true",
                "\"allowToDownloadInvoice\":true",
                "\"allowToShareInvoiceOnWhatsApps\":true",
                "\"allowToPrintBarcode\":true",
                "\"allowToViewTransitionHistory\":true",
                "\"allowToDownloadCAReport\":true",
                "\"allowToDownloadSalesReport\":true",
                "\"allowToDownloadEntryReport\":true",
                "\"allowToDownloadExpenseReport\":true",
                "\"allowToDownloadRepaireReport\":true",
                "\"allowToDownloadStockReport\":true"
        };
        for (String expected : expectedKeys) {
            assertTrue(json.contains(expected), "Expected JSON to contain " + expected + " but was: " + json);
        }

        SubscriptionPlan deserialized = mapper.readValue(json, SubscriptionPlan.class);
        assertEquals(10, deserialized.getEmployeeCount());
        assertTrue(deserialized.isMultipleBranch());
        assertTrue(deserialized.isAllowMultiUserLogin());
        assertTrue(deserialized.isAllowToRepaireManagement());
        assertTrue(deserialized.isAllowToEmployeeManagement());
        assertTrue(deserialized.isAllowToCreateCatalog());
        assertTrue(deserialized.isAllowToViewDashboard());
        assertTrue(deserialized.isAllowToDownloadInvoice());
        assertTrue(deserialized.isAllowToShareInvoiceOnWhatsApps());
        assertTrue(deserialized.isAllowToPrintBarcode());
        assertTrue(deserialized.isAllowToViewTransitionHistory());
        assertTrue(deserialized.isAllowToDownloadCAReport());
        assertTrue(deserialized.isAllowToDownloadSalesReport());
        assertTrue(deserialized.isAllowToDownloadEntryReport());
        assertTrue(deserialized.isAllowToDownloadExpenseReport());
        assertTrue(deserialized.isAllowToDownloadRepaireReport());
        assertTrue(deserialized.isAllowToDownloadStockReport());

        // Verify convertValue pipeline preserves fields and keeps UserSubscription.id == null
        com.rigel.user.model.dto.SubscriptionPlanDto dto =
                mapper.convertValue(plan, com.rigel.user.model.dto.SubscriptionPlanDto.class);
        UserSubscription us = mapper.convertValue(dto, UserSubscription.class);
        assertEquals(null, us.getId());
        assertEquals(3, us.getBranchCount());
        assertEquals(2, us.getPerBranchUser());
        assertEquals(6, us.getTotalUserCount());
        assertEquals(10, us.getEmployeeCount());
        assertTrue(us.isMultipleBranch());
        assertTrue(us.isAllowMultiUserLogin());
        assertTrue(us.isAllowToRepaireManagement());
        assertTrue(us.isAllowToShareInvoiceOnWhatsApps());
        assertTrue(us.isAllowToViewTransitionHistory());
        assertTrue(us.isAllowToDownloadCAReport());
        assertTrue(us.isAllowToDownloadStockReport());

        com.rigel.user.model.dto.UserSubscriptionDto usDto =
                mapper.convertValue(us, com.rigel.user.model.dto.UserSubscriptionDto.class);
        assertEquals(6, usDto.getTotalUserCount());
        assertEquals(10, usDto.getEmployeeCount());
        assertTrue(usDto.isAllowMultiUserLogin());
        assertTrue(usDto.isAllowToDownloadInvoice());
        assertTrue(usDto.isAllowToDownloadRepaireReport());

        com.rigel.user.model.UserSubscriptionLog log =
                mapper.convertValue(us, com.rigel.user.model.UserSubscriptionLog.class);
        assertEquals(6, log.getTotalUserCount());
        assertEquals(10, log.getEmployeeCount());
        assertTrue(log.isAllowMultiUserLogin());
        assertTrue(log.isAllowToCreateCatalog());
        assertTrue(log.isAllowToDownloadExpenseReport());
        assertTrue(log.isAllowToDownloadStockReport());
        assertEquals(2, us.getTabId().size());
        assertEquals("DASHBOARD_VIEW", us.getAllowedApiList());
        assertEquals(2, usDto.getTabId().size());
        assertEquals("DASHBOARD_VIEW", usDto.getAllowedApiList());
        assertEquals(2, log.getTabId().size());
        assertEquals("Dashboard", log.getTabId().get(0).get(1));
        assertEquals("DASHBOARD_VIEW", log.getAllowedApiList());

        String usDtoJson = mapper.writeValueAsString(usDto);
        assertTrue(usDtoJson.contains("\"tabId\""));
        assertTrue(usDtoJson.contains("\"allowedApiList\""));
        assertFalse(usDtoJson.contains("\"pagesId\""));
        assertFalse(usDtoJson.contains("\"permissions\""));
    }

    @Test
    public void testPagesIdJsonConverterRoundTripAndNullHandling() {
        com.rigel.user.util.PagesIdJsonConverter converter = new com.rigel.user.util.PagesIdJsonConverter();
        assertEquals(null, converter.convertToDatabaseColumn(null));
        assertTrue(converter.convertToEntityAttribute(null).isEmpty());
        assertTrue(converter.convertToEntityAttribute("   ").isEmpty());

        List<Map<Integer, String>> input = List.of(Map.of(1, "Dashboard"), Map.of(12, "Reports"));
        String json = converter.convertToDatabaseColumn(input);
        assertNotNull(json);
        assertTrue(json.contains("\"1\":\"Dashboard\""));
        assertTrue(json.contains("\"12\":\"Reports\""));

        List<Map<Integer, String>> parsed = converter.convertToEntityAttribute(json);
        assertEquals(2, parsed.size());
        assertEquals("Dashboard", parsed.get(0).get(1));
        assertEquals("Reports", parsed.get(1).get(12));
    }
}
