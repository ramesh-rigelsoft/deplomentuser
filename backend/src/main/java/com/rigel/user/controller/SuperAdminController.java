package com.rigel.user.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CustomPaymentOffer;
import com.rigel.user.model.DiscountCoupon;
import com.rigel.user.model.LanguageMaster;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.security.CaptchaService;
import com.rigel.user.security.JwtConfig;
import com.rigel.user.security.JwtTokenUtil;
import com.rigel.user.security.SingleSessionService;
import com.rigel.user.security.TokenBlacklistService;
import org.springframework.security.core.context.SecurityContextHolder;
import com.rigel.user.service.ICustomPaymentOfferService;
import com.rigel.user.service.IDiscountCouponService;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.ISuperAdminService;
import com.rigel.user.serviceimpl.PageService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/superadmin")
@CrossOrigin(originPatterns = {"*"}, allowedHeaders = "*", allowCredentials = "true")
public class SuperAdminController {

    @Autowired
    private ISuperAdminService superAdminService;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private JwtConfig jwtConfig;

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Autowired
    private ILanguageService languageService;

    @Autowired
    private IDiscountCouponService discountCouponService;

    @Autowired
    private ICustomPaymentOfferService customPaymentOfferService;

    @Autowired(required = false)
    private CaptchaService captchaService;

    @Autowired
    private PageService pageService;

    @Autowired(required = false)
    private TokenBlacklistService tokenBlacklistService;

    @Autowired(required = false)
    private SingleSessionService singleSessionService;

