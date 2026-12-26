package com.rigel.user.serviceimpl;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.IOnlineOrderDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.ActiveSessionConflictException;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.OnlineOrder;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.PaymentWebhookEvent;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.UserSubscriptionLog;
import com.rigel.user.security.CredentialCryptoUtil;
import com.rigel.user.security.EmailOtpService;
import com.rigel.user.security.JwtTokenUtil;
import com.rigel.user.security.JwtUser;
import com.rigel.user.security.SingleSessionService;
import com.rigel.user.security.UserPayload;
import com.rigel.user.service.IDiscountCouponService;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.IRazorpayService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.ISuperAdminService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;

@Service
public class SuperAdminServiceImpl implements ISuperAdminService {

    private static final Logger logger = LoggerFactory.getLogger(SuperAdminServiceImpl.class);

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private ILanguageService languageService;

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Autowired
    private IRazorpayService razorpayService;

    @Autowired(required = false)
    private ISubscriptionPlanService subscriptionPlanService;

    @Autowired(required = false)
    private EmailService emailService;

    @Autowired(required = false)
    private IDiscountCouponService discountCouponService;

    @Autowired(required = false)
    private IOnlineOrderDao onlineOrderDao;

    @Autowired(required = false)
    private CredentialCryptoUtil credentialCryptoUtil;

    @Autowired(required = false)
    private SingleSessionService singleSessionService;

    @Autowired(required = false)
    private EmailOtpService emailOtpService;

    private CredentialCryptoUtil resolveCredentialCrypto() {
        return credentialCryptoUtil != null ? credentialCryptoUtil : CredentialCryptoUtil.defaultInstance();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void initDefaultSuperAdmin() {
        try {
            SuperAdmin existing = superAdminDao.findByUsername("superadmin");
            if (existing == null) {
                SuperAdmin defaultAdmin = SuperAdmin.builder()
                        .username("superadmin")
                        .email("superadmin@qunicapp.com")
                        .password(SuperAdmin.PASSWORD_ENCODER.encode("SuperAdmin@123"))
                        .name("System Super Admin")
                        .role("SUPERADMIN")
                        .gstin(SuperAdmin.DEFAULT_GSTIN)
                        .status(1)
                        .createdAt(new Timestamp(System.currentTimeMillis()))
                        .build();
                superAdminDao.saveSuperAdmin(defaultAdmin);
                logger.info("Default Super Admin created: username=superadmin, email=superadmin@qunicapp.com, gstin={}", SuperAdmin.DEFAULT_GSTIN);
            } else if (existing.getGstin() == null || existing.getGstin().trim().isEmpty()) {
                existing.setGstin(SuperAdmin.DEFAULT_GSTIN);
                superAdminDao.saveSuperAdmin(existing);
                logger.info("Populated default GSTIN {} on existing SuperAdmin record.", SuperAdmin.DEFAULT_GSTIN);
            }
            try {
                int backfilled = superAdminDao.backfillMissingInvoiceNumbers();
                if (backfilled > 0) {
                    logger.info("Assigned sequential financial-year invoice numbers to {} existing paid transactions.", backfilled);
                }
            } catch (Exception ex) {
                logger.warn("Could not backfill missing invoice numbers: {}", ex.getMessage());
            }
        } catch (Exception e) {
            logger.warn("Could not check/initialize default SuperAdmin on startup: {}", e.getMessage());
        }
    }

    private String resolveGstin(SuperAdmin admin) {
        if (admin != null && admin.getGstin() != null && !admin.getGstin().trim().isEmpty()) {
            return admin.getGstin().trim();
        }
        return SuperAdmin.DEFAULT_GSTIN;
    }

    @Override
    public Map<String, Object> login(String username, String password, HttpServletRequest request) {
        CredentialCryptoUtil crypto = resolveCredentialCrypto();
        username = crypto.decrypt(username);
        password = crypto.decrypt(password);

        if (username == null || username.trim().isEmpty() || password == null || password.trim().isEmpty()) {
            throw new BadGatewayRequest("Username and password are required.");
        }

        SuperAdmin admin = superAdminDao.findByUsername(username.trim());
        if (admin == null) {
            admin = superAdminDao.findByEmail(username.trim());
        }

        if (admin == null) {
            throw new TaskTitleNotFound("Super Admin not found with username/email: " + username);
        }

        if (!SuperAdmin.PASSWORD_ENCODER.matches(password, admin.getPassword())) {
            throw new TaskTitleException("Invalid credentials for Super Admin.");
        }

        if (admin.getStatus() != 1) {
            throw new TaskTitleException("Super Admin account is inactive.");
        }

        admin.setLastLogin(new Timestamp(System.currentTimeMillis()));
        superAdminDao.saveSuperAdmin(admin);

        // Build JwtUser for token generation
        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_SUPERADMIN"));
        authorities.add(new SimpleGrantedAuthority("SUPERADMIN"));

        JwtUser jwtUser = new JwtUser(
                UserPayload.builder()
                        .ownerId(admin.getId())
                        .userId(admin.getId())
                        .build(),
                admin.getUsername(),
                admin.getPassword(),
                authorities,
                admin.getStatus(),
                admin.getCreatedAt() != null ? new Date(admin.getCreatedAt().getTime()) : new Date()
        );

        if (singleSessionService != null
                && singleSessionService.hasActiveSession(SingleSessionService.Scope.SUPERADMIN, admin.getUsername())) {
            SingleSessionService.SessionInfo activeInfo =
                    singleSessionService.getActiveSessionInfo(SingleSessionService.Scope.SUPERADMIN, admin.getUsername());
            String actionToken = emailOtpService != null
                    ? emailOtpService.issueSessionActionToken(SingleSessionService.Scope.SUPERADMIN, admin.getUsername())
                    : null;
            throw new ActiveSessionConflictException(
                    "Already logged in on another device. Please logout from the existing session first.",
                    activeInfo,
                    EmailOtpService.maskEmail(admin.getEmail()),
                    actionToken);
        }

        String token = jwtTokenUtil.generateToken(jwtUser, request);
        if (singleSessionService != null) {
            Date exp = null;
            try {
                exp = jwtTokenUtil.getExpirationDateFromToken(token);
            } catch (Exception ignored) {}
            long expMillis = exp != null ? exp.getTime() : (System.currentTimeMillis() + 86_400_000L);
            boolean registered = singleSessionService.tryRegisterSession(
                    SingleSessionService.Scope.SUPERADMIN,
                    admin.getUsername(),
                    token,
                    expMillis,
                    request);
            if (!registered) {
                SingleSessionService.SessionInfo activeInfo =
                        singleSessionService.getActiveSessionInfo(SingleSessionService.Scope.SUPERADMIN, admin.getUsername());
                String actionToken = emailOtpService != null
                        ? emailOtpService.issueSessionActionToken(SingleSessionService.Scope.SUPERADMIN, admin.getUsername())
                        : null;
                throw new ActiveSessionConflictException(
                        "Already logged in on another device. Please logout from the existing session first.",
                        activeInfo,
                        EmailOtpService.maskEmail(admin.getEmail()),
                        actionToken);
            }
        }

        // Audit Log
        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(admin.getUsername())
                .action("LOGIN")
                .entityType("AUTH")
                .entityId(String.valueOf(admin.getId()))
                .details("Super Admin logged in successfully")
                .ipAddress(request != null ? request.getRemoteAddr() : "UNKNOWN")
                .createdAt(LocalDateTime.now())
                .build());

        Map<String, Object> responseData = new HashMap<>();
        responseData.put("token", token);
        responseData.put("id", admin.getId());
        responseData.put("username", admin.getUsername());
        responseData.put("email", admin.getEmail());
        responseData.put("name", admin.getName());
        responseData.put("role", admin.getRole());
        responseData.put("gstin", resolveGstin(admin));

        return responseData;
    }

    @Override
    @Transactional
    public void resetSuperAdminPassword(String usernameOrEmail, String encodedPassword) {
        SuperAdmin admin = superAdminDao.findByUsername(usernameOrEmail);
        if (admin == null) {
            admin = superAdminDao.findByEmail(usernameOrEmail);
        }
        if (admin == null) {
            throw new TaskTitleNotFound("Super Admin account not found.");
        }
        admin.setPassword(encodedPassword);
        superAdminDao.saveSuperAdmin(admin);
        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(admin.getUsername())
                .action("PASSWORD_RESET")
                .entityType("AUTH")
                .entityId(String.valueOf(admin.getId()))
                .details("Super Admin password reset via Email OTP")
                .ipAddress("EMAIL_OTP_RECOVERY")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @Override
    public Map<String, Object> getProfile(String username) {
        SuperAdmin admin = superAdminDao.findByUsername(username);
        if (admin == null) {
            throw new TaskTitleNotFound("Super Admin not found: " + username);
        }
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", admin.getId());
        profile.put("username", admin.getUsername());
        profile.put("email", admin.getEmail());
        profile.put("name", admin.getName());
        profile.put("role", admin.getRole());
        profile.put("gstin", resolveGstin(admin));
        profile.put("createdAt", admin.getCreatedAt());
        profile.put("lastLogin", admin.getLastLogin());
        return profile;
    }

    @Override
    public Map<String, Object> updateGstin(String username, String gstin) {
        if (gstin == null || gstin.trim().isEmpty()) {
            throw new BadGatewayRequest("GSTIN is required.");
        }
        String normalized = gstin.trim().toUpperCase();
        if (!normalized.matches("^[A-Z0-9]{3,30}$")) {
            throw new BadGatewayRequest("Invalid GSTIN format. Use 3 to 30 alphanumeric characters.");
        }

        SuperAdmin admin = superAdminDao.findByUsername(username);
        if (admin == null) {
            admin = superAdminDao.findByEmail(username);
        }
        if (admin == null) {
            throw new TaskTitleNotFound("Super Admin not found: " + username);
        }

        admin.setGstin(normalized);
        superAdminDao.saveSuperAdmin(admin);

        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(admin.getUsername())
                .action("UPDATE_GSTIN")
                .entityType("SUPER_ADMIN")
                .entityId(String.valueOf(admin.getId()))
                .details("Updated SuperAdmin GSTIN to " + normalized)
                .createdAt(LocalDateTime.now())
                .build());

        Map<String, Object> res = new HashMap<>();
        res.put("gstin", normalized);
        return res;
    }

    @Override
    public Map<String, Object> getCompanyBillingInfo() {
        SuperAdmin admin = null;
        try {
            admin = superAdminDao.findByUsername("superadmin");
        } catch (Exception ignored) {}

        Map<String, Object> info = new HashMap<>();
        info.put("companyName", "QunicApp");
        info.put("gstin", resolveGstin(admin));
        info.put("email", admin != null && admin.getEmail() != null && !admin.getEmail().trim().isEmpty()
                ? admin.getEmail().trim()
                : "superadmin@qunicapp.com");
        return info;
    }

