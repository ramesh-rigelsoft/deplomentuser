package com.rigel.user.serviceimpl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.IDiscountCouponDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.CouponRedemptionLog;
import com.rigel.user.model.CouponUserAssignment;
import com.rigel.user.model.DiscountCoupon;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.service.IDiscountCouponService;

import jakarta.transaction.Transactional;

@Service
public class DiscountCouponServiceImpl implements IDiscountCouponService {

    private static final Logger logger = LoggerFactory.getLogger(DiscountCouponServiceImpl.class);

    @Autowired
    private IDiscountCouponDao couponDao;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired(required = false)
    private EmailService emailService;

    @Override
    public Map<String, Object> getAllCouponsWithStats(String search, Boolean active, String assignmentMode) {
        List<DiscountCoupon> list = couponDao.getAllCoupons(search, active, assignmentMode);
        LocalDateTime now = LocalDateTime.now();

        List<Map<String, Object>> enriched = new ArrayList<>();
        for (DiscountCoupon c : list) {
            enriched.add(toCouponMap(c, now));
        }

        Map<String, Object> result = new HashMap<>();
        result.put("coupons", enriched);
        result.put("stats", couponDao.getCouponSummaryStats());
        return result;
    }

    @Override
    public Map<String, Object> getCouponDetail(String id) {
        DiscountCoupon coupon = couponDao.findById(id);
        if (coupon == null) {
            throw new TaskTitleNotFound("Discount coupon not found with ID: " + id);
        }
        Map<String, Object> detail = toCouponMap(coupon, LocalDateTime.now());
        detail.put("assignments", getCouponAssignments(id));
        detail.put("redemptions", getCouponRedemptions(id));
        return detail;
    }

    @Override
    @Transactional
    public DiscountCoupon createCoupon(Map<String, Object> payload, String adminUsername) {
        if (payload == null) {
            throw new BadGatewayRequest("Coupon details are required.");
        }

        String rawCode = getString(payload, "code");
        if (rawCode == null || rawCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Coupon code is required.");
        }
        String normalizedCode = rawCode.trim().toUpperCase().replaceAll("\\s+", "");
        if (!normalizedCode.matches("^[A-Z0-9_-]{3,50}$")) {
            throw new BadGatewayRequest("Coupon code must be 3-50 characters using letters, numbers, '-' or '_'.");
        }

        if (couponDao.findByCode(normalizedCode) != null) {
            throw new TaskTitleException("Coupon code '" + normalizedCode + "' already exists.");
        }

        String discountType = getString(payload, "discountType");
        if (discountType == null || discountType.trim().isEmpty()) {
            discountType = "PERCENTAGE";
        }
        discountType = discountType.trim().toUpperCase();
        if (!"PERCENTAGE".equals(discountType) && !"FIXED".equals(discountType)) {
            throw new BadGatewayRequest("Discount type must be PERCENTAGE or FIXED.");
        }

        Double discountValue = getDouble(payload, "discountValue");
        if (discountValue == null || discountValue <= 0) {
            throw new BadGatewayRequest("Discount value must be greater than 0.");
        }
        if ("PERCENTAGE".equals(discountType) && discountValue > 100.0) {
            throw new BadGatewayRequest("Percentage discount cannot exceed 100%.");
        }

        Double maxDiscountAmount = getDouble(payload, "maxDiscountAmount");
        if (maxDiscountAmount != null && maxDiscountAmount <= 0) {
            maxDiscountAmount = null;
        }
        Double minOrderAmount = getDouble(payload, "minOrderAmount");
        if (minOrderAmount == null || minOrderAmount < 0) {
            minOrderAmount = 0.0;
        }

        String assignmentMode = getString(payload, "assignmentMode");
        if (assignmentMode == null || assignmentMode.trim().isEmpty()) {
            assignmentMode = "ALL";
        } else {
            assignmentMode = assignmentMode.trim().toUpperCase();
        }
        if (!"ALL".equals(assignmentMode) && !"ASSIGNED".equals(assignmentMode)) {
            throw new BadGatewayRequest("Assignment mode must be ALL or ASSIGNED.");
        }

        LocalDateTime validFrom = parseDateTime(getString(payload, "validFrom"), false);
        LocalDateTime validUntil = parseDateTime(getString(payload, "validUntil"), true);
        if (validFrom != null && validUntil != null && validUntil.isBefore(validFrom)) {
            throw new BadGatewayRequest("Valid Until date cannot be before Valid From date.");
        }

        Integer maxTotalUses = getInteger(payload, "maxTotalUses");
        if (maxTotalUses != null && maxTotalUses <= 0) {
            maxTotalUses = null;
        }
        Integer maxUsesPerUser = getInteger(payload, "maxUsesPerUser");
        if (maxUsesPerUser == null) {
            maxUsesPerUser = 1;
        } else if (maxUsesPerUser <= 0) {
            maxUsesPerUser = 0; // 0 means unlimited per user
        }

        Boolean active = getBoolean(payload, "active");
        LocalDateTime now = LocalDateTime.now();

        DiscountCoupon coupon = DiscountCoupon.builder()
                .code(normalizedCode)
                .title(trimOrNull(getString(payload, "title")))
                .description(trimOrNull(getString(payload, "description")))
                .discountType(discountType)
                .discountValue(round2(discountValue))
                .maxDiscountAmount(maxDiscountAmount != null ? round2(maxDiscountAmount) : null)
                .minOrderAmount(round2(minOrderAmount))
                .applicablePlanCodes(normalizePlanCodes(payload.get("applicablePlanCodes")))
                .assignmentMode(assignmentMode)
                .maxTotalUses(maxTotalUses)
                .maxUsesPerUser(maxUsesPerUser)
                .usedCount(0)
                .validFrom(validFrom)
                .validUntil(validUntil)
                .active(active != null ? active : true)
                .createdBy(adminUsername)
                .createdAt(now)
                .updatedAt(now)
                .build();

        DiscountCoupon saved = couponDao.saveCoupon(coupon);
        saveAudit(adminUsername, "CREATE_COUPON", String.valueOf(saved.getId()),
                "Created coupon " + saved.getCode() + " (" + saved.getDiscountType() + " " + saved.getDiscountValue() + ")");
        return saved;
    }