    /**
     * Helper to validate super admin authentication from Bearer token
     */
    private String authenticateSuperAdmin(HttpServletRequest request) {
        String authHeader = request.getHeader(jwtConfig.getHeader());
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new BadGatewayRequest("Missing or invalid Authorization header.");
        }
        String token = authHeader.substring(7).trim();
        if (tokenBlacklistService != null && tokenBlacklistService.isBlacklisted(token)) {
            throw new BadGatewayRequest("Token has been invalidated. Please login again.");
        }
        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(jwtConfig.getKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
            String username = claims.getSubject();
            SuperAdmin admin = superAdminDao.findByUsername(username);
            if (admin == null) {
                admin = superAdminDao.findByEmail(username);
            }
            if (admin == null || admin.getStatus() != 1) {
                throw new BadGatewayRequest("Unauthorized: Not a valid active Super Admin.");
            }
            if (singleSessionService != null
                    && !singleSessionService.isActiveSessionValid(SingleSessionService.Scope.SUPERADMIN, admin.getUsername(), token)) {
                throw new BadGatewayRequest("Session expired or invalid. Please login again.");
            }
            return admin.getUsername();
        } catch (Exception e) {
            throw new BadGatewayRequest("Invalid or expired Super Admin token.");
        }
    }

    // ========================================================
    // 1. AUTHENTICATION
    // ========================================================

    @GetMapping("/auth/captcha")
    public ResponseEntity<Map<String, Object>> generateCaptcha() {
        CaptchaService service = captchaService != null ? captchaService : new CaptchaService();
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Captcha generated successfully.");
        response.put("data", service.generateCaptcha());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> credentials, HttpServletRequest request) {
        if (captchaService != null) {
            captchaService.verifyCaptcha(credentials.get("captchaId"), credentials.get("captchaText"));
        }
        String username = credentials.get("username");
        String password = credentials.get("password");

        Map<String, Object> authData = superAdminService.login(username, password, request);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Super Admin logged in successfully.");
        response.put("data", authData);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpServletRequest request) {
        String adminUser = "anonymous";
        boolean tokenInvalidated = false;

        String authHeader = request.getHeader(jwtConfig.getHeader());
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            if (!token.isEmpty()) {
                try {
                    Claims claims = Jwts.parserBuilder()
                            .setSigningKey(jwtConfig.getKey())
                            .build()
                            .parseClaimsJws(token)
                            .getBody();
                    String username = claims.getSubject();
                    SuperAdmin admin = superAdminDao.findByUsername(username);
                    if (admin == null) {
                        admin = superAdminDao.findByEmail(username);
                    }
                    if (admin != null) {
                        adminUser = admin.getUsername();
                    }
                    long expMillis = claims.getExpiration() != null
                            ? claims.getExpiration().getTime()
                            : (System.currentTimeMillis() + 86_400_000L);
                    if (tokenBlacklistService != null) {
                        tokenBlacklistService.blacklistToken(token, expMillis);
                        tokenInvalidated = true;
                    }
                    if (singleSessionService != null) {
                        singleSessionService.clearSessionIfMatching(SingleSessionService.Scope.SUPERADMIN, adminUser, token);
                    }
                    superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                            .adminUsername(adminUser)
                            .action("LOGOUT")
                            .entityType("AUTH")
                            .details("Super Admin logged out (token invalidated)")
                            .ipAddress(request.getRemoteAddr())
                            .build());
                } catch (Exception ignored) {}
            }
        }

        SecurityContextHolder.clearContext();

        Map<String, Object> data = new HashMap<>();
        data.put("tokenInvalidated", tokenInvalidated);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Logged out successfully.");
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/auth/profile")
    public ResponseEntity<Map<String, Object>> getProfile(HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        Map<String, Object> profile = superAdminService.getProfile(adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", profile);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/auth/gstin")
    public ResponseEntity<Map<String, Object>> updateGstin(
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        String gstin = body != null ? body.get("gstin") : null;
        Map<String, Object> result = superAdminService.updateGstin(adminUser, gstin);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "GSTIN updated successfully.");
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 2. DASHBOARD
    // ========================================================

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard(
            @RequestParam(required = false) String filterType,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> stats = superAdminService.getDashboardStats(filterType, startDate, endDate);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", stats);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 3. SUBSCRIPTION PLANS MANAGEMENT
    // ========================================================

    @GetMapping("/pages")
    public ResponseEntity<Map<String, Object>> getAllPages(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", pageService.getAllPages());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/plans")
    public ResponseEntity<Map<String, Object>> getPlans(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean status,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        List<SubscriptionPlan> plans = superAdminService.getAllPlans(search, status);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", plans);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/plans/{id}")
    public ResponseEntity<Map<String, Object>> getPlanById(@PathVariable String id, HttpServletRequest request) {
        authenticateSuperAdmin(request);
        SubscriptionPlan plan = superAdminService.getPlanById(id);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", plan);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/plans")
    public ResponseEntity<Map<String, Object>> createPlan(@RequestBody SubscriptionPlan plan, HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        SubscriptionPlan created = superAdminService.createPlan(plan, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Subscription plan created successfully.");
        response.put("data", created);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/plans/{id}")
    public ResponseEntity<Map<String, Object>> updatePlan(
            @PathVariable String id,
            @RequestBody SubscriptionPlan plan,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        SubscriptionPlan updated = superAdminService.updatePlan(id, plan, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Subscription plan updated successfully.");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/plans/{id}/status")
    public ResponseEntity<Map<String, Object>> togglePlanStatus(
            @PathVariable String id,
            @RequestBody Map<String, Boolean> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        boolean status = body.getOrDefault("status", false);
        superAdminService.togglePlanStatus(id, status, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Plan status changed to " + (status ? "ACTIVE" : "INACTIVE"));
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 4. SALES REPORTS & ANALYTICS
    // ========================================================

    @GetMapping("/reports/sales")
    public ResponseEntity<Map<String, Object>> getSalesReport(
            @RequestParam(required = false, defaultValue = "thisMonth") String filterType,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String search,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> report = superAdminService.getSalesReport(filterType, startDate, endDate, search);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", report);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 5. OWNERS & CHILD USERS
    // ========================================================

    @GetMapping("/owners")
    public ResponseEntity<Map<String, Object>> getOwners(
            @RequestParam(required = false) String search,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        List<Map<String, Object>> owners = superAdminService.getOwnersList(search);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", owners);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/owners/{id}")
    public ResponseEntity<Map<String, Object>> getOwnerDetail(
            @PathVariable Long id,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> detail = superAdminService.getOwnerDetail(id);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", detail);
        return ResponseEntity.ok(response);
    }

    @PostMapping({"/owners/{id}/cash-subscription", "/owners/{id}/branches/{branchCode}/cash-subscription"})
    public ResponseEntity<Map<String, Object>> processBranchCashSubscription(
            @PathVariable Long id,
            @PathVariable(required = false) String branchCode,
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        String subscriptionCode = body != null && body.get("subscriptionCode") != null
                ? String.valueOf(body.get("subscriptionCode"))
                : null;
        String cashReceiptNo = body != null && body.get("cashReceiptNo") != null
                ? String.valueOf(body.get("cashReceiptNo"))
                : null;
        String remarks = body != null && body.get("remarks") != null
                ? String.valueOf(body.get("remarks"))
                : null;
        String couponCode = body != null && body.get("couponCode") != null
                ? String.valueOf(body.get("couponCode"))
                : null;

        Map<String, Object> result = superAdminService.processBranchCashSubscription(
                id, branchCode, subscriptionCode, cashReceiptNo, remarks, couponCode, adminUser, request);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", result.get("message"));
        response.put("data", result);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // ========================================================
    // 6. SUBSCRIPTIONS
    // ========================================================

    @GetMapping("/subscriptions")
    public ResponseEntity<Map<String, Object>> getSubscriptions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String filterType,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        List<Map<String, Object>> list = superAdminService.getAllSubscriptions(search, status, filterType, startDate, endDate);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", list);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 7. PAYMENTS
    // ========================================================

    @GetMapping("/payments")
    public ResponseEntity<Map<String, Object>> getPayments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        List<PaymentTransaction> list = superAdminService.getAllPayments(search, status, startDate, endDate);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", list);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/invoices")
    public ResponseEntity<Map<String, Object>> getAllInvoices(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String financialYear,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "10") int size,
            @RequestParam(required = false, defaultValue = "false") boolean exportAll,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> result = superAdminService.getAllInvoices(
                search, category, startDate, endDate, financialYear, page, size, exportAll);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/invoices/sequence")
    public ResponseEntity<Map<String, Object>> getInvoiceSequence(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        Map<String, Object> seqInfo = superAdminService.getInvoiceSequenceInfo();

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", seqInfo);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/invoices/sequence")
    public ResponseEntity<Map<String, Object>> updateInvoiceSequence(
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        String raw = body != null && body.get("lastInvoiceNo") != null
                ? String.valueOf(body.get("lastInvoiceNo"))
                : (body != null && body.get("lastSeq") != null ? String.valueOf(body.get("lastSeq")) : null);

        Map<String, Object> updated = superAdminService.updateInvoiceSequence(raw, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Last invoice number updated. Next invoice will be " + updated.get("nextInvoiceNo") + ".");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 8. AUDIT LOGS
    // ========================================================

    @GetMapping("/audit-logs")
    public ResponseEntity<Map<String, Object>> getAuditLogs(
            @RequestParam(required = false, defaultValue = "50") int limit,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        List<SuperAdminAuditLog> logs = superAdminService.getAuditLogs(limit);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", logs);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 9. MULTILINGUAL & LANGUAGE MANAGEMENT
    // ========================================================

    @GetMapping("/languages")
    public ResponseEntity<Map<String, Object>> getAllLanguages(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        List<LanguageMaster> languages = languageService.getAllLanguages();

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", languages);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/languages/{code}/status")
    public ResponseEntity<Map<String, Object>> toggleLanguageStatus(
            @PathVariable String code,
            @RequestBody Map<String, Boolean> body,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        boolean active = body.getOrDefault("active", true);
        LanguageMaster updated = languageService.toggleLanguageStatus(code, active);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Language " + updated.getLanguageName() + " status changed to " + (active ? "ACTIVE" : "INACTIVE"));
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/owners/{id}/language")
    public ResponseEntity<Map<String, Object>> updateOwnerDefaultLanguage(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        String language = body.get("language");
        if (language == null || language.trim().isEmpty()) {
            throw new BadGatewayRequest("Language is required.");
        }

        User owner = languageService.updateOwnerDefaultLanguage(id, language.trim());

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Owner default language updated to " + languageService.getLanguageName(owner.getDefaultLanguage()));
        Map<String, Object> data = new HashMap<>();
        data.put("ownerId", owner.getId());
        data.put("defaultLanguage", owner.getDefaultLanguage());
        data.put("defaultLanguageName", languageService.getLanguageName(owner.getDefaultLanguage()));
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/branches/{branchCode}/language")
    public ResponseEntity<Map<String, Object>> updateBranchLanguage(
            @PathVariable String branchCode,
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        String language = body.get("language");
        if (language == null || language.trim().isEmpty()) {
            throw new BadGatewayRequest("Language is required.");
        }

        OfficeBranch branch = languageService.updateBranchLanguage(branchCode, language.trim());

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Branch language updated to " + languageService.getLanguageName(branch.getLanguage()));
        Map<String, Object> data = new HashMap<>();
        data.put("branchCode", branch.getBranchCode());
        data.put("branchName", branch.getBranchName());
        data.put("language", branch.getLanguage());
        data.put("languageName", languageService.getLanguageName(branch.getLanguage()));
        data.put("isRtl", languageService.isRtl(branch.getLanguage()));
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/branches")
    public ResponseEntity<Map<String, Object>> getAllBranches(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        List<OfficeBranch> branches = superAdminDao.getAllBranches();
        List<Map<String, Object>> list = new java.util.ArrayList<>();
        Map<Long, String> ownerNames = new HashMap<>();

        for (OfficeBranch b : branches) {
            Map<String, Object> bm = new HashMap<>();
            bm.put("id", b.getId());
            bm.put("branchCode", b.getBranchCode());
            bm.put("branchName", b.getBranchName());
            bm.put("ownerId", b.getOwnerId());
            if (b.getOwnerId() != null && !ownerNames.containsKey(b.getOwnerId())) {
                User o = superAdminDao.getOwnerById(b.getOwnerId());
                ownerNames.put(b.getOwnerId(), o != null ? o.getName() : "Unknown");
            }
            bm.put("ownerName", b.getOwnerId() != null ? ownerNames.get(b.getOwnerId()) : "Unknown");
            bm.put("city", b.getCity());
            bm.put("state", b.getState());
            bm.put("status", b.isStatus());
            String bLang = (b.getLanguage() != null && !b.getLanguage().trim().isEmpty()) ? b.getLanguage().trim() : "en";
            bm.put("language", bLang);
            bm.put("languageName", languageService.getLanguageName(bLang));
            bm.put("isRtl", languageService.isRtl(bLang));
            bm.put("createdAt", b.getCreatedAt());
            list.add(bm);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", list);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 10. DISCOUNT COUPONS MANAGEMENT & USER ASSIGNMENT
    // ========================================================

    @GetMapping("/coupons")
    public ResponseEntity<Map<String, Object>> getCoupons(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String assignmentMode,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> data = discountCouponService.getAllCouponsWithStats(search, active, assignmentMode);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/coupons/{id}")
    public ResponseEntity<Map<String, Object>> getCouponDetail(@PathVariable String id, HttpServletRequest request) {
        authenticateSuperAdmin(request);
        Map<String, Object> detail = discountCouponService.getCouponDetail(id);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", detail);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/coupons")
    public ResponseEntity<Map<String, Object>> createCoupon(
            @RequestBody Map<String, Object> payload,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        DiscountCoupon created = discountCouponService.createCoupon(payload, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Discount coupon '" + created.getCode() + "' created successfully.");
        response.put("data", created);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/coupons/{id}")
    public ResponseEntity<Map<String, Object>> updateCoupon(
            @PathVariable String id,
            @RequestBody Map<String, Object> payload,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        DiscountCoupon updated = discountCouponService.updateCoupon(id, payload, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Discount coupon '" + updated.getCode() + "' updated successfully.");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/coupons/{id}/status")
    public ResponseEntity<Map<String, Object>> toggleCouponStatus(
            @PathVariable String id,
            @RequestBody Map<String, Boolean> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        boolean active = body != null && Boolean.TRUE.equals(body.get("active"));
        DiscountCoupon updated = discountCouponService.toggleCouponStatus(id, active, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Coupon '" + updated.getCode() + "' marked as " + (active ? "ACTIVE" : "INACTIVE"));
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/coupons/{id}")
    public ResponseEntity<Map<String, Object>> deleteCoupon(@PathVariable String id, HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        discountCouponService.deleteCoupon(id, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Discount coupon deleted successfully.");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/coupons/{id}/assignments")
    public ResponseEntity<Map<String, Object>> getCouponAssignments(@PathVariable String id, HttpServletRequest request) {
        authenticateSuperAdmin(request);
        List<Map<String, Object>> list = discountCouponService.getCouponAssignments(id);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", list);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/coupons/{id}/assignments")
    public ResponseEntity<Map<String, Object>> assignCouponToOwners(
            @PathVariable String id,
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        List<Long> ownerIds = new java.util.ArrayList<>();
        if (body != null && body.get("ownerIds") instanceof List<?>) {
            for (Object item : (List<?>) body.get("ownerIds")) {
                if (item instanceof Number) {
                    ownerIds.add(((Number) item).longValue());
                } else if (item != null) {
                    try {
                        ownerIds.add(Long.parseLong(String.valueOf(item).trim()));
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        String remarks = body != null && body.get("remarks") != null ? String.valueOf(body.get("remarks")) : null;
        boolean sendEmail = body != null && Boolean.TRUE.equals(body.get("sendEmail"));

        Map<String, Object> result = discountCouponService.assignCouponToOwners(id, ownerIds, remarks, sendEmail, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Coupon assigned to " + result.get("assignedCount") + " owner(s) successfully.");
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/coupons/{id}/assignments/{ownerId}")
    public ResponseEntity<Map<String, Object>> revokeCouponAssignment(
            @PathVariable String id,
            @PathVariable Long ownerId,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        discountCouponService.revokeAssignment(id, ownerId, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Coupon assignment revoked successfully.");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/coupons/{id}/redemptions")
    public ResponseEntity<Map<String, Object>> getCouponRedemptions(@PathVariable String id, HttpServletRequest request) {
        authenticateSuperAdmin(request);
        List<Map<String, Object>> list = discountCouponService.getCouponRedemptions(id);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", list);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/coupons/validate")
    public ResponseEntity<Map<String, Object>> validateCouponForOwner(
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        if (body == null || body.get("ownerId") == null || body.get("subscriptionCode") == null || body.get("couponCode") == null) {
            throw new BadGatewayRequest("ownerId, subscriptionCode, and couponCode are required.");
        }
        Long ownerId = Long.parseLong(String.valueOf(body.get("ownerId")).trim());
        String subCode = String.valueOf(body.get("subscriptionCode")).trim();
        String couponCode = String.valueOf(body.get("couponCode")).trim();

        SubscriptionPlan plan = superAdminDao.getPlanByCode(subCode);
        if (plan == null) {
            throw new BadGatewayRequest("Invalid subscription plan code: " + subCode);
        }

        Map<String, Object> calc = discountCouponService.validateAndCalculate(couponCode, ownerId, plan);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", calc.get("message"));
        response.put("data", calc);
        return ResponseEntity.ok(response);
    }

    // ========================================================
    // 11. CUSTOM SERVICE OFFERS & PAYMENT REQUESTS
    // ========================================================

    @GetMapping("/custom-offers")
    public ResponseEntity<Map<String, Object>> getCustomOffers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long ownerId,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> data = customPaymentOfferService.getAllOffersWithStats(search, status, ownerId);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/custom-offers")
    public ResponseEntity<Map<String, Object>> createCustomOffers(
            @RequestBody Map<String, Object> payload,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        Map<String, Object> result = customPaymentOfferService.createOffersForOwners(payload, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Custom offer sent to " + result.get("createdCount") + " owner(s) successfully.");
        response.put("data", result);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/custom-offers/{id}")
    public ResponseEntity<Map<String, Object>> updateCustomOffer(
            @PathVariable String id,
            @RequestBody Map<String, Object> payload,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        CustomPaymentOffer updated = customPaymentOfferService.updateOffer(id, payload, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Offer '" + updated.getOfferCode() + "' updated successfully.");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/custom-offers/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelCustomOffer(
            @PathVariable String id,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        CustomPaymentOffer cancelled = customPaymentOfferService.cancelOffer(id, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Offer '" + cancelled.getOfferCode() + "' cancelled.");
        response.put("data", cancelled);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/custom-offers/{id}")
    public ResponseEntity<Map<String, Object>> deleteCustomOffer(
            @PathVariable String id,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        customPaymentOfferService.deleteOffer(id, adminUser);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Custom offer deleted successfully.");
        return ResponseEntity.ok(response);
    }
}
