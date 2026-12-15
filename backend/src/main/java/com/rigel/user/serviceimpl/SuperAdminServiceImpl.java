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

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.PaymentWebhookEvent;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.UserSubscriptionLog;
import com.rigel.user.security.JwtTokenUtil;
import com.rigel.user.security.JwtUser;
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
                admin.getId(),
                admin.getUsername(),
                admin.getPassword(),
                authorities,
                admin.getStatus(),
                admin.getCreatedAt() != null ? new Date(admin.getCreatedAt().getTime()) : new Date()
        );

        String token = jwtTokenUtil.generateToken(jwtUser, request);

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
            totalChildUsers += superAdminDao.countChildUsers(o.getId());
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
    public SubscriptionPlan getPlanById(int id) {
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
    public SubscriptionPlan updatePlan(int id, SubscriptionPlan updatedPlan, String adminUsername) {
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
        if (updatedPlan.getUserCount() > 0) existing.setUserCount(updatedPlan.getUserCount());
        if (updatedPlan.getBranchCount() > 0) existing.setBranchCount(updatedPlan.getBranchCount());
        if (updatedPlan.getSUKCount() > 0) existing.setSUKCount(updatedPlan.getSUKCount());
        if (updatedPlan.getDescription() != null) existing.setDescription(updatedPlan.getDescription());
        if (updatedPlan.getCurrency() != null) existing.setCurrency(updatedPlan.getCurrency());
        if (updatedPlan.getDurationUnit() != null) existing.setDurationUnit(updatedPlan.getDurationUnit());
        if (updatedPlan.getFeatures() != null) existing.setFeatures(updatedPlan.getFeatures());
        if (updatedPlan.getPermissions() != null) existing.setPermissions(updatedPlan.getPermissions());

        existing.setMultipleBranch(updatedPlan.isMultipleBranch());
        existing.setMultipleUser(updatedPlan.isMultipleUser());
        existing.setRepaireAllow(updatedPlan.isRepaireAllow());
        existing.setSalesAllow(updatedPlan.isSalesAllow());
        existing.setEmployeeAllow(updatedPlan.isEmployeeAllow());
        existing.setReplaceItem(updatedPlan.isReplaceItem());
        existing.setReturnItem(updatedPlan.isReturnItem());
        existing.setDownloadInvoice(updatedPlan.isDownloadInvoice());
        existing.setIsfilterInventory(updatedPlan.isIsfilterInventory());
        existing.setIsfilterSales(updatedPlan.isIsfilterSales());
        existing.setDownloadExcelSales(updatedPlan.isDownloadExcelSales());
        existing.setDownloadExcelEntryItem(updatedPlan.isDownloadExcelEntryItem());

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
    public boolean togglePlanStatus(int id, boolean status, String adminUsername) {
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
            long childCount = superAdminDao.countChildUsers(o.getId());
            item.put("childUsersCount", childCount);

            // Latest / Active Subscription
            List<UserSubscription> subs = superAdminDao.getSubscriptionsByOwnerId(o.getId());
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
    public Map<String, Object> getOwnerDetail(int ownerId) {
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
            subMap.put("branchCode", s.getBranchCode());
            subMap.put("startDate", s.getSubscriptionStartAt());
            subMap.put("expiryDate", s.getSubscriptionEndAt());
            subMap.put("orderId", s.getRazorpayOrderId());
            subMap.put("paymentId", s.getRazorpayPaymentId());
            subMap.put("paymentStatus", s.getPaymentStatus());
            subMap.put("status", s.isQueued() ? "QUEUED" : (s.isActive() ? "ACTIVE" : "EXPIRED"));
            subMap.put("isQueued", s.isQueued());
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

        // 4. Branches & Language / Subscription Configuration
        List<OfficeBranch> branches = superAdminDao.getBranchesByOwnerId(ownerId);
        List<Map<String, Object>> branchList = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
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

            Map<String, Object> branchActiveSub = null;
            Map<String, Object> branchQueuedSub = null;
            Map<String, Object> branchLatestSub = null;

            for (Map<String, Object> subMap : subHistory) {
                Object subBranchObj = subMap.get("branchCode");
                String subBranch = subBranchObj != null ? String.valueOf(subBranchObj) : "";
                if (!subBranch.equalsIgnoreCase(b.getBranchCode())) {
                    continue;
                }
                if (branchLatestSub == null) {
                    branchLatestSub = subMap;
                }
                String subStatus = String.valueOf(subMap.get("status"));
                if ("ACTIVE".equalsIgnoreCase(subStatus) && branchActiveSub == null) {
                    Object expObj = subMap.get("expiryDate");
                    boolean stillValid = true;
                    if (expObj instanceof LocalDateTime && now.isAfter((LocalDateTime) expObj)) {
                        stillValid = false;
                    }
                    if (stillValid) {
                        branchActiveSub = subMap;
                    }
                } else if ("QUEUED".equalsIgnoreCase(subStatus) && branchQueuedSub == null) {
                    branchQueuedSub = subMap;
                }
            }

            bm.put("activeSubscription", branchActiveSub);
            bm.put("queuedSubscription", branchQueuedSub);
            bm.put("latestSubscription", branchLatestSub);
            if (branchQueuedSub != null && branchActiveSub != null) {
                bm.put("subscriptionStatus", "ACTIVE_WITH_QUEUED_RENEWAL");
            } else if (branchQueuedSub != null) {
                bm.put("subscriptionStatus", "QUEUED");
            } else if (branchActiveSub != null) {
                bm.put("subscriptionStatus", "ACTIVE");
            } else if (branchLatestSub != null) {
                bm.put("subscriptionStatus", "EXPIRED");
            } else {
                bm.put("subscriptionStatus", "NO_SUBSCRIPTION");
            }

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
    public Map<String, Object> processBranchCashSubscription(int ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String adminUsername, HttpServletRequest request) {
        return processBranchCashSubscription(ownerId, branchCode, subscriptionCode, cashReceiptNo, remarks, null,
                adminUsername, request);
    }

    @Override
    @Transactional
    public Map<String, Object> processBranchCashSubscription(int ownerId, String branchCode, String subscriptionCode,
            String cashReceiptNo, String remarks, String couponCode, String adminUsername, HttpServletRequest request) {

        User owner = superAdminDao.getOwnerById(ownerId);
        if (owner == null) {
            throw new TaskTitleNotFound("Owner not found with ID: " + ownerId);
        }

        if (branchCode == null || branchCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Branch code is required.");
        }
        if (subscriptionCode == null || subscriptionCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Subscription plan selection is required.");
        }

        List<OfficeBranch> ownerBranches = superAdminDao.getBranchesByOwnerId(ownerId);
        OfficeBranch targetBranch = null;
        if (ownerBranches != null) {
            for (OfficeBranch b : ownerBranches) {
                if (b.getBranchCode() != null && b.getBranchCode().equalsIgnoreCase(branchCode.trim())) {
                    targetBranch = b;
                    break;
                }
            }
        }
        if (targetBranch == null) {
            throw new TaskTitleNotFound("Branch '" + branchCode + "' not found for owner ID: " + ownerId);
        }

        SubscriptionPlan plan = superAdminDao.getPlanByCode(subscriptionCode.trim());
        if (plan == null) {
            throw new TaskTitleNotFound("Invalid subscription plan code: " + subscriptionCode);
        }
        if (!plan.isStatus()) {
            throw new BadGatewayRequest("Selected subscription plan is inactive.");
        }

        LocalDateTime now = LocalDateTime.now();
        String canonicalBranchCode = targetBranch.getBranchCode();
        List<UserSubscription> existingSubs = superAdminDao.getSubscriptionsByOwnerId(ownerId);

        UserSubscription alreadyQueued = null;
        UserSubscription currentActive = null;

        if (existingSubs != null) {
            for (UserSubscription s : existingSubs) {
                if (s.getBranchCode() == null || !s.getBranchCode().equalsIgnoreCase(canonicalBranchCode)) {
                    continue;
                }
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
            throw new BadGatewayRequest("Branch '" + canonicalBranchCode + "' already has a queued renewal ("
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
                .branchCode(canonicalBranchCode)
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
                .isMultipleUser(plan.isMultipleUser())
                .userCount(plan.getUserCount())
                .createdAt(now)
                .subscriptionStartAt(startAt)
                .subscriptionEndAt(endAt)
                .subscriptionDuration(planMonths)
                .permissions(plan.getPermissions())
                .isRepaireAllow(plan.isRepaireAllow())
                .isSalesAllow(plan.isSalesAllow())
                .isEmployeeAllow(plan.isEmployeeAllow())
                .perDayRepaireCount(plan.getPerDayRepaireCount())
                .perDayMobileSmartDevicesSalesCount(plan.getPerDayMobileSmartDevicesSalesCount())
                .perDayComputerLaptopSalesCount(plan.getPerDayComputerLaptopSalesCount())
                .perDayNormalTypeSalesCount(plan.getPerDayNormalTypeSalesCount())
                .isReplaceItem(plan.isReplaceItem())
                .isReturnItem(plan.isReturnItem())
                .isDownloadInvoice(plan.isDownloadInvoice())
                .isfilterInventory(plan.isIsfilterInventory())
                .isfilterSales(plan.isIsfilterSales())
                .isDownloadExcelSales(plan.isDownloadExcelSales())
                .isDownloadExcelEntryItem(plan.isDownloadExcelEntryItem())
                .SUKCount(plan.getSUKCount())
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
                        .branchCode(canonicalBranchCode)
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
                        .isMultipleUser(plan.isMultipleUser())
                        .userCount(plan.getUserCount())
                        .createdAt(now)
                        .subscriptionStartAt(startAt)
                        .subscriptionDuration(planMonths)
                        .permissions(plan.getPermissions())
                        .isRepaireAllow(plan.isRepaireAllow())
                        .isSalesAllow(plan.isSalesAllow())
                        .isEmployeeAllow(plan.isEmployeeAllow())
                        .isReplaceItem(plan.isReplaceItem())
                        .isReturnItem(plan.isReturnItem())
                        .isDownloadInvoice(plan.isDownloadInvoice())
                        .isfilterInventory(plan.isIsfilterInventory())
                        .isfilterSales(plan.isIsfilterSales())
                        .isDownloadExcelSales(plan.isDownloadExcelSales())
                        .isDownloadExcelEntryItem(plan.isDownloadExcelEntryItem())
                        .SUKCount(plan.getSUKCount())
                        .build();
                subscriptionPlanService.saveUserSubscriptionLogPlan(log);
            } catch (Exception e) {
                logger.warn("Could not save UserSubscriptionLog for cash subscription: {}", e.getMessage());
            }
        }

        try {
            superAdminDao.savePaymentTransaction(PaymentTransaction.builder()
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
        } catch (Exception e) {
            logger.warn("Could not save PaymentTransaction for cash subscription: {}", e.getMessage());
        }

        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action(queueNext ? "CASH_BRANCH_RENEWAL" : "CASH_BRANCH_SUBSCRIPTION")
                    .entityType("USER_SUBSCRIPTION")
                    .entityId(String.valueOf(newSub.getId()))
                    .details("Owner #" + ownerId + " | Branch: " + canonicalBranchCode + " | Plan: "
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
                String bodyHtml = "<p>Hello <b>" + owner.getName() + "</b>,</p>"
                        + "<p>Your branch subscription has been <b>" + actionLabel + "</b> via <b>Cash Payment</b>.</p>"
                        + "<p style='background:#f0fdf4;padding:12px 16px;border-radius:8px;border-left:4px solid #16a34a;'>"
                        + "<b>Branch:</b> " + targetBranch.getBranchName() + " (" + canonicalBranchCode + ")<br/>"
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
                        "Branch Subscription " + actionLabel + " (" + canonicalBranchCode + ") | QunicApp",
                        emailService.wrapBrandedEmail("Branch Cash Subscription " + actionLabel,
                                "Branch Code: " + canonicalBranchCode, bodyHtml)
                );
            } catch (Exception e) {
                logger.warn("Could not queue cash subscription email for ownerId={}: {}", ownerId, e.getMessage());
            }
        }

        String msg = queueNext
                ? "Branch '" + canonicalBranchCode + "' renewal (" + plan.getSubscriptionName()
                    + ") paid via Cash and queued to start on " + startAt.toLocalDate() + "."
                : "Branch '" + canonicalBranchCode + "' subscribed to " + plan.getSubscriptionName()
                    + " via Cash until " + endAt.toLocalDate() + ".";

        Map<String, Object> result = new HashMap<>();
        result.put("subscriptionId", newSub.getId());
        result.put("ownerId", ownerId);
        result.put("branchCode", canonicalBranchCode);
        result.put("branchName", targetBranch.getBranchName());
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
            map.put("branchCode", s.getBranchCode());
            map.put("startDate", s.getSubscriptionStartAt());
            map.put("expiryDate", s.getSubscriptionEndAt());
            map.put("orderId", s.getRazorpayOrderId());
            map.put("paymentId", s.getRazorpayPaymentId());
            map.put("paymentStatus", s.getPaymentStatus());
            map.put("status", s.isQueued() ? "QUEUED" : (s.isActive() ? "ACTIVE" : "EXPIRED"));
            map.put("isQueued", s.isQueued());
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

    @Override
    public List<SuperAdminAuditLog> getAuditLogs(int limit) {
        return superAdminDao.getAuditLogs(limit);
    }

    @Scheduled(fixedRate = 3600000) // Every hour
    @Override
    public void processSubscriptionLifecycle() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Mark expired active subscriptions
        List<UserSubscription> expired = superAdminDao.getExpiredActiveSubscriptions(now);
        for (UserSubscription s : expired) {
            s.setActive(false);
            s.setStatus(false);
            s.setQueueStatus("EXPIRED");
            // Check if there is a queued subscription for this owner & branch
            logger.info("Marked subscription id={} as expired for ownerId={}", s.getId(), s.getOwnerId());
        }

        // 2. Activate queued subscriptions whose start time has arrived
        List<UserSubscription> toActivate = superAdminDao.getQueuedSubscriptionsToActivate(now);
        for (UserSubscription q : toActivate) {
            q.setQueued(false);
            q.setActive(true);
            q.setStatus(true);
            q.setQueueStatus("ACTIVE");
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