    @Override
    @Transactional
    public DiscountCoupon updateCoupon(String id, Map<String, Object> payload, String adminUsername) {
        DiscountCoupon existing = couponDao.findById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Discount coupon not found with ID: " + id);
        }
        if (payload == null) {
            throw new BadGatewayRequest("Update payload is required.");
        }

        String rawCode = getString(payload, "code");
        if (rawCode != null && !rawCode.trim().isEmpty()) {
            String normalizedCode = rawCode.trim().toUpperCase().replaceAll("\\s+", "");
            if (!normalizedCode.equals(existing.getCode())) {
                if (existing.getUsedCount() > 0) {
                    throw new BadGatewayRequest("Cannot rename coupon code after it has been redeemed.");
                }
                if (!normalizedCode.matches("^[A-Z0-9_-]{3,50}$")) {
                    throw new BadGatewayRequest("Coupon code must be 3-50 characters using letters, numbers, '-' or '_'.");
                }
                if (couponDao.findByCode(normalizedCode) != null) {
                    throw new TaskTitleException("Coupon code '" + normalizedCode + "' already exists.");
                }
                existing.setCode(normalizedCode);
            }
        }

        if (payload.containsKey("title")) {
            existing.setTitle(trimOrNull(getString(payload, "title")));
        }
        if (payload.containsKey("description")) {
            existing.setDescription(trimOrNull(getString(payload, "description")));
        }

        if (payload.containsKey("discountType")) {
            String dt = getString(payload, "discountType");
            if (dt != null) {
                dt = dt.trim().toUpperCase();
                if (!"PERCENTAGE".equals(dt) && !"FIXED".equals(dt)) {
                    throw new BadGatewayRequest("Discount type must be PERCENTAGE or FIXED.");
                }
                existing.setDiscountType(dt);
            }
        }

        if (payload.containsKey("discountValue")) {
            Double dv = getDouble(payload, "discountValue");
            if (dv == null || dv <= 0) {
                throw new BadGatewayRequest("Discount value must be greater than 0.");
            }
            if ("PERCENTAGE".equals(existing.getDiscountType()) && dv > 100.0) {
                throw new BadGatewayRequest("Percentage discount cannot exceed 100%.");
            }
            existing.setDiscountValue(round2(dv));
        } else if ("PERCENTAGE".equals(existing.getDiscountType()) && existing.getDiscountValue() != null
                && existing.getDiscountValue() > 100.0) {
            throw new BadGatewayRequest("Percentage discount cannot exceed 100%.");
        }