    @Override
    public Map<String, Object> getDashboardStats(String filterType, String startDateStr, String endDateStr) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        LocalDateTime todayEnd = LocalDate.now().atTime(LocalTime.MAX);

        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDateTime yearStart = LocalDate.now().withDayOfYear(1).atStartOfDay();

        // 1. Plan Stats
        List<SubscriptionPlan> allPlans = superAdminDao.getAllPlans(null, null);
        long activePlans = allPlans.stream().filter(SubscriptionPlan::isStatus).count();
        long inactivePlans = allPlans.size() - activePlans;

        // 2. Owner & Child Stats
        List<User> owners = superAdminDao.getAllOwners(null);
        long totalOwners = owners.size();
        long totalChildUsers = 0;
        for (User o : owners) {
            if (o.getId() != null) {
                totalChildUsers += superAdminDao.countChildUsers(o.getId());
            }
        }

        // 3. Subscriptions Stats
        List<UserSubscription> allSubs = superAdminDao.getAllSubscriptions(null, null, null, null);
        long activeSubs = 0;
        long expiredSubs = 0;
        long queuedSubs = 0;
        long expiringSoonSubs = 0;

        for (UserSubscription s : allSubs) {
            LocalDateTime end = s.getSubscriptionEndAt();
            if (end == null && s.getSubscriptionStartAt() != null) {
                int months = s.getMonth() > 0 ? s.getMonth() : (s.getSubscriptionDuration() > 0 ? s.getSubscriptionDuration() : 1);
                end = s.getSubscriptionStartAt().plusMonths(months);
            }

            if (s.isQueued()) {
                queuedSubs++;
            } else if (s.isActive() && s.isStatus()) {
                if (end != null && now.isAfter(end)) {
                    expiredSubs++;
                } else {
                    activeSubs++;
                    if (end != null && end.isBefore(now.plusDays(30))) {
                        expiringSoonSubs++;
                    }
                }
            } else {
                expiredSubs++;
            }
        }

        // 4. Sales & Revenue
        Map<String, Object> totalSales = superAdminDao.getSalesMetrics(null, null);
        Map<String, Object> todaySales = superAdminDao.getSalesMetrics(todayStart, todayEnd);
        Map<String, Object> monthSales = superAdminDao.getSalesMetrics(monthStart, null);
        Map<String, Object> yearSales = superAdminDao.getSalesMetrics(yearStart, null);

        // 5. Payment Transaction Breakdown
        List<PaymentTransaction> transactions = superAdminDao.getAllPaymentTransactions(null, null, null, null);
        long successfulPayments = transactions.stream().filter(t -> "SUCCESS".equalsIgnoreCase(t.getStatus())).count();
        long failedPayments = transactions.stream().filter(t -> "FAILED".equalsIgnoreCase(t.getStatus())).count();
        long pendingPayments = transactions.stream().filter(t -> "CREATED".equalsIgnoreCase(t.getStatus()) || "PENDING".equalsIgnoreCase(t.getStatus())).count();

        // 6. Timelines (Daily, Monthly, Yearly)
        List<Map<String, Object>> dailySales = superAdminDao.getSalesTimeline("daily", now.minusDays(30), now);
        List<Map<String, Object>> monthlySales = superAdminDao.getSalesTimeline("monthly", now.minusMonths(12), now);
        List<Map<String, Object>> yearlySales = superAdminDao.getSalesTimeline("yearly", now.minusYears(5), now);

        // 7. Plan Popularity
        List<Map<String, Object>> planPopularity = superAdminDao.getPlanPopularity();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalPlans", allPlans.size());
        stats.put("activePlans", activePlans);
        stats.put("inactivePlans", inactivePlans);

        stats.put("totalOwners", totalOwners);
        stats.put("totalChildUsers", totalChildUsers);

        stats.put("activeSubscriptions", activeSubs);
        stats.put("expiredSubscriptions", expiredSubs);
        stats.put("queuedSubscriptions", queuedSubs);
        stats.put("expiringSoonSubscriptions", expiringSoonSubs);

        stats.put("totalSalesCount", totalSales.get("totalSalesCount"));
        stats.put("totalRevenue", totalSales.get("totalRevenue"));

        stats.put("todaySalesCount", todaySales.get("totalSalesCount"));
        stats.put("todayRevenue", todaySales.get("totalRevenue"));

        stats.put("monthSalesCount", monthSales.get("totalSalesCount"));
        stats.put("monthRevenue", monthSales.get("totalRevenue"));

        stats.put("yearSalesCount", yearSales.get("totalSalesCount"));
        stats.put("yearRevenue", yearSales.get("totalRevenue"));

        stats.put("successfulPayments", successfulPayments);
        stats.put("failedPayments", failedPayments);
        stats.put("pendingPayments", pendingPayments);

        stats.put("dailySalesTimeline", dailySales);
        stats.put("monthlySalesTimeline", monthlySales);
        stats.put("yearlySalesTimeline", yearlySales);
        stats.put("planPopularity", planPopularity);

        if (discountCouponService != null) {
            try {
                Map<String, Object> couponStats = discountCouponService.getCouponSummaryStats();
                stats.put("totalCoupons", couponStats.getOrDefault("totalCoupons", 0L));
                stats.put("activeCoupons", couponStats.getOrDefault("activeCoupons", 0L));
                stats.put("totalCouponRedemptions", couponStats.getOrDefault("totalRedemptions", 0L));
                stats.put("totalDiscountGiven", couponStats.getOrDefault("totalDiscountGiven", 0.0));
            } catch (Exception ignored) {}
        }