        if (payload.containsKey("maxDiscountAmount")) {
            Double maxD = getDouble(payload, "maxDiscountAmount");
            existing.setMaxDiscountAmount(maxD != null && maxD > 0 ? round2(maxD) : null);
        }
        if (payload.containsKey("minOrderAmount")) {
            Double minO = getDouble(payload, "minOrderAmount");
            existing.setMinOrderAmount(minO != null && minO >= 0 ? round2(minO) : 0.0);
        }
        if (payload.containsKey("applicablePlanCodes")) {
            existing.setApplicablePlanCodes(normalizePlanCodes(payload.get("applicablePlanCodes")));
        }
        if (payload.containsKey("assignmentMode")) {
            String mode = getString(payload, "assignmentMode");
            if (mode != null && !mode.trim().isEmpty()) {
                mode = mode.trim().toUpperCase();
                if (!"ALL".equals(mode) && !"ASSIGNED".equals(mode)) {
                    throw new BadGatewayRequest("Assignment mode must be ALL or ASSIGNED.");
                }
                existing.setAssignmentMode(mode);
            }
        }
        if (payload.containsKey("maxTotalUses")) {
            Integer maxT = getInteger(payload, "maxTotalUses");
            existing.setMaxTotalUses(maxT != null && maxT > 0 ? maxT : null);
        }
        if (payload.containsKey("maxUsesPerUser")) {
            Integer maxU = getInteger(payload, "maxUsesPerUser");
            existing.setMaxUsesPerUser(maxU != null && maxU > 0 ? maxU : 0);
        }
        if (payload.containsKey("validFrom")) {
            existing.setValidFrom(parseDateTime(getString(payload, "validFrom"), false));
        }
        if (payload.containsKey("validUntil")) {
            existing.setValidUntil(parseDateTime(getString(payload, "validUntil"), true));
        }
        if (existing.getValidFrom() != null && existing.getValidUntil() != null
                && existing.getValidUntil().isBefore(existing.getValidFrom())) {
            throw new BadGatewayRequest("Valid Until date cannot be before Valid From date.");
        }
        if (payload.containsKey("active")) {
            Boolean active = getBoolean(payload, "active");
            if (active != null) {
                existing.setActive(active);
            }
        }

        existing.setUpdatedAt(LocalDateTime.now());
        DiscountCoupon saved = couponDao.saveCoupon(existing);

        saveAudit(adminUsername, "UPDATE_COUPON", String.valueOf(saved.getId()),
                "Updated coupon " + saved.getCode());
        return saved;
    }

    @Override
    @Transactional
    public DiscountCoupon toggleCouponStatus(String id, boolean active, String adminUsername) {
        DiscountCoupon coupon = couponDao.findById(id);
        if (coupon == null) {
            throw new TaskTitleNotFound("Discount coupon not found with ID: " + id);
        }
        coupon.setActive(active);
        coupon.setUpdatedAt(LocalDateTime.now());
        DiscountCoupon saved = couponDao.saveCoupon(coupon);
        saveAudit(adminUsername, active ? "ACTIVATE_COUPON" : "DEACTIVATE_COUPON", String.valueOf(id),
                (active ? "Activated" : "Deactivated") + " coupon " + coupon.getCode());
        return saved;
    }

    @Override
    @Transactional
    public void deleteCoupon(String id, String adminUsername) {
        DiscountCoupon coupon = couponDao.findById(id);
        if (coupon == null) {
            throw new TaskTitleNotFound("Discount coupon not found with ID: " + id);
        }
        if (coupon.getUsedCount() > 0) {
            throw new BadGatewayRequest("Cannot delete a coupon that has already been redeemed. Deactivate it instead.");
        }
        couponDao.deleteAssignmentsByCouponId(id);
        couponDao.deleteCoupon(id);
        saveAudit(adminUsername, "DELETE_COUPON", String.valueOf(id),
                "Deleted unused coupon " + coupon.getCode());
    }

    @Override
    @Transactional
    public Map<String, Object> assignCouponToOwners(String couponId, List<Long> ownerIds, String remarks,
            boolean sendEmail, String adminUsername) {
        DiscountCoupon coupon = couponDao.findById(couponId);
        if (coupon == null) {
            throw new TaskTitleNotFound("Discount coupon not found with ID: " + couponId);
        }
        if (ownerIds == null || ownerIds.isEmpty()) {
            throw new BadGatewayRequest("Please select at least one owner to assign.");
        }

        LocalDateTime now = LocalDateTime.now();
        String cleanRemarks = trimOrNull(remarks);
        int assignedCount = 0;
        int skippedCount = 0;

        Set<Long> uniqueIds = new HashSet<>(ownerIds);
        for (Long ownerId : uniqueIds) {
            if (ownerId == null || ownerId <= 0L) {
                skippedCount++;
                continue;
            }
            User owner = superAdminDao.getOwnerById(ownerId);
            if (owner == null) {
                skippedCount++;
                continue;
            }

            CouponUserAssignment assignment = couponDao.findAssignment(couponId, ownerId);
            boolean newlyAssignedOrReactivated = false;
            if (assignment == null) {
                assignment = CouponUserAssignment.builder()
                        .couponId(couponId)
                        .couponCode(coupon.getCode())
                        .ownerId(ownerId)
                        .usedCount(0)
                        .active(true)
                        .assignedBy(adminUsername)
                        .assignedAt(now)
                        .remarks(cleanRemarks)
                        .build();
                newlyAssignedOrReactivated = true;
            } else {
                if (!assignment.isActive()) {
                    newlyAssignedOrReactivated = true;
                }
                assignment.setActive(true);
                assignment.setCouponCode(coupon.getCode());
                assignment.setAssignedBy(adminUsername);
                assignment.setAssignedAt(now);
                if (cleanRemarks != null) {
                    assignment.setRemarks(cleanRemarks);
                }
            }
            couponDao.saveAssignment(assignment);
            assignedCount++;

            if (sendEmail && newlyAssignedOrReactivated && emailService != null) {
                String ownerEmail = cleanEmail(owner.getEmail_id());
                if (ownerEmail != null && !"-".equals(ownerEmail) && !ownerEmail.isEmpty()) {
                    try {
                        String discountDesc = "PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())
                                ? (formatNumber(coupon.getDiscountValue()) + "% OFF"
                                    + (coupon.getMaxDiscountAmount() != null
                                        ? " (up to Rs." + formatNumber(coupon.getMaxDiscountAmount()) + ")"
                                        : ""))
                                : ("Rs. " + formatNumber(coupon.getDiscountValue()) + " OFF");

                        String validStr = coupon.getValidUntil() != null
                                ? coupon.getValidUntil().toLocalDate().toString()
                                : "No Expiry";

                        String bodyHtml = "<p>Hello <b>" + owner.getName() + "</b>,</p>"
                                + "<p>You have received an exclusive subscription discount coupon from <b>QunicApp</b>.</p>"
                                + "<div style='background:#eff6ff;padding:14px 18px;border-radius:8px;border-left:4px solid #2563eb;margin:12px 0;'>"
                                + "<div style='font-size:16px;font-weight:bold;color:#1d4ed8;'>Coupon Code: " + coupon.getCode() + "</div>"
                                + "<div><b>Offer:</b> " + discountDesc + "</div>"
                                + (coupon.getTitle() != null ? "<div><b>Title:</b> " + coupon.getTitle() + "</div>" : "")
                                + "<div><b>Valid Until:</b> " + validStr + "</div>"
                                + "</div>"
                                + "<p>Apply this coupon code while subscribing or renewing your branch plan in your Subscription Plans page.</p>";

                        emailService.sendGenericHtmlEmailAsync(
                                ownerEmail,
                                "Exclusive Subscription Coupon: " + coupon.getCode() + " | QunicApp",
                                emailService.wrapBrandedEmail("Discount Coupon Assigned",
                                        "Code: " + coupon.getCode(), bodyHtml));
                    } catch (Exception e) {
                        logger.warn("Failed to send coupon email to ownerId={}: {}", ownerId, e.getMessage());
                    }
                }
            }
        }

        saveAudit(adminUsername, "ASSIGN_COUPON", String.valueOf(couponId),
                "Assigned coupon " + coupon.getCode() + " to " + assignedCount + " owner(s)");

        Map<String, Object> result = new HashMap<>();
        result.put("assignedCount", assignedCount);
        result.put("skippedCount", skippedCount);
        result.put("assignments", getCouponAssignments(couponId));
        return result;
    }

    @Override
    @Transactional
    public void revokeAssignment(String couponId, Long ownerId, String adminUsername) {
        CouponUserAssignment assignment = couponDao.findAssignment(couponId, ownerId);
        if (assignment == null) {
            throw new TaskTitleNotFound("Assignment not found for this coupon and owner.");
        }
        if (assignment.getUsedCount() > 0) {
            assignment.setActive(false);
            couponDao.saveAssignment(assignment);
        } else {
            couponDao.deleteAssignment(assignment.getId());
        }
        saveAudit(adminUsername, "REVOKE_COUPON", String.valueOf(couponId),
                "Revoked coupon " + assignment.getCouponCode() + " from owner #" + ownerId);
    }

    @Override
    public List<Map<String, Object>> getCouponAssignments(String couponId) {
        List<CouponUserAssignment> list = couponDao.getAssignmentsByCouponId(couponId);
        List<Map<String, Object>> rows = new ArrayList<>();
        for (CouponUserAssignment a : list) {
            User owner = superAdminDao.getOwnerById(a.getOwnerId());
            Map<String, Object> row = new HashMap<>();
            row.put("id", a.getId());
            row.put("couponId", a.getCouponId());
            row.put("couponCode", a.getCouponCode());
            row.put("ownerId", a.getOwnerId());
            row.put("ownerName", owner != null ? owner.getName() : "Unknown");
            row.put("ownerEmail", owner != null ? cleanEmail(owner.getEmail_id()) : "-");
            row.put("ownerMobile", owner != null ? cleanMobile(owner.getMobile_no()) : "-");
            row.put("usedCount", a.getUsedCount());
            row.put("active", a.isActive());
            row.put("assignedBy", a.getAssignedBy());
            row.put("assignedAt", a.getAssignedAt());
            row.put("lastUsedAt", a.getLastUsedAt());
            row.put("remarks", a.getRemarks());
            rows.add(row);
        }
        return rows;
    }

    @Override
    public List<Map<String, Object>> getOwnerAssignedCoupons(Long ownerId) {
        List<CouponUserAssignment> assignments = couponDao.getAssignmentsByOwnerId(ownerId);
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> list = new ArrayList<>();
        for (CouponUserAssignment a : assignments) {
            DiscountCoupon c = couponDao.findById(a.getCouponId());
            if (c == null) {
                continue;
            }
            long ownerRedemptions = couponDao.countRedemptionsByCouponAndOwner(c.getId(), ownerId);
            Map<String, Object> item = toCouponMap(c, now);
            item.put("assignmentId", a.getId());
            item.put("assignedAt", a.getAssignedAt());
            item.put("assignedBy", a.getAssignedBy());
            item.put("remarks", a.getRemarks());
            item.put("ownerUsedCount", ownerRedemptions);
            list.add(item);
        }
        return list;
    }

    @Override
    public List<Map<String, Object>> getCouponRedemptions(String couponId) {
        List<CouponRedemptionLog> logs = couponDao.getRedemptionsByCouponId(couponId);
        List<Map<String, Object>> rows = new ArrayList<>();
        for (CouponRedemptionLog r : logs) {
            User owner = superAdminDao.getOwnerById(r.getOwnerId());
            Map<String, Object> row = new HashMap<>();
            row.put("id", r.getId());
            row.put("couponId", r.getCouponId());
            row.put("couponCode", r.getCouponCode());
            row.put("ownerId", r.getOwnerId());
            row.put("ownerName", owner != null ? owner.getName() : "Unknown");
            row.put("ownerEmail", owner != null ? cleanEmail(owner.getEmail_id()) : "-");
            row.put("branchCode", r.getBranchCode());
            row.put("subscriptionId", r.getSubscriptionId());
            row.put("subscriptionCode", r.getSubscriptionCode());
            row.put("originalAmount", r.getOriginalAmount());
            row.put("discountAmount", r.getDiscountAmount());
            row.put("finalAmount", r.getFinalAmount());
            row.put("paymentGateway", r.getPaymentGateway());
            row.put("paymentId", r.getPaymentId());
            row.put("redeemedAt", r.getRedeemedAt());
            rows.add(row);
        }
        return rows;
    }

    @Override
    public Map<String, Object> validateAndCalculate(String couponCode, Long ownerId, SubscriptionPlan plan) {
        if (couponCode == null || couponCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Coupon code is required.");
        }
        if (plan == null) {
            throw new BadGatewayRequest("Subscription plan is required for coupon validation.");
        }

        String normalizedCode = couponCode.trim().toUpperCase();
        DiscountCoupon coupon = couponDao.findByCode(normalizedCode);
        if (coupon == null) {
            throw new BadGatewayRequest("Invalid coupon code '" + normalizedCode + "'.");
        }
        if (!coupon.isActive()) {
            throw new BadGatewayRequest("Coupon '" + normalizedCode + "' is currently inactive.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (coupon.getValidFrom() != null && now.isBefore(coupon.getValidFrom())) {
            throw new BadGatewayRequest("Coupon '" + normalizedCode + "' is not active yet (starts "
                    + coupon.getValidFrom().toLocalDate() + ").");
        }
        if (coupon.getValidUntil() != null && now.isAfter(coupon.getValidUntil())) {
            throw new BadGatewayRequest("Coupon '" + normalizedCode + "' expired on "
                    + coupon.getValidUntil().toLocalDate() + ".");
        }

        if (coupon.getMaxTotalUses() != null && coupon.getMaxTotalUses() > 0
                && coupon.getUsedCount() >= coupon.getMaxTotalUses()) {
            throw new BadGatewayRequest("Coupon '" + normalizedCode + "' has reached its maximum usage limit.");
        }

        if ("ASSIGNED".equalsIgnoreCase(coupon.getAssignmentMode())) {
            CouponUserAssignment assignment = couponDao.findAssignment(coupon.getId(), ownerId);
            if (assignment == null || !assignment.isActive()) {
                throw new BadGatewayRequest("Coupon '" + normalizedCode + "' is not assigned to this owner account.");
            }
        }

        if (coupon.getMaxUsesPerUser() != null && coupon.getMaxUsesPerUser() > 0) {
            long userRedemptions = couponDao.countRedemptionsByCouponAndOwner(coupon.getId(), ownerId);
            if (userRedemptions >= coupon.getMaxUsesPerUser()) {
                throw new BadGatewayRequest("You have already used coupon '" + normalizedCode + "' the maximum allowed time(s).");
            }
        }

        if (!isPlanApplicable(coupon, plan.getSubscriptionCode())) {
            throw new BadGatewayRequest("Coupon '" + normalizedCode + "' is not applicable to plan '"
                    + plan.getSubscriptionName() + "'.");
        }

        double originalAmount = round2(plan.getTotalAmount());
        if (coupon.getMinOrderAmount() != null && coupon.getMinOrderAmount() > 0
                && originalAmount < coupon.getMinOrderAmount()) {
            throw new BadGatewayRequest("Minimum plan amount of Rs." + formatNumber(coupon.getMinOrderAmount())
                    + " is required to apply coupon '" + normalizedCode + "'.");
        }

        double discountAmount = computeDiscountAmount(coupon, originalAmount);
        double finalAmount = round2(Math.max(0.0, originalAmount - discountAmount));

        Map<String, Object> res = new HashMap<>();
        res.put("valid", true);
        res.put("couponId", coupon.getId());
        res.put("couponCode", coupon.getCode());
        res.put("title", coupon.getTitle());
        res.put("discountType", coupon.getDiscountType());
        res.put("discountValue", coupon.getDiscountValue());
        res.put("maxDiscountAmount", coupon.getMaxDiscountAmount());
        res.put("originalAmount", originalAmount);
        res.put("discountAmount", discountAmount);
        res.put("finalAmount", finalAmount);
        res.put("message", "Coupon '" + coupon.getCode() + "' applied! You save Rs." + formatNumber(discountAmount) + ".");
        return res;
    }

    @Override
    @Transactional
    public CouponRedemptionLog recordRedemption(String couponCode, Long ownerId, String branchCode, UserSubscription sub,
            String gateway, String paymentId) {
        if (couponCode == null || couponCode.trim().isEmpty()) {
            return null;
        }
        DiscountCoupon coupon = couponDao.findByCode(couponCode.trim());
        if (coupon == null) {
            return null;
        }
        LocalDateTime now = LocalDateTime.now();

        coupon.setUsedCount(coupon.getUsedCount() + 1);
        coupon.setUpdatedAt(now);
        couponDao.saveCoupon(coupon);

        CouponUserAssignment assignment = couponDao.findAssignment(coupon.getId(), ownerId);
        if (assignment != null) {
            assignment.setUsedCount(assignment.getUsedCount() + 1);
            assignment.setLastUsedAt(now);
            couponDao.saveAssignment(assignment);
        }

        double originalAmt = sub != null && sub.getOriginalAmount() != null
                ? sub.getOriginalAmount()
                : (sub != null ? sub.getTotalAmount() : 0.0);
        double discountAmt = sub != null && sub.getDiscountAmount() != null ? sub.getDiscountAmount() : 0.0;
        double finalAmt = sub != null ? sub.getTotalAmount() : Math.max(0.0, originalAmt - discountAmt);

        CouponRedemptionLog log = CouponRedemptionLog.builder()
                .couponId(coupon.getId())
                .couponCode(coupon.getCode())
                .ownerId(ownerId)
                .branchCode(branchCode)
                .subscriptionId(sub != null ? sub.getId() : null)
                .subscriptionCode(sub != null ? sub.getSubscriptionCode() : null)
                .originalAmount(round2(originalAmt))
                .discountAmount(round2(discountAmt))
                .finalAmount(round2(finalAmt))
                .paymentGateway(gateway)
                .paymentId(paymentId)
                .redeemedAt(now)
                .build();

        return couponDao.saveRedemptionLog(log);
    }

    @Override
    public List<Map<String, Object>> getAvailableCouponsForOwner(Long ownerId, String subscriptionCode) {
        List<DiscountCoupon> activeCoupons = couponDao.getAllCoupons(null, true, null);
        List<CouponUserAssignment> ownerAssignments = couponDao.getAssignmentsByOwnerId(ownerId);
        Set<String> assignedCouponIds = ownerAssignments.stream()
                .filter(CouponUserAssignment::isActive)
                .map(CouponUserAssignment::getCouponId)
                .collect(Collectors.toSet());

        SubscriptionPlan plan = null;
        if (subscriptionCode != null && !subscriptionCode.trim().isEmpty()) {
            plan = superAdminDao.getPlanByCode(subscriptionCode.trim());
        }

        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> available = new ArrayList<>();

        for (DiscountCoupon c : activeCoupons) {
            if (c.getValidFrom() != null && now.isBefore(c.getValidFrom())) {
                continue;
            }
            if (c.getValidUntil() != null && now.isAfter(c.getValidUntil())) {
                continue;
            }
            if (c.getMaxTotalUses() != null && c.getMaxTotalUses() > 0 && c.getUsedCount() >= c.getMaxTotalUses()) {
                continue;
            }

            boolean isAssigned = assignedCouponIds.contains(c.getId());
            if ("ASSIGNED".equalsIgnoreCase(c.getAssignmentMode()) && !isAssigned) {
                continue;
            }

            if (c.getMaxUsesPerUser() != null && c.getMaxUsesPerUser() > 0) {
                long usedByOwner = couponDao.countRedemptionsByCouponAndOwner(c.getId(), ownerId);
                if (usedByOwner >= c.getMaxUsesPerUser()) {
                    continue;
                }
            }

            if (plan != null) {
                if (!isPlanApplicable(c, plan.getSubscriptionCode())) {
                    continue;
                }
                if (c.getMinOrderAmount() != null && c.getMinOrderAmount() > 0
                        && plan.getTotalAmount() < c.getMinOrderAmount()) {
                    continue;
                }
            }

            Map<String, Object> item = new HashMap<>();
            item.put("couponId", c.getId());
            item.put("couponCode", c.getCode());
            item.put("title", c.getTitle());
            item.put("description", c.getDescription());
            item.put("discountType", c.getDiscountType());
            item.put("discountValue", c.getDiscountValue());
            item.put("maxDiscountAmount", c.getMaxDiscountAmount());
            item.put("minOrderAmount", c.getMinOrderAmount());
            item.put("assignmentMode", c.getAssignmentMode());
            item.put("isAssigned", isAssigned);
            item.put("validUntil", c.getValidUntil());
            if (plan != null) {
                double orig = round2(plan.getTotalAmount());
                double disc = computeDiscountAmount(c, orig);
                item.put("originalAmount", orig);
                item.put("estimatedDiscount", disc);
                item.put("finalAmount", round2(Math.max(0.0, orig - disc)));
            }
            available.add(item);
        }

        return available;
    }

    @Override
    public Map<String, Object> getCouponSummaryStats() {
        return couponDao.getCouponSummaryStats();
    }

    private Map<String, Object> toCouponMap(DiscountCoupon c, LocalDateTime now) {
        boolean isExpired = c.getValidUntil() != null && now.isAfter(c.getValidUntil());
        boolean isNotStarted = c.getValidFrom() != null && now.isBefore(c.getValidFrom());
        Map<String, Object> m = new HashMap<>();
        m.put("id", c.getId());
        m.put("code", c.getCode());
        m.put("title", c.getTitle());
        m.put("description", c.getDescription());
        m.put("discountType", c.getDiscountType());
        m.put("discountValue", c.getDiscountValue());
        m.put("maxDiscountAmount", c.getMaxDiscountAmount());
        m.put("minOrderAmount", c.getMinOrderAmount());
        m.put("applicablePlanCodes", c.getApplicablePlanCodes());
        m.put("assignmentMode", c.getAssignmentMode());
        m.put("maxTotalUses", c.getMaxTotalUses());
        m.put("maxUsesPerUser", c.getMaxUsesPerUser());
        m.put("usedCount", c.getUsedCount());
        m.put("validFrom", c.getValidFrom());
        m.put("validUntil", c.getValidUntil());
        m.put("active", c.isActive());
        m.put("isExpired", isExpired);
        m.put("isNotStarted", isNotStarted);
        m.put("createdBy", c.getCreatedBy());
        m.put("createdAt", c.getCreatedAt());
        m.put("updatedAt", c.getUpdatedAt());
        m.put("assignedCount", couponDao.countActiveAssignmentsByCouponId(c.getId()));
        m.put("totalDiscountGiven", couponDao.getTotalDiscountByCouponId(c.getId()));
        return m;
    }

    private double computeDiscountAmount(DiscountCoupon coupon, double originalAmount) {
        if (originalAmount <= 0) {
            return 0.0;
        }
        double discount = 0.0;
        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = originalAmount * ((coupon.getDiscountValue() != null ? coupon.getDiscountValue() : 0.0) / 100.0);
            if (coupon.getMaxDiscountAmount() != null && coupon.getMaxDiscountAmount() > 0) {
                discount = Math.min(discount, coupon.getMaxDiscountAmount());
            }
        } else {
            discount = coupon.getDiscountValue() != null ? coupon.getDiscountValue() : 0.0;
        }
        discount = Math.max(0.0, Math.min(originalAmount, discount));
        return round2(discount);
    }

    private boolean isPlanApplicable(DiscountCoupon coupon, String planCode) {
        if (coupon.getApplicablePlanCodes() == null || coupon.getApplicablePlanCodes().trim().isEmpty()) {
            return true;
        }
        if (planCode == null || planCode.trim().isEmpty()) {
            return false;
        }
        String[] codes = coupon.getApplicablePlanCodes().split(",");
        for (String c : codes) {
            if (c != null && c.trim().equalsIgnoreCase(planCode.trim())) {
                return true;
            }
        }
        return false;
    }

    private void saveAudit(String adminUsername, String action, String entityId, String details) {
        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action(action)
                    .entityType("DISCOUNT_COUPON")
                    .entityId(entityId)
                    .details(details)
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception ignored) {
        }
    }

    private String normalizePlanCodes(Object raw) {
        if (raw == null) {
            return null;
        }
        if (raw instanceof List<?>) {
            List<?> list = (List<?>) raw;
            String joined = list.stream()
                    .filter(x -> x != null && !String.valueOf(x).trim().isEmpty())
                    .map(x -> String.valueOf(x).trim().toUpperCase())
                    .distinct()
                    .collect(Collectors.joining(","));
            return joined.isEmpty() ? null : joined;
        }
        String str = String.valueOf(raw).trim();
        if (str.isEmpty()) {
            return null;
        }
        String joined = Arrays.stream(str.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(String::toUpperCase)
                .distinct()
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }

    private LocalDateTime parseDateTime(String value, boolean endOfDayIfDateOnly) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        String v = value.trim();
        try {
            if (v.length() == 10) {
                LocalDate d = LocalDate.parse(v);
                return endOfDayIfDateOnly ? d.atTime(LocalTime.MAX) : d.atStartOfDay();
            }
            if (v.length() == 16 && v.contains("T")) {
                return LocalDateTime.parse(v, DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
            }
            if (v.contains(" ")) {
                return LocalDateTime.parse(v.replace(" ", "T"));
            }
            return LocalDateTime.parse(v);
        } catch (Exception e) {
            throw new BadGatewayRequest("Invalid date/time format: " + v);
        }
    }

    private String getString(Map<String, Object> map, String key) {
        Object val = map.get(key);
        return val != null ? String.valueOf(val) : null;
    }

    private Double getDouble(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val == null || String.valueOf(val).trim().isEmpty()) {
            return null;
        }
        if (val instanceof Number) {
            return ((Number) val).doubleValue();
        }
        try {
            return Double.parseDouble(String.valueOf(val).trim());
        } catch (NumberFormatException e) {
            throw new BadGatewayRequest("Invalid numeric value for " + key);
        }
    }

    private Integer getInteger(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val == null || String.valueOf(val).trim().isEmpty()) {
            return null;
        }
        if (val instanceof Number) {
            return ((Number) val).intValue();
        }
        try {
            return Integer.parseInt(String.valueOf(val).trim());
        } catch (NumberFormatException e) {
            throw new BadGatewayRequest("Invalid integer value for " + key);
        }
    }

    private Boolean getBoolean(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val == null) {
            return null;
        }
        if (val instanceof Boolean) {
            return (Boolean) val;
        }
        return Boolean.parseBoolean(String.valueOf(val).trim());
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private String formatNumber(Double v) {
        if (v == null) return "0";
        if (Math.floor(v) == v) {
            return String.valueOf(v.longValue());
        }
        return String.format("%.2f", v);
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