        return stats;
    }

    @Override
    public List<SubscriptionPlan> getAllPlans(String search, Boolean status) {
        return superAdminDao.getAllPlans(search, status);
    }

    @Override
    public SubscriptionPlan getPlanById(String id) {
        SubscriptionPlan plan = superAdminDao.getPlanById(id);
        if (plan == null) {
            throw new TaskTitleNotFound("Subscription plan not found with ID: " + id);
        }
        return plan;
    }

    @Override
    public SubscriptionPlan createPlan(SubscriptionPlan plan, String adminUsername) {
        if (plan.getSubscriptionName() == null || plan.getSubscriptionName().trim().isEmpty()) {
            throw new BadGatewayRequest("Plan Name is required.");
        }
        if (plan.getSubscriptionCode() == null || plan.getSubscriptionCode().trim().isEmpty()) {
            throw new BadGatewayRequest("Plan Code is required.");
        }

        SubscriptionPlan existing = superAdminDao.getPlanByCode(plan.getSubscriptionCode());
        if (existing != null) {
            throw new TaskTitleException("Plan Code '" + plan.getSubscriptionCode() + "' is already in use.");
        }

        if (plan.getAmountPerMonth() == null) {
            plan.setAmountPerMonth(0.0);
        }
        if (plan.getMonth() <= 0) {
            plan.setMonth(1);
        }
        if (plan.getGst() == null) {
            plan.setGst(Math.round(plan.getAmountPerMonth() * plan.getMonth() * 0.18 * 100.0) / 100.0);
        }
        if (plan.getTotalAmount() <= 0) {
            plan.setTotalAmount((plan.getAmountPerMonth() * plan.getMonth()) + plan.getGst());
        }

        plan.setId(null);
        plan.setCreatedAt(LocalDateTime.now());
        plan.setUpdatedAt(LocalDateTime.now());
        plan.setStatus(true);

        SubscriptionPlan saved = superAdminDao.savePlan(plan);

        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(adminUsername)
                .action("CREATE_PLAN")
                .entityType("SUBSCRIPTION_PLAN")
                .entityId(String.valueOf(saved.getId()))
                .details("Created plan: " + saved.getSubscriptionName() + " (" + saved.getSubscriptionCode() + ")")
                .createdAt(LocalDateTime.now())
                .build());

        return saved;
    }

    @Override
    public SubscriptionPlan updatePlan(String id, SubscriptionPlan updatedPlan, String adminUsername) {
        SubscriptionPlan existing = superAdminDao.getPlanById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Subscription Plan not found with ID: " + id);
        }

        if (updatedPlan.getSubscriptionName() != null) existing.setSubscriptionName(updatedPlan.getSubscriptionName());
        if (updatedPlan.getSubscriptionType() != null) existing.setSubscriptionType(updatedPlan.getSubscriptionType());
        if (updatedPlan.getAmountPerMonth() != null) existing.setAmountPerMonth(updatedPlan.getAmountPerMonth());
        if (updatedPlan.getMonth() > 0) existing.setMonth(updatedPlan.getMonth());
        if (updatedPlan.getGst() != null) existing.setGst(updatedPlan.getGst());
        if (updatedPlan.getTotalAmount() > 0) existing.setTotalAmount(updatedPlan.getTotalAmount());
        if (updatedPlan.getProof() != null) existing.setProof(updatedPlan.getProof());
        if (updatedPlan.getBranchCount() > 0) existing.setBranchCount(updatedPlan.getBranchCount());
        if (updatedPlan.getPerBranchUser() > 0) existing.setPerBranchUser(updatedPlan.getPerBranchUser());
        if (updatedPlan.getTotalUserCount() > 0) existing.setTotalUserCount(updatedPlan.getTotalUserCount());
        existing.setEmployeeCount(Math.max(0, updatedPlan.getEmployeeCount()));
        if (updatedPlan.getDescription() != null) existing.setDescription(updatedPlan.getDescription());
        if (updatedPlan.getCurrency() != null) existing.setCurrency(updatedPlan.getCurrency());
        if (updatedPlan.getDurationUnit() != null) existing.setDurationUnit(updatedPlan.getDurationUnit());
        if (updatedPlan.getDurationValue() != null) existing.setDurationValue(updatedPlan.getDurationValue());
        if (updatedPlan.getFeatures() != null) existing.setFeatures(updatedPlan.getFeatures());
        if (updatedPlan.getAllowedApiList() != null) existing.setAllowedApiList(updatedPlan.getAllowedApiList());
        if (updatedPlan.getTabId() != null) existing.setTabId(updatedPlan.getTabId());

        existing.setMultipleBranch(updatedPlan.isMultipleBranch());
        existing.setAllowMultiUserLogin(updatedPlan.isAllowMultiUserLogin());
        existing.setAllowToRepaireManagement(updatedPlan.isAllowToRepaireManagement());
        existing.setAllowToEmployeeManagement(updatedPlan.isAllowToEmployeeManagement());
        existing.setAllowToCreateCatalog(updatedPlan.isAllowToCreateCatalog());
        existing.setAllowToViewDashboard(updatedPlan.isAllowToViewDashboard());
        existing.setAllowToDownloadInvoice(updatedPlan.isAllowToDownloadInvoice());
        existing.setAllowToShareInvoiceOnWhatsApps(updatedPlan.isAllowToShareInvoiceOnWhatsApps());
        existing.setAllowToPrintBarcode(updatedPlan.isAllowToPrintBarcode());
        existing.setAllowToViewTransitionHistory(updatedPlan.isAllowToViewTransitionHistory());
        existing.setAllowLowStockAlert(updatedPlan.isAllowLowStockAlert());
        existing.setAllowToDownloadCAReport(updatedPlan.isAllowToDownloadCAReport());
        existing.setAllowToDownloadSalesReport(updatedPlan.isAllowToDownloadSalesReport());
        existing.setAllowToDownloadEntryReport(updatedPlan.isAllowToDownloadEntryReport());
        existing.setAllowToDownloadExpenseReport(updatedPlan.isAllowToDownloadExpenseReport());
        existing.setAllowToDownloadRepaireReport(updatedPlan.isAllowToDownloadRepaireReport());
        existing.setAllowToDownloadStockReport(updatedPlan.isAllowToDownloadStockReport());

        existing.setUpdatedAt(LocalDateTime.now());

        SubscriptionPlan saved = superAdminDao.savePlan(existing);

        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(adminUsername)
                .action("UPDATE_PLAN")
                .entityType("SUBSCRIPTION_PLAN")
                .entityId(String.valueOf(saved.getId()))
                .details("Updated plan: " + saved.getSubscriptionName())
                .createdAt(LocalDateTime.now())
                .build());

        return saved;
    }

    @Override
    public boolean togglePlanStatus(String id, boolean status, String adminUsername) {
        SubscriptionPlan plan = superAdminDao.getPlanById(id);
        if (plan == null) {
            throw new TaskTitleNotFound("Plan not found with ID: " + id);
        }

        plan.setStatus(status);
        plan.setUpdatedAt(LocalDateTime.now());
        superAdminDao.savePlan(plan);

        superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                .adminUsername(adminUsername)
                .action(status ? "ACTIVATE_PLAN" : "DEACTIVATE_PLAN")
                .entityType("SUBSCRIPTION_PLAN")
                .entityId(String.valueOf(id))
                .details((status ? "Activated" : "Deactivated") + " plan: " + plan.getSubscriptionName())
                .createdAt(LocalDateTime.now())
                .build());

        return true;
    }

    @Override
    public Map<String, Object> getSalesReport(String filterType, String startDateStr, String endDateStr, String search) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        LocalDateTime now = LocalDateTime.now();

        if ("today".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().atStartOfDay();
            end = LocalDate.now().atTime(LocalTime.MAX);
        } else if ("yesterday".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().minusDays(1).atStartOfDay();
            end = LocalDate.now().minusDays(1).atTime(LocalTime.MAX);
        } else if ("last7days".equalsIgnoreCase(filterType)) {
            start = now.minusDays(7);
            end = now;
        } else if ("thisMonth".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().withDayOfMonth(1).atStartOfDay();
            end = now;
        } else if ("lastMonth".equalsIgnoreCase(filterType)) {
            LocalDate firstOfLastMonth = LocalDate.now().minusMonths(1).withDayOfMonth(1);
            start = firstOfLastMonth.atStartOfDay();
            end = firstOfLastMonth.plusMonths(1).minusDays(1).atTime(LocalTime.MAX);
        } else if ("thisYear".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().withDayOfYear(1).atStartOfDay();
            end = now;
        } else if ("lastYear".equalsIgnoreCase(filterType)) {
            LocalDate firstOfLastYear = LocalDate.now().minusYears(1).withDayOfYear(1);
            start = firstOfLastYear.atStartOfDay();
            end = firstOfLastYear.plusYears(1).minusDays(1).atTime(LocalTime.MAX);
        } else if ("custom".equalsIgnoreCase(filterType) && startDateStr != null && endDateStr != null) {
            try {
                start = LocalDate.parse(startDateStr).atStartOfDay();
                end = LocalDate.parse(endDateStr).atTime(LocalTime.MAX);
            } catch (Exception e) {
                logger.warn("Invalid date format for custom range: {} - {}", startDateStr, endDateStr);
            }
        }

        List<UserSubscription> subscriptions = superAdminDao.getAllSubscriptions(search, null, start, end);
        double totalRevenue = 0.0;
        double totalDiscount = 0.0;
        long successfulCount = 0;
        long failedCount = 0;
        long pendingCount = 0;

        List<Map<String, Object>> rows = new ArrayList<>();
        for (UserSubscription sub : subscriptions) {
            totalRevenue += sub.getTotalAmount();
            double subDiscount = sub.getDiscountAmount() != null ? sub.getDiscountAmount() : 0.0;
            totalDiscount += subDiscount;
            if (sub.isStatus() || "SUCCESS".equalsIgnoreCase(sub.getPaymentStatus())) {
                successfulCount++;
            } else if ("FAILED".equalsIgnoreCase(sub.getPaymentStatus())) {
                failedCount++;
            } else {
                pendingCount++;
            }

            User owner = superAdminDao.getOwnerById(sub.getOwnerId());
            Map<String, Object> row = new HashMap<>();
            row.put("subscriptionId", sub.getId());
            row.put("ownerId", sub.getOwnerId());
            row.put("ownerName", owner != null ? owner.getName() : "Unknown");
            row.put("ownerEmail", owner != null ? cleanEmail(owner.getEmail_id()) : "-");
            row.put("ownerMobile", owner != null ? cleanMobile(owner.getMobile_no()) : "-");
            row.put("planName", sub.getSubscriptionName());
            row.put("planCode", sub.getSubscriptionCode());
            row.put("planType", sub.getSubscriptionType());
            row.put("amount", sub.getTotalAmount());
            row.put("originalAmount", sub.getOriginalAmount() != null ? sub.getOriginalAmount() : sub.getTotalAmount());
            row.put("discountAmount", subDiscount);
            row.put("couponCode", sub.getCouponCode());
            row.put("duration", sub.getSubscriptionDuration() > 0 ? sub.getSubscriptionDuration() : sub.getMonth());
            row.put("orderId", sub.getRazorpayOrderId());
            row.put("paymentId", sub.getRazorpayPaymentId());
            row.put("paymentStatus", sub.getPaymentStatus() != null ? sub.getPaymentStatus() : (sub.isStatus() ? "SUCCESS" : "PENDING"));
            row.put("subscriptionStatus", sub.isQueued() ? "QUEUED" : (sub.isActive() ? "ACTIVE" : "EXPIRED"));
            row.put("startDate", sub.getSubscriptionStartAt());
            row.put("expiryDate", sub.getSubscriptionEndAt());
            row.put("createdAt", sub.getCreatedAt());
            rows.add(row);
        }

        Map<String, Object> report = new HashMap<>();
        report.put("totalSubscriptions", subscriptions.size());
        report.put("totalRevenue", totalRevenue);
        report.put("totalDiscount", Math.round(totalDiscount * 100.0) / 100.0);
        report.put("successfulCount", successfulCount);
        report.put("failedCount", failedCount);
        report.put("pendingCount", pendingCount);
        report.put("transactions", rows);
        report.put("filterType", filterType);

        return report;
    }

    @Override
    public List<Map<String, Object>> getOwnersList(String search) {
        List<User> owners = superAdminDao.getAllOwners(search);
        List<Map<String, Object>> list = new ArrayList<>();

        for (User o : owners) {
            Map<String, Object> item = new HashMap<>();
            item.put("ownerId", o.getId());
            item.put("ownerName", o.getName());
            item.put("email", cleanEmail(o.getEmail_id()));
            item.put("mobile", cleanMobile(o.getMobile_no()));
            item.put("accountStatus", o.getStatus() == 1 ? "ACTIVE" : (o.getStatus() == 2 ? "INACTIVE" : "DELETED"));
            item.put("softwareKey", o.getSoftwareKey());
            item.put("softwareType", o.getSoftwareType());
            item.put("createdAt", o.getCreated_at());
            item.put("branchCount", o.getBranchCount());
            String defLang = (o.getDefaultLanguage() != null && !o.getDefaultLanguage().trim().isEmpty()) ? o.getDefaultLanguage().trim() : "en";
            item.put("defaultLanguage", defLang);
            item.put("defaultLanguageName", languageService.getLanguageName(defLang));
            item.put("personalLanguage", o.getPersonalLanguage());
            item.put("personalLanguageName", o.getPersonalLanguage() != null ? languageService.getLanguageName(o.getPersonalLanguage()) : null);

            // Count child users
            long ownerIdVal = o.getId() != null ? o.getId() : 0L;
            long childCount = superAdminDao.countChildUsers(ownerIdVal);
            item.put("childUsersCount", childCount);

            // Latest / Active Subscription
            List<UserSubscription> subs = superAdminDao.getSubscriptionsByOwnerId(ownerIdVal);
            UserSubscription currentSub = null;
            for (UserSubscription s : subs) {
                if (s.isActive() && s.isStatus() && !s.isQueued()) {
                    currentSub = s;
                    break;
                }
            }
            if (currentSub == null && !subs.isEmpty()) {
                currentSub = subs.get(0);
            }

            if (currentSub != null) {
                item.put("currentPlanName", currentSub.getSubscriptionName());
                item.put("subscriptionCode", currentSub.getSubscriptionCode());
                item.put("subscriptionStatus", currentSub.isQueued() ? "QUEUED" : (currentSub.isActive() ? "ACTIVE" : "EXPIRED"));
                item.put("subscriptionStartDate", currentSub.getSubscriptionStartAt());
                item.put("subscriptionExpiryDate", currentSub.getSubscriptionEndAt());
                item.put("totalAmount", currentSub.getTotalAmount());
            } else {
                item.put("currentPlanName", "None");
                item.put("subscriptionStatus", "NO_SUBSCRIPTION");
            }

            list.add(item);
        }

        return list;
    }

    @Override
    public Map<String, Object> getOwnerDetail(Long ownerId) {
        User owner = superAdminDao.getOwnerById(ownerId);
        if (owner == null) {
            throw new TaskTitleNotFound("Owner not found with ID: " + ownerId);
        }

        Map<String, Object> details = new HashMap<>();

        // 1. Owner Information
        Map<String, Object> ownerInfo = new HashMap<>();
        ownerInfo.put("ownerId", owner.getId());
        ownerInfo.put("name", owner.getName());
        ownerInfo.put("email", cleanEmail(owner.getEmail_id()));
        ownerInfo.put("mobile", cleanMobile(owner.getMobile_no()));
        ownerInfo.put("gender", owner.getGender());
        ownerInfo.put("softwareKey", owner.getSoftwareKey());
        ownerInfo.put("softwareType", owner.getSoftwareType());
        ownerInfo.put("status", owner.getStatus() == 1 ? "ACTIVE" : "INACTIVE");
        ownerInfo.put("createdAt", owner.getCreated_at());
        ownerInfo.put("branchCount", owner.getBranchCount());
        ownerInfo.put("profileLogo", owner.getProfileLogo());
        String defLang = (owner.getDefaultLanguage() != null && !owner.getDefaultLanguage().trim().isEmpty()) ? owner.getDefaultLanguage().trim() : "en";
        ownerInfo.put("defaultLanguage", defLang);
        ownerInfo.put("defaultLanguageName", languageService.getLanguageName(defLang));
        ownerInfo.put("personalLanguage", owner.getPersonalLanguage());
        ownerInfo.put("personalLanguageName", owner.getPersonalLanguage() != null ? languageService.getLanguageName(owner.getPersonalLanguage()) : null);
        details.put("owner", ownerInfo);

        // 2. Child Users
        List<User> childUsers = superAdminDao.getChildUsersByOwnerId(ownerId);
        List<Map<String, Object>> children = new ArrayList<>();
        for (User c : childUsers) {
            Map<String, Object> ch = new HashMap<>();
            ch.put("id", c.getId());
            ch.put("name", c.getName());
            ch.put("email", cleanEmail(c.getEmail_id()));
            ch.put("mobile", cleanMobile(c.getMobile_no()));
            ch.put("role", c.getRole());
            ch.put("branchCode", c.getBranchCode());
            ch.put("status", c.getStatus() == 1 ? "ACTIVE" : "INACTIVE");
            ch.put("createdAt", c.getCreated_at());
            children.add(ch);
        }
        details.put("childUsers", children);
        details.put("childUsersCount", children.size());

        // 3. Subscriptions (Current & History)
        List<UserSubscription> subs = superAdminDao.getSubscriptionsByOwnerId(ownerId);
        UserSubscription currentActive = null;
        List<Map<String, Object>> subHistory = new ArrayList<>();

        for (UserSubscription s : subs) {
            Map<String, Object> subMap = new HashMap<>();
            subMap.put("id", s.getId());
            subMap.put("planName", s.getSubscriptionName());
            subMap.put("planCode", s.getSubscriptionCode());
            subMap.put("planType", s.getSubscriptionType());
            subMap.put("amount", s.getTotalAmount());
            subMap.put("originalAmount", s.getOriginalAmount() != null ? s.getOriginalAmount() : s.getTotalAmount());
            subMap.put("discountAmount", s.getDiscountAmount() != null ? s.getDiscountAmount() : 0.0);
            subMap.put("couponCode", s.getCouponCode());
            subMap.put("amountPerMonth", s.getAmountPerMonth());
            subMap.put("duration", s.getSubscriptionDuration() > 0 ? s.getSubscriptionDuration() : s.getMonth());
            subMap.put("startDate", s.getSubscriptionStartAt());
            subMap.put("expiryDate", s.getSubscriptionEndAt());
            subMap.put("orderId", s.getRazorpayOrderId());
            subMap.put("paymentId", s.getRazorpayPaymentId());
            subMap.put("paymentStatus", s.getPaymentStatus());
            subMap.put("status", s.isQueued() ? "QUEUED" : (s.isActive() ? "ACTIVE" : "EXPIRED"));
            subMap.put("isQueued", s.isQueued());
            subMap.put("employeeCount", s.getEmployeeCount());
            subMap.put("tabId", s.getTabId());
            subMap.put("allowedApiList", s.getAllowedApiList());
            subMap.put("createdAt", s.getCreatedAt());

            if (currentActive == null && s.isActive() && s.isStatus() && !s.isQueued()) {
                currentActive = s;
                details.put("currentSubscription", subMap);
            }

            subHistory.add(subMap);
        }

        if (currentActive == null) {
            details.put("currentSubscription", null);
        }
        details.put("subscriptionHistory", subHistory);

        // 4. Branches & Language / Owner-level Subscription Configuration
        List<OfficeBranch> branches = superAdminDao.getBranchesByOwnerId(ownerId);
        List<Map<String, Object>> branchList = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        Map<String, Object> ownerActiveSub = null;
        Map<String, Object> ownerQueuedSub = null;
        Map<String, Object> ownerLatestSub = subHistory.isEmpty() ? null : subHistory.get(0);

        for (Map<String, Object> subMap : subHistory) {
            String subStatus = String.valueOf(subMap.get("status"));
            if ("ACTIVE".equalsIgnoreCase(subStatus) && ownerActiveSub == null) {
                Object expObj = subMap.get("expiryDate");
                boolean stillValid = true;
                if (expObj instanceof LocalDateTime && now.isAfter((LocalDateTime) expObj)) {
                    stillValid = false;
                }
                if (stillValid) {
                    ownerActiveSub = subMap;
                }
            } else if ("QUEUED".equalsIgnoreCase(subStatus) && ownerQueuedSub == null) {
                ownerQueuedSub = subMap;
            }
        }

        String ownerSubscriptionStatus;
        if (ownerQueuedSub != null && ownerActiveSub != null) {
            ownerSubscriptionStatus = "ACTIVE_WITH_QUEUED_RENEWAL";
        } else if (ownerQueuedSub != null) {
            ownerSubscriptionStatus = "QUEUED";
        } else if (ownerActiveSub != null) {
            ownerSubscriptionStatus = "ACTIVE";
        } else if (ownerLatestSub != null) {
            ownerSubscriptionStatus = "EXPIRED";
        } else {
            ownerSubscriptionStatus = "NO_SUBSCRIPTION";
        }

        details.put("queuedSubscription", ownerQueuedSub);
        details.put("latestSubscription", ownerLatestSub);
        details.put("subscriptionStatus", ownerSubscriptionStatus);

        for (OfficeBranch b : branches) {
            Map<String, Object> bm = new HashMap<>();
            bm.put("id", b.getId());
            bm.put("branchCode", b.getBranchCode());
            bm.put("branchName", b.getBranchName());
            bm.put("address", b.getAddress());
            bm.put("city", b.getCity());
            bm.put("state", b.getState());
            bm.put("pincode", b.getPincode());
            bm.put("status", b.isStatus());
            String bLang = (b.getLanguage() != null && !b.getLanguage().trim().isEmpty()) ? b.getLanguage().trim() : "en";
            bm.put("language", bLang);
            bm.put("languageName", languageService.getLanguageName(bLang));
            bm.put("isRtl", languageService.isRtl(bLang));
            bm.put("shopType", b.getShopType());
            bm.put("createdAt", b.getCreatedAt());

            bm.put("activeSubscription", ownerActiveSub);
            bm.put("queuedSubscription", ownerQueuedSub);
            bm.put("latestSubscription", ownerLatestSub);
            bm.put("subscriptionStatus", ownerSubscriptionStatus);

            branchList.add(bm);
        }
        details.put("branches", branchList);
        details.put("branchesCount", branchList.size());

        if (discountCouponService != null) {
            try {
                details.put("assignedCoupons", discountCouponService.getOwnerAssignedCoupons(ownerId));
            } catch (Exception e) {
                details.put("assignedCoupons", Collections.emptyList());
            }
        } else {
            details.put("assignedCoupons", Collections.emptyList());
        }

        return details;
    }

    @Override
    @Transactional
    public Map<String, Object> processBranchCashSubscription(Long ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String adminUsername, HttpServletRequest request) {
        return processBranchCashSubscription(ownerId, branchCode, subscriptionCode, cashReceiptNo, remarks, null,
                adminUsername, request);
    }

    @Override
    @Transactional
    public Map<String, Object> processBranchCashSubscription(Long ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String couponCode, String adminUsername, HttpServletRequest request) {

        User owner = superAdminDao.getOwnerById(ownerId);
        if (owner == null) {
            throw new TaskTitleNotFound("Owner not found with ID: " + ownerId);
        }

        if (subscriptionCode == null || subscriptionCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Subscription plan selection is required.");
        }

        List<OfficeBranch> ownerBranches = superAdminDao.getBranchesByOwnerId(ownerId);
        OfficeBranch targetBranch = null;
        if (branchCode != null && !branchCode.trim().isEmpty() && ownerBranches != null) {
            for (OfficeBranch b : ownerBranches) {
                if (b.getBranchCode() != null && b.getBranchCode().equalsIgnoreCase(branchCode.trim())) {
                    targetBranch = b;
                    break;
                }
            }
            if (targetBranch == null) {
                throw new TaskTitleNotFound("Branch '" + branchCode + "' not found for owner ID: " + ownerId);
            }
        } else if (ownerBranches != null && !ownerBranches.isEmpty()) {
            targetBranch = ownerBranches.get(0);
        }

        SubscriptionPlan plan = superAdminDao.getPlanByCode(subscriptionCode.trim());
        if (plan == null) {
            throw new TaskTitleNotFound("Invalid subscription plan code: " + subscriptionCode);
        }
        if (!plan.isStatus()) {
            throw new BadGatewayRequest("Selected subscription plan is inactive.");
        }

        LocalDateTime now = LocalDateTime.now();
        String canonicalBranchCode = targetBranch != null ? targetBranch.getBranchCode() : null;
        List<UserSubscription> existingSubs = superAdminDao.getSubscriptionsByOwnerId(ownerId);

        UserSubscription alreadyQueued = null;
        UserSubscription currentActive = null;

        if (existingSubs != null) {
            for (UserSubscription s : existingSubs) {
                if (s.isStatus() && (s.isQueued() || "QUEUED".equalsIgnoreCase(s.getQueueStatus()))) {
                    if (alreadyQueued == null) {
                        alreadyQueued = s;
                    }
                } else if (s.isActive() && s.isStatus() && !s.isQueued()) {
                    if (currentActive == null) {
                        currentActive = s;
                    }
                }
            }
        }

        if (alreadyQueued != null) {
            String startStr = alreadyQueued.getSubscriptionStartAt() != null
                    ? alreadyQueued.getSubscriptionStartAt().toLocalDate().toString()
                    : "next cycle";
            throw new BadGatewayRequest("Owner #" + ownerId + " already has a queued renewal ("
                    + alreadyQueued.getSubscriptionName() + ") starting on " + startStr + ".");
        }

        boolean queueNext = false;
        LocalDateTime activeEndAt = null;
        if (currentActive != null) {
            activeEndAt = currentActive.getSubscriptionEndAt();
            if (activeEndAt == null && currentActive.getSubscriptionStartAt() != null) {
                int existingMonths = currentActive.getMonth() > 0 ? currentActive.getMonth()
                        : (currentActive.getSubscriptionDuration() > 0 ? currentActive.getSubscriptionDuration() : 1);
                activeEndAt = currentActive.getSubscriptionStartAt().plusMonths(existingMonths);
            }
            if (activeEndAt != null && now.isAfter(activeEndAt)) {
                currentActive.setActive(false);
                currentActive.setStatus(false);
                currentActive.setQueueStatus("EXPIRED");
                superAdminDao.saveUserSubscription(currentActive);
                queueNext = false;
            } else {
                queueNext = true;
            }
        }

        int planMonths = plan.getMonth() > 0 ? plan.getMonth() : 1;
        LocalDateTime startAt = (queueNext && activeEndAt != null) ? activeEndAt : now;
        LocalDateTime endAt = startAt.plusMonths(planMonths);

        String shortUuid = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        String cashOrderId = "CASH-ORD-" + shortUuid;
        String cleanReceipt = cashReceiptNo != null && !cashReceiptNo.trim().isEmpty()
                ? cashReceiptNo.trim()
                : ("CASH-PAY-" + shortUuid);
        String cleanRemarks = remarks != null ? remarks.trim() : "";

        double originalAmount = plan.getTotalAmount();
        double discountAmount = 0.0;
        double finalAmount = originalAmount;
        String appliedCouponCode = null;

        if (couponCode != null && !couponCode.trim().isEmpty()) {
            if (discountCouponService == null) {
                throw new BadGatewayRequest("Coupon service is unavailable.");
            }
            Map<String, Object> calc = discountCouponService.validateAndCalculate(couponCode, ownerId, plan);
            appliedCouponCode = String.valueOf(calc.get("couponCode"));
            originalAmount = ((Number) calc.get("originalAmount")).doubleValue();
            discountAmount = ((Number) calc.get("discountAmount")).doubleValue();
            finalAmount = ((Number) calc.get("finalAmount")).doubleValue();
        }

        UserSubscription newSub = UserSubscription.builder()
                .ownerId(ownerId)
                .status(true)
                .active(!queueNext)
                .subscriptionName(plan.getSubscriptionName())
                .subscriptionCode(plan.getSubscriptionCode())
                .subscriptionType(plan.getSubscriptionType())
                .amountPerMonth(plan.getAmountPerMonth())
                .month(planMonths)
                .gst(plan.getGst())
                .totalAmount(finalAmount)
                .originalAmount(originalAmount)
                .discountAmount(discountAmount)
                .couponCode(appliedCouponCode)
                .proof(cleanRemarks.isEmpty() ? ("CASH (" + cleanReceipt + ")") : ("CASH (" + cleanReceipt + ") - " + cleanRemarks))
                .isMultipleBranch(plan.isMultipleBranch())
                .perBranchUser(plan.getPerBranchUser())
                .branchCount(plan.getBranchCount())
                .isAllowMultiUserLogin(plan.isAllowMultiUserLogin())
                .totalUserCount(plan.getTotalUserCount())
                .employeeCount(plan.getEmployeeCount())
                .createdAt(now)
                .subscriptionStartAt(startAt)
                .subscriptionEndAt(endAt)
                .subscriptionDuration(planMonths)
                .allowedApiList(plan.getAllowedApiList())
                .isAllowToRepaireManagement(plan.isAllowToRepaireManagement())
                .isAllowToEmployeeManagement(plan.isAllowToEmployeeManagement())
                .isAllowToCreateCatalog(plan.isAllowToCreateCatalog())
                .isAllowToViewDashboard(plan.isAllowToViewDashboard())
                .isAllowToDownloadInvoice(plan.isAllowToDownloadInvoice())
                .isAllowToShareInvoiceOnWhatsApps(plan.isAllowToShareInvoiceOnWhatsApps())
                .isAllowToPrintBarcode(plan.isAllowToPrintBarcode())
                .isAllowToViewTransitionHistory(plan.isAllowToViewTransitionHistory())
                .isAllowLowStockAlert(plan.isAllowLowStockAlert())
                .isAllowToDownloadCAReport(plan.isAllowToDownloadCAReport())
                .isAllowToDownloadSalesReport(plan.isAllowToDownloadSalesReport())
                .isAllowToDownloadEntryReport(plan.isAllowToDownloadEntryReport())
                .isAllowToDownloadExpenseReport(plan.isAllowToDownloadExpenseReport())
                .isAllowToDownloadRepaireReport(plan.isAllowToDownloadRepaireReport())
                .isAllowToDownloadStockReport(plan.isAllowToDownloadStockReport())
                .tabId(plan.getTabId())
                .razorpayOrderId(cashOrderId)
                .razorpayPaymentId(cleanReceipt)
                .razorpaySignature("CASH_PAYMENT")
                .paymentStatus("SUCCESS")
                .isQueued(queueNext)
                .queueStatus(queueNext ? "QUEUED" : "ACTIVE")
                .build();

        newSub = superAdminDao.saveUserSubscription(newSub);

        if (appliedCouponCode != null && discountCouponService != null) {
            try {
                discountCouponService.recordRedemption(appliedCouponCode, ownerId, canonicalBranchCode, newSub, "CASH", cleanReceipt);
            } catch (Exception e) {
                logger.warn("Could not record coupon redemption for cash subscription: {}", e.getMessage());
            }
        }

        if (subscriptionPlanService != null) {
            try {
                UserSubscriptionLog log = UserSubscriptionLog.builder()
                        .ownerId(ownerId)
                        .status(true)
                        .active(!queueNext)
                        .subscriptionName(plan.getSubscriptionName())
                        .subscriptionCode(plan.getSubscriptionCode())
                        .subscriptionType(plan.getSubscriptionType())
                        .amountPerMonth(plan.getAmountPerMonth())
                        .month(planMonths)
                        .gst(plan.getGst())
                        .totalAmount(finalAmount)
                        .originalAmount(originalAmount)
                        .discountAmount(discountAmount)
                        .couponCode(appliedCouponCode)
                        .proof(newSub.getProof())
                        .isMultipleBranch(plan.isMultipleBranch())
                        .perBranchUser(plan.getPerBranchUser())
                        .branchCount(plan.getBranchCount())
                        .isAllowMultiUserLogin(plan.isAllowMultiUserLogin())
                        .totalUserCount(plan.getTotalUserCount())
                        .employeeCount(plan.getEmployeeCount())
                        .createdAt(now)
                        .subscriptionStartAt(startAt)
                        .subscriptionDuration(planMonths)
                        .allowedApiList(plan.getAllowedApiList())
                        .isAllowToRepaireManagement(plan.isAllowToRepaireManagement())
                        .isAllowToEmployeeManagement(plan.isAllowToEmployeeManagement())
                        .isAllowToCreateCatalog(plan.isAllowToCreateCatalog())
                        .isAllowToViewDashboard(plan.isAllowToViewDashboard())
                        .isAllowToDownloadInvoice(plan.isAllowToDownloadInvoice())
                        .isAllowToShareInvoiceOnWhatsApps(plan.isAllowToShareInvoiceOnWhatsApps())
                        .isAllowToPrintBarcode(plan.isAllowToPrintBarcode())
                        .isAllowToViewTransitionHistory(plan.isAllowToViewTransitionHistory())
                        .isAllowLowStockAlert(plan.isAllowLowStockAlert())
                        .isAllowToDownloadCAReport(plan.isAllowToDownloadCAReport())
                        .isAllowToDownloadSalesReport(plan.isAllowToDownloadSalesReport())
                        .isAllowToDownloadEntryReport(plan.isAllowToDownloadEntryReport())
                        .isAllowToDownloadExpenseReport(plan.isAllowToDownloadExpenseReport())
                        .isAllowToDownloadRepaireReport(plan.isAllowToDownloadRepaireReport())
                        .isAllowToDownloadStockReport(plan.isAllowToDownloadStockReport())
                        .tabId(plan.getTabId())
                        .build();
                subscriptionPlanService.saveUserSubscriptionLogPlan(log);
            } catch (Exception e) {
                logger.warn("Could not save UserSubscriptionLog for cash subscription: {}", e.getMessage());
            }
        }

        try {
            PaymentTransaction savedTx = superAdminDao.savePaymentTransaction(PaymentTransaction.builder()
                    .ownerId(ownerId)
                    .branchCode(canonicalBranchCode)
                    .subscriptionId(newSub.getId())
                    .subscriptionCode(plan.getSubscriptionCode())
                    .subscriptionName(plan.getSubscriptionName())
                    .orderId(cashOrderId)
                    .paymentId(cleanReceipt)
                    .transactionId(cleanReceipt)
                    .paymentTimestamp(now)
                    .amount(finalAmount)
                    .originalAmount(originalAmount)
                    .discountAmount(discountAmount)
                    .couponCode(appliedCouponCode)
                    .currency("INR")
                    .status("SUCCESS")
                    .gateway("CASH")
                    .gatewayResponse(cleanRemarks.isEmpty() ? "Cash collected by SuperAdmin: " + adminUsername : cleanRemarks)
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
            if (savedTx != null && savedTx.getInvoiceNumber() != null) {
                newSub.setInvoiceNumber(savedTx.getInvoiceNumber());
                newSub.setInvoiceDate(savedTx.getInvoiceDate());
                superAdminDao.saveUserSubscription(newSub);
            }
        } catch (Exception e) {
            logger.warn("Could not save PaymentTransaction for cash subscription: {}", e.getMessage());
        }

        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action(queueNext ? "CASH_RENEWAL" : "CASH_SUBSCRIPTION")
                    .entityType("USER_SUBSCRIPTION")
                    .entityId(String.valueOf(newSub.getId()))
                    .details("Owner #" + ownerId
                            + (canonicalBranchCode != null ? (" | Branch: " + canonicalBranchCode) : "")
                            + " | Plan: "
                            + plan.getSubscriptionName() + " (" + plan.getSubscriptionCode() + ") | Cash: Rs."
                            + finalAmount
                            + (appliedCouponCode != null ? (" | Coupon: " + appliedCouponCode + " (-Rs." + discountAmount + ")") : "")
                            + " | Ref: " + cleanReceipt
                            + (cleanRemarks.isEmpty() ? "" : " | Notes: " + cleanRemarks))
                    .ipAddress(request != null ? request.getRemoteAddr() : "UNKNOWN")
                    .createdAt(now)
                    .build());
        } catch (Exception ignored) {}

        String ownerEmail = cleanEmail(owner.getEmail_id());
        if (emailService != null && ownerEmail != null && !ownerEmail.isEmpty() && !"-".equals(ownerEmail)) {
            try {
                String actionLabel = queueNext ? "Queued Renewal" : "Activated";
                String branchLine = targetBranch != null
                        ? ("<b>Primary Branch:</b> " + targetBranch.getBranchName() + " (" + canonicalBranchCode + ")<br/>")
                        : "";
                String bodyHtml = "<p>Hello <b>" + owner.getName() + "</b>,</p>"
                        + "<p>Your account subscription has been <b>" + actionLabel + "</b> via <b>Cash Payment</b>.</p>"
                        + "<p style='background:#f0fdf4;padding:12px 16px;border-radius:8px;border-left:4px solid #16a34a;'>"
                        + branchLine
                        + "<b>Plan:</b> " + plan.getSubscriptionName() + " (" + plan.getSubscriptionCode() + ")<br/>"
                        + "<b>Duration:</b> " + planMonths + " Month(s)<br/>"
                        + (appliedCouponCode != null
                            ? ("<b>Original Price:</b> Rs. " + String.format("%.2f", originalAmount) + "<br/>"
                                + "<b>Coupon Applied:</b> " + appliedCouponCode + " (-Rs. " + String.format("%.2f", discountAmount) + ")<br/>")
                            : "")
                        + "<b>Cash Paid:</b> Rs. " + String.format("%.2f", finalAmount) + "<br/>"
                        + "<b>Receipt / Payment Ref:</b> " + cleanReceipt + "<br/>"
                        + "<b>Start Date:</b> " + startAt.toLocalDate() + "<br/>"
                        + "<b>Expiry Date:</b> " + endAt.toLocalDate() + "</p>";
                emailService.sendGenericHtmlEmailAsync(
                        ownerEmail,
                        "Subscription " + actionLabel + " | QunicApp",
                        emailService.wrapBrandedEmail("Cash Subscription " + actionLabel,
                                "Owner ID: #" + ownerId, bodyHtml)
                );
            } catch (Exception e) {
                logger.warn("Could not queue cash subscription email for ownerId={}: {}", ownerId, e.getMessage());
            }
        }

        String msg = queueNext
                ? "Owner #" + ownerId + " renewal (" + plan.getSubscriptionName()
                    + ") paid via Cash and queued to start on " + startAt.toLocalDate() + "."
                : "Owner #" + ownerId + " subscribed to " + plan.getSubscriptionName()
                    + " via Cash until " + endAt.toLocalDate() + ".";

        Map<String, Object> result = new HashMap<>();
        result.put("subscriptionId", newSub.getId());
        result.put("ownerId", ownerId);
        result.put("branchCode", canonicalBranchCode);
        result.put("branchName", targetBranch != null ? targetBranch.getBranchName() : null);
        result.put("planName", plan.getSubscriptionName());
        result.put("planCode", plan.getSubscriptionCode());
        result.put("amount", finalAmount);
        result.put("originalAmount", originalAmount);
        result.put("discountAmount", discountAmount);
        result.put("couponCode", appliedCouponCode);
        result.put("orderId", cashOrderId);
        result.put("paymentId", cleanReceipt);
        result.put("gateway", "CASH");
        result.put("isQueued", queueNext);
        result.put("status", queueNext ? "QUEUED" : "ACTIVE");
        result.put("startDate", startAt);
        result.put("expiryDate", endAt);
        result.put("message", msg);
        return result;
    }

    @Override
    public List<Map<String, Object>> getAllSubscriptions(String search, String status, String filterType, String startDate, String endDate) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        LocalDateTime now = LocalDateTime.now();

        if ("daily".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().atStartOfDay();
            end = LocalDate.now().atTime(LocalTime.MAX);
        } else if ("monthly".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().withDayOfMonth(1).atStartOfDay();
            end = now;
        } else if ("yearly".equalsIgnoreCase(filterType)) {
            start = LocalDate.now().withDayOfYear(1).atStartOfDay();
            end = now;
        } else if (startDate != null && endDate != null && !startDate.isEmpty() && !endDate.isEmpty()) {
            try {
                start = LocalDate.parse(startDate).atStartOfDay();
                end = LocalDate.parse(endDate).atTime(LocalTime.MAX);
            } catch (Exception e) {}
        }

        List<UserSubscription> list = superAdminDao.getAllSubscriptions(search, status, start, end);
        List<Map<String, Object>> result = new ArrayList<>();

        for (UserSubscription s : list) {
            User owner = superAdminDao.getOwnerById(s.getOwnerId());
            Map<String, Object> map = new HashMap<>();
            map.put("id", s.getId());
            map.put("ownerId", s.getOwnerId());
            map.put("ownerName", owner != null ? owner.getName() : "Unknown");
            map.put("ownerEmail", owner != null ? cleanEmail(owner.getEmail_id()) : "-");
            map.put("planName", s.getSubscriptionName());
            map.put("planCode", s.getSubscriptionCode());
            map.put("planType", s.getSubscriptionType());
            map.put("amount", s.getTotalAmount());
            map.put("originalAmount", s.getOriginalAmount() != null ? s.getOriginalAmount() : s.getTotalAmount());
            map.put("discountAmount", s.getDiscountAmount() != null ? s.getDiscountAmount() : 0.0);
            map.put("couponCode", s.getCouponCode());
            map.put("duration", s.getSubscriptionDuration() > 0 ? s.getSubscriptionDuration() : s.getMonth());
            map.put("startDate", s.getSubscriptionStartAt());
            map.put("expiryDate", s.getSubscriptionEndAt());
            map.put("orderId", s.getRazorpayOrderId());
            map.put("paymentId", s.getRazorpayPaymentId());
            map.put("paymentStatus", s.getPaymentStatus());
            map.put("status", s.isQueued() ? "QUEUED" : (s.isActive() ? "ACTIVE" : "EXPIRED"));
            map.put("isQueued", s.isQueued());
            map.put("employeeCount", s.getEmployeeCount());
            map.put("tabId", s.getTabId());
            map.put("allowedApiList", s.getAllowedApiList());
            map.put("createdAt", s.getCreatedAt());
            result.add(map);
        }

        return result;
    }

    @Override
    public List<PaymentTransaction> getAllPayments(String search, String status, String startDate, String endDate) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        if (startDate != null && endDate != null && !startDate.isEmpty() && !endDate.isEmpty()) {
            try {
                start = LocalDate.parse(startDate).atStartOfDay();
                end = LocalDate.parse(endDate).atTime(LocalTime.MAX);
            } catch (Exception e) {}
        }
        return superAdminDao.getAllPaymentTransactions(search, status, start, end);
    }

    private double round2Money(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private String resolveStateCodeFromNameOrGstin(String stateName, String gstin) {
        String s = stateName != null ? stateName.trim().toLowerCase() : "";
        if (!s.isEmpty()) {
            if (s.equals("pb") || s.contains("punjab")) return "03";
            if (s.equals("ch") || s.contains("chandigarh")) return "04";
            if (s.equals("hr") || s.contains("haryana")) return "06";
            if (s.equals("dl") || s.contains("delhi")) return "07";
            if (s.equals("rj") || s.contains("rajasthan")) return "08";
            if (s.equals("up") || s.contains("uttar pradesh")) return "09";
            if (s.equals("br") || s.contains("bihar")) return "10";
            if (s.equals("wb") || s.contains("west bengal")) return "19";
            if (s.equals("jh") || s.contains("jharkhand")) return "20";
            if (s.equals("od") || s.equals("or") || s.contains("odisha") || s.contains("orissa")) return "21";
            if (s.equals("cg") || s.equals("ct") || s.contains("chhattisgarh") || s.contains("chattisgarh")) return "22";
            if (s.equals("mp") || s.contains("madhya pradesh")) return "23";
            if (s.equals("gj") || s.contains("gujarat")) return "24";
            if (s.equals("mh") || s.contains("maharashtra")) return "27";
            if (s.equals("ka") || s.contains("karnataka")) return "29";
            if (s.equals("kl") || s.contains("kerala")) return "32";
            if (s.equals("tn") || s.contains("tamil")) return "33";
            if (s.equals("ts") || s.equals("tg") || s.contains("telangana")) return "36";
            if (s.equals("ap") || s.contains("andhra")) return "37";
            if (s.equals("jk") || s.equals("j&k") || s.contains("jammu")) return "01";
            if (s.equals("hp") || s.contains("himachal")) return "02";
            if (s.equals("uk") || s.equals("ut") || s.contains("uttarakhand")) return "05";
            if (s.equals("as") || s.contains("assam")) return "18";
            if (s.equals("ga") || s.contains("goa")) return "30";
        }
        String g = gstin != null ? gstin.trim().toUpperCase() : "";
        if (g.length() >= 2 && Character.isDigit(g.charAt(0)) && Character.isDigit(g.charAt(1))) {
            return g.substring(0, 2);
        }
        return "";
    }

    private String resolveTransactionFinancialYear(PaymentTransaction tx) {
        if (tx.getInvoiceNumber() != null) {
            String inv = tx.getInvoiceNumber().trim().toUpperCase();
            if (inv.startsWith("RA/")) {
                String[] parts = inv.split("/");
                if (parts.length >= 2 && parts[1].matches("\\d{2}-\\d{2}")) {
                    return parts[1];
                }
            }
        }
        LocalDateTime invDate = tx.getInvoiceDate() != null
                ? tx.getInvoiceDate()
                : (tx.getPaymentTimestamp() != null ? tx.getPaymentTimestamp() : tx.getCreatedAt());
        return com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(invDate);
    }

    @Override
    public Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate) {
        return getAllInvoices(search, category, startDate, endDate, null, 0, 10, true);
    }

    @Override
    public Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate,
            int page, int size, boolean exportAll) {
        return getAllInvoices(search, category, startDate, endDate, null, page, size, exportAll);
    }

    @Override
    public Map<String, Object> getAllInvoices(String search, String category, String startDate, String endDate,
            String financialYear, int page, int size, boolean exportAll) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        if (startDate != null && endDate != null && !startDate.isEmpty() && !endDate.isEmpty()) {
            try {
                start = LocalDate.parse(startDate).atStartOfDay();
                end = LocalDate.parse(endDate).atTime(LocalTime.MAX);
            } catch (Exception ignored) {}
        }

        String currentFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now());
        String selectedFy;
        if (financialYear != null && !financialYear.trim().isEmpty()) {
            String rawFy = financialYear.trim().toUpperCase();
            if (rawFy.startsWith("FY")) {
                rawFy = rawFy.substring(2).trim();
            }
            selectedFy = rawFy.isEmpty() ? currentFy : rawFy;
        } else if (start != null && end != null) {
            selectedFy = "ALL";
        } else {
            selectedFy = currentFy;
        }

        List<PaymentTransaction> paidTxs = superAdminDao.getAllPaymentTransactions(null, "SUCCESS", start, end);
        Map<Long, User> ownerCache = new HashMap<>();
        Map<String, OfficeBranch> branchCache = new HashMap<>();
        Map<Long, OnlineOrder> orderCache = new HashMap<>();
        Map<Long, Map<String, UserSubscription>> subByOwnerCache = new HashMap<>();

        String cleanCategory = (category != null && !category.trim().isEmpty() && !"ALL".equalsIgnoreCase(category.trim()))
                ? category.trim()
                : null;
        String cleanSearch = (search != null && !search.trim().isEmpty()) ? search.trim().toLowerCase() : null;

        Set<String> availableFySet = new HashSet<>();
        availableFySet.add(currentFy);

        List<Map<String, Object>> invoices = new ArrayList<>();
        double totalTaxable = 0.0;
        double totalCgst = 0.0;
        double totalSgst = 0.0;
        double totalIgst = 0.0;
        double totalGst = 0.0;
        double totalDiscount = 0.0;
        double totalPayable = 0.0;

        for (PaymentTransaction tx : paidTxs) {
            if (tx.getInvoiceNumber() == null || tx.getInvoiceNumber().trim().isEmpty()) {
                continue;
            }

            String txFy = resolveTransactionFinancialYear(tx);
            availableFySet.add(txFy);
            if (!"ALL".equalsIgnoreCase(selectedFy) && !selectedFy.equalsIgnoreCase(txFy)) {
                continue;
            }

            String categoryType;
            if (tx.getOnlineOrderId() != null || (tx.getOnlineOrderNumber() != null && !tx.getOnlineOrderNumber().trim().isEmpty())) {
                categoryType = "Online Order";
            } else if (tx.getSubscriptionCode() != null && tx.getSubscriptionCode().toUpperCase().startsWith("QOFF-")) {
                categoryType = "Custom Service Offer";
            } else {
                categoryType = "Subscription Plan";
            }

            if (cleanCategory != null && !categoryType.equalsIgnoreCase(cleanCategory)) {
                continue;
            }

            User owner = null;
            if (tx.getOwnerId() != null && tx.getOwnerId() > 0L) {
                owner = ownerCache.computeIfAbsent(tx.getOwnerId(), id -> superAdminDao.getOwnerById(id));
            }

            OfficeBranch branch = null;
            if (tx.getBranchCode() != null && !tx.getBranchCode().trim().isEmpty()) {
                String bcKey = tx.getBranchCode().trim().toUpperCase();
                if (!branchCache.containsKey(bcKey)) {
                    branchCache.put(bcKey, superAdminDao.getBranchByCode(tx.getBranchCode().trim()));
                }
                branch = branchCache.get(bcKey);
            } else if (tx.getOwnerId() != null && tx.getOwnerId() > 0L) {
                String ownerKey = "__OWNER__" + tx.getOwnerId();
                if (!branchCache.containsKey(ownerKey)) {
                    List<OfficeBranch> ownerBranches = superAdminDao.getBranchesByOwnerId(tx.getOwnerId());
                    branchCache.put(ownerKey, (ownerBranches != null && !ownerBranches.isEmpty()) ? ownerBranches.get(0) : null);
                }
                branch = branchCache.get(ownerKey);
            }

            OnlineOrder onlineOrder = null;
            if (tx.getOnlineOrderId() != null && onlineOrderDao != null) {
                onlineOrder = orderCache.computeIfAbsent(tx.getOnlineOrderId(), id -> {
                    try {
                        return onlineOrderDao.findOrderById(id);
                    } catch (Exception e) {
                        return null;
                    }
                });
            }

            UserSubscription linkedSub = null;
            if (tx.getSubscriptionId() != null && !tx.getSubscriptionId().isBlank() && tx.getOwnerId() != null && tx.getOwnerId() > 0L) {
                Map<String, UserSubscription> ownerSubs = subByOwnerCache.computeIfAbsent(tx.getOwnerId(), id -> {
                    Map<String, UserSubscription> m = new HashMap<>();
                    List<UserSubscription> list = superAdminDao.getSubscriptionsByOwnerId(id);
                    if (list != null) {
                        for (UserSubscription us : list) {
                            m.put(us.getId(), us);
                        }
                    }
                    return m;
                });
                linkedSub = ownerSubs.get(tx.getSubscriptionId());
            }

            String ownerName = owner != null && owner.getName() != null ? owner.getName()
                    : (onlineOrder != null && onlineOrder.getCustomerName() != null ? onlineOrder.getCustomerName() : "-");
            String ownerEmail = owner != null ? cleanEmail(owner.getEmail_id())
                    : (onlineOrder != null && onlineOrder.getEmail() != null ? onlineOrder.getEmail() : "");
            String ownerMobile = owner != null ? cleanMobile(owner.getMobile_no())
                    : (onlineOrder != null && onlineOrder.getMobile() != null ? onlineOrder.getMobile() : "");

            String shopName = "-";
            if (branch != null && branch.getBranchName() != null && !branch.getBranchName().trim().isEmpty()) {
                shopName = branch.getBranchName().trim();
            } else if (onlineOrder != null && onlineOrder.getCompanyName() != null && !onlineOrder.getCompanyName().trim().isEmpty()) {
                shopName = onlineOrder.getCompanyName().trim();
            } else if (!"-".equals(ownerName)) {
                shopName = ownerName;
            }

            String custAddress = branch != null && branch.getAddress() != null ? branch.getAddress()
                    : (onlineOrder != null && onlineOrder.getAddress() != null ? onlineOrder.getAddress() : "");
            String custCity = branch != null && branch.getCity() != null ? branch.getCity()
                    : (onlineOrder != null && onlineOrder.getCity() != null ? onlineOrder.getCity() : "");
            String custState = branch != null && branch.getState() != null && !branch.getState().trim().isEmpty()
                    ? branch.getState().trim()
                    : (onlineOrder != null && onlineOrder.getState() != null && !onlineOrder.getState().trim().isEmpty()
                            ? onlineOrder.getState().trim()
                            : "Punjab");
            String custPincode = branch != null && branch.getPincode() != null ? branch.getPincode()
                    : (onlineOrder != null && onlineOrder.getPincode() != null ? onlineOrder.getPincode() : "");
            String rawCustGstin = branch != null && branch.getGstNumber() != null ? branch.getGstNumber().trim()
                    : (onlineOrder != null && onlineOrder.getGstNumber() != null ? onlineOrder.getGstNumber().trim() : "");
            String customerGstin = rawCustGstin.isEmpty() ? "Unregistered" : rawCustGstin;

            String custStateCode = resolveStateCodeFromNameOrGstin(custState, rawCustGstin);
            if (custStateCode.isEmpty() && "Punjab".equalsIgnoreCase(custState)) {
                custStateCode = "03";
            }
            String placeOfSupply = !custStateCode.isEmpty() ? (custState + " (" + custStateCode + ")") : custState;
            boolean isIntraState = "03".equals(custStateCode) || ("cust".isEmpty() ? false : "punjab".equalsIgnoreCase(custState));

            double payableAmount = round2Money(tx.getAmount() != null ? tx.getAmount() : 0.0);
            double origAmount = round2Money(tx.getOriginalAmount() != null && tx.getOriginalAmount() > 0 ? tx.getOriginalAmount() : payableAmount);
            double discAmount = round2Money(tx.getDiscountAmount() != null ? tx.getDiscountAmount() : 0.0);
            double gstRate = 18.0;

            double taxableValue = 0.0;
            double gstAmount = 0.0;
            if (payableAmount > 0) {
                if (onlineOrder != null && onlineOrder.getTax() != null && onlineOrder.getTotalAmount() != null
                        && Math.abs(onlineOrder.getTotalAmount() - payableAmount) <= 1.0) {
                    gstAmount = round2Money(onlineOrder.getTax());
                    taxableValue = round2Money(payableAmount - gstAmount);
                } else {
                    taxableValue = round2Money(payableAmount / 1.18);
                    gstAmount = round2Money(payableAmount - taxableValue);
                }
            }

            double cgstAmount = isIntraState ? round2Money(gstAmount / 2.0) : 0.0;
            double sgstAmount = isIntraState ? round2Money(gstAmount - cgstAmount) : 0.0;
            double igstAmount = isIntraState ? 0.0 : gstAmount;
            String taxType = isIntraState ? "CGST 9% + SGST 9%" : "IGST 18%";

            String itemCode = tx.getSubscriptionCode() != null && !tx.getSubscriptionCode().trim().isEmpty()
                    ? tx.getSubscriptionCode().trim()
                    : (tx.getOnlineOrderNumber() != null ? tx.getOnlineOrderNumber().trim() : "-");
            int durationMonths = 0;
            double amountPerMonth = 0.0;
            if (linkedSub != null) {
                durationMonths = linkedSub.getSubscriptionDuration() > 0 ? linkedSub.getSubscriptionDuration() : linkedSub.getMonth();
                amountPerMonth = linkedSub.getAmountPerMonth() != null ? linkedSub.getAmountPerMonth() : 0.0;
            }

            if (cleanSearch != null) {
                String haystack = String.join(" ",
                        safeStr(tx.getInvoiceNumber()),
                        safeStr(shopName),
                        safeStr(tx.getBranchCode()),
                        safeStr(ownerName),
                        safeStr(categoryType),
                        safeStr(tx.getSubscriptionName()),
                        safeStr(itemCode),
                        safeStr(customerGstin),
                        safeStr(tx.getPaymentId()),
                        safeStr(tx.getOrderId())
                ).toLowerCase();
                if (!haystack.contains(cleanSearch)) {
                    continue;
                }
            }

            Map<String, Object> row = new HashMap<>();
            row.put("id", tx.getId());
            row.put("invoiceNo", tx.getInvoiceNumber());
            row.put("financialYear", txFy);
            row.put("invoiceDate", tx.getInvoiceDate() != null ? tx.getInvoiceDate() : (tx.getPaymentTimestamp() != null ? tx.getPaymentTimestamp() : tx.getCreatedAt()));
            row.put("shopName", shopName);
            row.put("branchCode", tx.getBranchCode() != null ? tx.getBranchCode() : "-");
            row.put("ownerId", tx.getOwnerId());
            row.put("ownerName", ownerName);
            row.put("ownerEmail", ownerEmail);
            row.put("ownerMobile", ownerMobile);
            row.put("customerAddress", custAddress);
            row.put("customerCity", custCity);
            row.put("customerState", custState);
            row.put("customerStateCode", custStateCode);
            row.put("customerPincode", custPincode);
            row.put("customerGstin", customerGstin);
            row.put("placeOfSupply", placeOfSupply);
            row.put("categoryType", categoryType);
            row.put("itemTitle", tx.getSubscriptionName() != null ? tx.getSubscriptionName() : categoryType);
            row.put("itemCode", itemCode);
            row.put("hsnSac", "998314");
            row.put("durationMonths", durationMonths);
            row.put("amountPerMonth", amountPerMonth);
            row.put("originalAmount", origAmount);
            row.put("discountAmount", discAmount);
            row.put("couponCode", tx.getCouponCode() != null ? tx.getCouponCode() : "");
            row.put("taxableValue", taxableValue);
            row.put("gstRate", gstRate);
            row.put("isIntraState", isIntraState);
            row.put("taxType", taxType);
            row.put("cgstAmount", cgstAmount);
            row.put("sgstAmount", sgstAmount);
            row.put("igstAmount", igstAmount);
            row.put("gstAmount", gstAmount);
            row.put("payableAmount", payableAmount);
            row.put("gateway", tx.getGateway() != null ? tx.getGateway() : "RAZORPAY");
            row.put("paymentRef", tx.getPaymentId() != null ? tx.getPaymentId() : "-");
            row.put("orderRef", tx.getOrderId() != null ? tx.getOrderId() : "-");
            row.put("status", "PAID");

            invoices.add(row);

            totalTaxable = round2Money(totalTaxable + taxableValue);
            totalCgst = round2Money(totalCgst + cgstAmount);
            totalSgst = round2Money(totalSgst + sgstAmount);
            totalIgst = round2Money(totalIgst + igstAmount);
            totalGst = round2Money(totalGst + gstAmount);
            totalDiscount = round2Money(totalDiscount + discAmount);
            totalPayable = round2Money(totalPayable + payableAmount);
        }

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalInvoices", invoices.size());
        summary.put("totalTaxableValue", totalTaxable);
        summary.put("totalCgst", totalCgst);
        summary.put("totalSgst", totalSgst);
        summary.put("totalIgst", totalIgst);
        summary.put("totalGst", totalGst);
        summary.put("totalDiscount", totalDiscount);
        summary.put("totalPayableAmount", totalPayable);

        SuperAdmin admin = null;
        try {
            admin = superAdminDao.findByUsername("superadmin");
        } catch (Exception ignored) {}

        Map<String, Object> supplier = new HashMap<>();
        supplier.put("legalName", "Rigel Automation");
        supplier.put("brandLine", "QunicApp - a product of Rigel Automation");
        supplier.put("gstin", resolveGstin(admin));
        supplier.put("address", "Sahibzada Ajit Singh Nagar, Mohali, Punjab - 160055, India");
        supplier.put("state", "Punjab");
        supplier.put("stateCode", "03");
        supplier.put("email", admin != null && admin.getEmail() != null && !admin.getEmail().trim().isEmpty()
                ? admin.getEmail().trim()
                : "superadmin@qunicapp.com");
        supplier.put("phone", "+91 98729 04782");

        int totalElements = invoices.size();
        List<Map<String, Object>> pageRows;
        Map<String, Object> pagination = new HashMap<>();

        if (exportAll) {
            pageRows = invoices;
            pagination.put("page", 0);
            pagination.put("size", totalElements > 0 ? totalElements : 10);
            pagination.put("totalElements", totalElements);
            pagination.put("totalPages", totalElements > 0 ? 1 : 0);
            pagination.put("hasNext", false);
            pagination.put("hasPrevious", false);
            pagination.put("from", totalElements > 0 ? 1 : 0);
            pagination.put("to", totalElements);
        } else {
            int safeSize = Math.max(1, Math.min(size > 0 ? size : 10, 100));
            int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeSize);
            int safePage = Math.max(0, page);
            if (totalPages > 0 && safePage >= totalPages) {
                safePage = totalPages - 1;
            }
            int fromIndex = Math.min(safePage * safeSize, totalElements);
            int toIndex = Math.min(fromIndex + safeSize, totalElements);
            pageRows = new ArrayList<>(invoices.subList(fromIndex, toIndex));

            pagination.put("page", safePage);
            pagination.put("size", safeSize);
            pagination.put("totalElements", totalElements);
            pagination.put("totalPages", totalPages);
            pagination.put("hasNext", (safePage + 1) < totalPages);
            pagination.put("hasPrevious", safePage > 0);
            pagination.put("from", totalElements == 0 ? 0 : (fromIndex + 1));
            pagination.put("to", toIndex);
        }

        List<String> availableFinancialYears = new ArrayList<>(availableFySet);
        availableFinancialYears.sort(java.util.Comparator.reverseOrder());

        Map<String, Object> result = new HashMap<>();
        result.put("invoices", pageRows);
        result.put("pagination", pagination);
        result.put("summary", summary);
        result.put("supplier", supplier);
        result.put("currentFinancialYear", currentFy);
        result.put("selectedFinancialYear", selectedFy);
        result.put("availableFinancialYears", availableFinancialYears);
        try {
            Map<String, Object> seqInfo = superAdminDao.getInvoiceSequenceInfo();
            if (seqInfo != null) {
                result.put("invoiceSequence", seqInfo);
            }
        } catch (Exception ignored) {}
        return result;
    }

    @Override
    public Map<String, Object> getInvoiceSequenceInfo() {
        return superAdminDao.getInvoiceSequenceInfo();
    }

    @Override
    public Map<String, Object> updateInvoiceSequence(String lastInvoiceOrNumber, String adminUsername) {
        if (lastInvoiceOrNumber == null || lastInvoiceOrNumber.trim().isEmpty()) {
            throw new BadGatewayRequest("Last invoice number or sequence number is required.");
        }
        String raw = lastInvoiceOrNumber.trim().toUpperCase();
        String currentFy = com.rigel.user.daoimpl.SuperAdminDaoImpl.resolveFinancialYear(LocalDateTime.now());
        long parsedSeq;

        if (raw.startsWith("RA/")) {
            java.util.regex.Matcher m = java.util.regex.Pattern
                    .compile("^RA/(\\d{2}-\\d{2})/(\\d{1,7})$")
                    .matcher(raw);
            if (!m.matches()) {
                throw new BadGatewayRequest("Invalid invoice format. Use RA/" + currentFy + "/00001 or enter the sequence digits (e.g. 100).");
            }
            if (!currentFy.equals(m.group(1))) {
                throw new BadGatewayRequest("Financial year in invoice number (" + m.group(1)
                        + ") must match current financial year (" + currentFy + ").");
            }
            parsedSeq = Long.parseLong(m.group(2));
        } else {
            if (!raw.matches("^\\d{1,7}$")) {
                throw new BadGatewayRequest("Invalid sequence number. Enter digits (e.g. 100) or full format RA/" + currentFy + "/00100.");
            }
            parsedSeq = Long.parseLong(raw);
        }

        Map<String, Object> updated = superAdminDao.updateInvoiceSequence(parsedSeq);

        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action("UPDATE_INVOICE_SEQUENCE")
                    .entityType("INVOICE_SEQUENCE")
                    .entityId(String.valueOf(updated.get("financialYear")))
                    .details("Updated last invoice number to " + updated.get("lastInvoiceNo")
                            + " (next: " + updated.get("nextInvoiceNo") + ")")
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception ignored) {}

        return updated;
    }

    private String safeStr(String val) {
        return val != null ? val : "";
    }

    @Override
    public List<SuperAdminAuditLog> getAuditLogs(int limit) {
        return superAdminDao.getAuditLogs(limit);
    }

    @Scheduled(fixedRate = 3600000) // Every hour
    @Transactional
    @Override
    public void processSubscriptionLifecycle() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Mark expired active subscriptions
        List<UserSubscription> expired = superAdminDao.getExpiredActiveSubscriptions(now);
        for (UserSubscription s : expired) {
            s.setActive(false);
            s.setStatus(false);
            s.setQueueStatus("EXPIRED");
            superAdminDao.saveUserSubscription(s);
            logger.info("Marked subscription id={} as expired for ownerId={}", s.getId(), s.getOwnerId());
        }

        // 2. Activate queued subscriptions whose start time has arrived
        List<UserSubscription> toActivate = superAdminDao.getQueuedSubscriptionsToActivate(now);
        for (UserSubscription q : toActivate) {
            q.setQueued(false);
            q.setActive(true);
            q.setStatus(true);
            q.setQueueStatus("ACTIVE");
            superAdminDao.saveUserSubscription(q);
            logger.info("Activated queued subscription id={} for ownerId={}", q.getId(), q.getOwnerId());
        }
    }

    @Override
    public Map<String, Object> processRazorpayWebhook(String payload, String signature) {
        Map<String, Object> response = new HashMap<>();

        if (payload == null || payload.trim().isEmpty()) {
            response.put("status", "BAD_REQUEST");
            response.put("message", "Empty payload");
            return response;
        }

        boolean verified = razorpayService.verifyWebhookSignature(payload, signature);
        if (!verified) {
            logger.warn("Razorpay Webhook signature verification failed!");
            response.put("status", "UNAUTHORIZED");
            response.put("message", "Invalid webhook signature");
            return response;
        }

        try {
            JSONObject json = new JSONObject(payload);
            String event = json.optString("event");
            String eventId = json.optString("event_id", "evt_" + System.currentTimeMillis());

            // Check duplicate / idempotent
            PaymentWebhookEvent existing = superAdminDao.findWebhookEventById(eventId);
            if (existing != null) {
                logger.info("Duplicate Razorpay webhook event received: {}. Skipping.", eventId);
                response.put("status", "OK");
                response.put("message", "Event already processed");
                return response;
            }

            JSONObject payloadObj = json.optJSONObject("payload");
            JSONObject paymentObj = payloadObj != null ? payloadObj.optJSONObject("payment") : null;
            JSONObject entity = paymentObj != null ? paymentObj.optJSONObject("entity") : null;

            String paymentId = entity != null ? entity.optString("id") : null;
            String orderId = entity != null ? entity.optString("order_id") : null;

            // Save webhook event
            PaymentWebhookEvent webhookEvent = PaymentWebhookEvent.builder()
                    .eventId(eventId)
                    .eventType(event)
                    .orderId(orderId)
                    .paymentId(paymentId)
                    .payload(payload)
                    .status("PROCESSED")
                    .createdAt(LocalDateTime.now())
                    .build();
            superAdminDao.saveWebhookEvent(webhookEvent);

            // Handle payment.captured or order.paid
            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                if (orderId != null) {
                    PaymentTransaction tx = superAdminDao.findPaymentTransactionByOrderId(orderId);
                    if (tx != null) {
                        tx.setStatus("SUCCESS");
                        if (paymentId != null) tx.setPaymentId(paymentId);
                        tx.setGatewayResponse("Webhook confirmed success: " + event);
                        superAdminDao.savePaymentTransaction(tx);
                    }
                }
            } else if ("payment.failed".equals(event)) {
                if (orderId != null) {
                    PaymentTransaction tx = superAdminDao.findPaymentTransactionByOrderId(orderId);
                    if (tx != null) {
                        tx.setStatus("FAILED");
                        if (paymentId != null) tx.setPaymentId(paymentId);
                        tx.setGatewayResponse("Webhook reported failure: " + event);
                        superAdminDao.savePaymentTransaction(tx);
                    }
                }
            }

            response.put("status", "OK");
            response.put("message", "Webhook processed successfully");
            return response;
        } catch (Exception e) {
            logger.error("Error processing Razorpay webhook: {}", e.getMessage(), e);
            response.put("status", "ERROR");
            response.put("message", e.getMessage());
            return response;
        }
    }

    private String cleanEmail(String email) {
        if (email != null && email.contains("|")) {
            return email.split("\\|", 2)[0];
        }
        return email != null ? email : "-";
    }

    private String cleanMobile(String mobile) {
        if (mobile != null && mobile.contains("|")) {
            return mobile.split("\\|", 2)[0];
        }
        return mobile != null ? mobile : "-";
    }
}
