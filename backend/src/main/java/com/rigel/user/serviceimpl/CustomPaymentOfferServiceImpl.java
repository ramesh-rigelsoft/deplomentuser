package com.rigel.user.serviceimpl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.ICustomPaymentOfferDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.CustomPaymentOffer;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.PaymentTransaction;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.User;
import com.rigel.user.service.ICustomPaymentOfferService;
import com.rigel.user.service.IRazorpayService;

import jakarta.transaction.Transactional;

@Service
public class CustomPaymentOfferServiceImpl implements ICustomPaymentOfferService {

    private static final Logger logger = LoggerFactory.getLogger(CustomPaymentOfferServiceImpl.class);

    @Autowired
    private ICustomPaymentOfferDao offerDao;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private IRazorpayService razorpayService;

    @Autowired(required = false)
    private EmailService emailService;

    @Override
    public Map<String, Object> getAllOffersWithStats(String search, String status, Long ownerId) {
        List<CustomPaymentOffer> offers = offerDao.getAllOffers(search, status, ownerId);
        LocalDateTime now = LocalDateTime.now();

        List<Map<String, Object>> enriched = new ArrayList<>();
        for (CustomPaymentOffer offer : offers) {
            User owner = superAdminDao.getOwnerById(offer.getOwnerId());
            enriched.add(toOfferMap(offer, owner, now));
        }

        Map<String, Object> result = new HashMap<>();
        result.put("offers", enriched);
        result.put("stats", offerDao.getSummaryStats());
        return result;
    }

    @Override
    @Transactional
    public Map<String, Object> createOffersForOwners(Map<String, Object> payload, String adminUsername) {
        if (payload == null) {
            throw new BadGatewayRequest("Offer details are required.");
        }

        String serviceName = getString(payload, "serviceName");
        if (serviceName == null || serviceName.trim().isEmpty()) {
            throw new BadGatewayRequest("Service name is required.");
        }
        serviceName = serviceName.trim();

        Double amount = getDouble(payload, "amount");
        if (amount == null || amount <= 0) {
            throw new BadGatewayRequest("Amount must be greater than 0.");
        }
        double roundedAmount = round2(amount);

        String description = trimOrNull(getString(payload, "description"));
        LocalDateTime validUntil = parseDateTime(getString(payload, "validUntil"), true);
        boolean sendEmail = payload.get("sendEmail") == null || Boolean.parseBoolean(String.valueOf(payload.get("sendEmail")));

        Map<Long, String> targetBranchByOwner = new LinkedHashMap<>();
        if (payload.get("targets") instanceof List<?>) {
            for (Object item : (List<?>) payload.get("targets")) {
                if (item instanceof Map<?, ?>) {
                    Map<?, ?> tm = (Map<?, ?>) item;
                    Long id = parseLongOrNull(tm.get("ownerId"));
                    if (id != null && id > 0L) {
                        Object bObj = tm.get("branchCode");
                        String bCode = bObj != null ? trimOrNull(String.valueOf(bObj)) : null;
                        targetBranchByOwner.put(id, bCode);
                    }
                }
            }
        }

        Map<String, String> ownerBranchMap = new HashMap<>();
        if (payload.get("ownerBranchMap") instanceof Map<?, ?>) {
            for (Map.Entry<?, ?> entry : ((Map<?, ?>) payload.get("ownerBranchMap")).entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    ownerBranchMap.put(String.valueOf(entry.getKey()).trim(), trimOrNull(String.valueOf(entry.getValue())));
                }
            }
        }

        if (payload.get("ownerIds") instanceof List<?>) {
            for (Object item : (List<?>) payload.get("ownerIds")) {
                Long id = parseLongOrNull(item);
                if (id != null && id > 0L && !targetBranchByOwner.containsKey(id)) {
                    String mappedBranch = ownerBranchMap.get(String.valueOf(id));
                    targetBranchByOwner.put(id, mappedBranch);
                }
            }
        }
        Long singleOwnerId = parseLongOrNull(payload.get("ownerId"));
        if (singleOwnerId != null && singleOwnerId > 0L) {
            String singleBranch = trimOrNull(getString(payload, "branchCode"));
            if (singleBranch == null) {
                singleBranch = trimOrNull(getString(payload, "assignedBranchCode"));
            }
            if (singleBranch == null) {
                singleBranch = ownerBranchMap.get(String.valueOf(singleOwnerId));
            }
            targetBranchByOwner.putIfAbsent(singleOwnerId, singleBranch);
        }

        if (targetBranchByOwner.isEmpty()) {
            throw new BadGatewayRequest("Please select at least one owner.");
        }

        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> createdOffers = new ArrayList<>();

        for (Map.Entry<Long, String> entry : targetBranchByOwner.entrySet()) {
            Long ownerId = entry.getKey();
            String requestedBranch = entry.getValue();
            User owner = superAdminDao.getOwnerById(ownerId);
            if (owner == null) {
                continue;
            }

            String canonicalAssignedBranch = resolveOwnerBranch(ownerId, requestedBranch);
            String offerCode = generateUniqueOfferCode();
            CustomPaymentOffer offer = CustomPaymentOffer.builder()
                    .offerCode(offerCode)
                    .ownerId(ownerId)
                    .serviceName(serviceName)
                    .description(description)
                    .amount(roundedAmount)
                    .currency("INR")
                    .status("PENDING")
                    .assignedBranchCode(canonicalAssignedBranch)
                    .branchCode(canonicalAssignedBranch)
                    .validUntil(validUntil)
                    .createdBy(adminUsername)
                    .createdAt(now)
                    .updatedAt(now)
                    .build();

            CustomPaymentOffer saved = offerDao.save(offer);
            createdOffers.add(toOfferMap(saved, owner, now));

            saveAudit(adminUsername, "CREATE_CUSTOM_OFFER", String.valueOf(saved.getId()),
                    "Sent custom offer " + offerCode + " (" + serviceName + ", Rs." + roundedAmount
                            + ") to Owner #" + ownerId
                            + (canonicalAssignedBranch != null ? " | Assigned Branch: " + canonicalAssignedBranch : ""));

            if (sendEmail && emailService != null) {
                String ownerEmail = cleanEmail(owner.getEmail_id());
                if (ownerEmail != null && !"-".equals(ownerEmail) && !ownerEmail.isEmpty()) {
                    try {
                        String validStr = validUntil != null ? validUntil.toLocalDate().toString() : "No Expiry";
                        String bodyHtml = "<p>Hello <b>" + owner.getName() + "</b>,</p>"
                                + "<p>You have received a new service payment offer from <b>QunicApp</b>.</p>"
                                + "<div style='background:#eff6ff;padding:14px 18px;border-radius:8px;border-left:4px solid #2563eb;margin:12px 0;'>"
                                + "<div><b>Offer Code:</b> " + offerCode + "</div>"
                                + "<div><b>Service:</b> " + serviceName + "</div>"
                                + "<div><b>Amount:</b> Rs. " + String.format("%.2f", roundedAmount) + "</div>"
                                + (canonicalAssignedBranch != null ? "<div><b>Assigned Branch:</b> " + canonicalAssignedBranch + "</div>" : "")
                                + (description != null ? "<div><b>Notes:</b> " + description + "</div>" : "")
                                + "<div><b>Valid Until:</b> " + validStr + "</div>"
                                + "</div>"
                                + "<p>Open your <b>Subscription Plans</b> page, select your branch"
                                + (canonicalAssignedBranch != null ? " (<b>" + canonicalAssignedBranch + "</b>)" : "")
                                + ", choose this offer, and complete payment.</p>";
                        emailService.sendGenericHtmlEmailAsync(
                                ownerEmail,
                                "New Service Offer: " + serviceName + " (Rs." + String.format("%.2f", roundedAmount) + ") | QunicApp",
                                emailService.wrapBrandedEmail("Service Offer Received", "Offer Code: " + offerCode, bodyHtml));
                    } catch (Exception e) {
                        logger.warn("Failed to send custom offer email to ownerId={}: {}", ownerId, e.getMessage());
                    }
                }
            }
        }

        if (createdOffers.isEmpty()) {
            throw new BadGatewayRequest("No valid owners found for the selected IDs.");
        }

        Map<String, Object> result = new HashMap<>();
        result.put("createdCount", createdOffers.size());
        result.put("offers", createdOffers);
        return result;
    }

    @Override
    @Transactional
    public CustomPaymentOffer updateOffer(String id, Map<String, Object> payload, String adminUsername) {
        CustomPaymentOffer existing = offerDao.findById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Custom offer not found with ID: " + id);
        }
        if (!"PENDING".equalsIgnoreCase(existing.getStatus())) {
            throw new BadGatewayRequest("Only PENDING offers can be edited.");
        }
        if (payload == null) {
            throw new BadGatewayRequest("Update payload is required.");
        }

        if (payload.containsKey("serviceName")) {
            String sn = trimOrNull(getString(payload, "serviceName"));
            if (sn == null) {
                throw new BadGatewayRequest("Service name cannot be empty.");
            }
            existing.setServiceName(sn);
        }
        if (payload.containsKey("amount")) {
            Double amt = getDouble(payload, "amount");
            if (amt == null || amt <= 0) {
                throw new BadGatewayRequest("Amount must be greater than 0.");
            }
            existing.setAmount(round2(amt));
        }
        if (payload.containsKey("description")) {
            existing.setDescription(trimOrNull(getString(payload, "description")));
        }
        if (payload.containsKey("validUntil")) {
            existing.setValidUntil(parseDateTime(getString(payload, "validUntil"), true));
        }
        if (payload.containsKey("assignedBranchCode") || payload.containsKey("branchCode")) {
            String reqBranch = payload.containsKey("assignedBranchCode")
                    ? trimOrNull(getString(payload, "assignedBranchCode"))
                    : trimOrNull(getString(payload, "branchCode"));
            String canonical = resolveOwnerBranch(existing.getOwnerId(), reqBranch);
            existing.setAssignedBranchCode(canonical);
            existing.setBranchCode(canonical);
        }

        existing.setUpdatedAt(LocalDateTime.now());
        CustomPaymentOffer saved = offerDao.save(existing);

        saveAudit(adminUsername, "UPDATE_CUSTOM_OFFER", String.valueOf(saved.getId()),
                "Updated offer " + saved.getOfferCode() + " (" + saved.getServiceName() + ", Rs." + saved.getAmount() + ")");
        return saved;
    }

    @Override
    @Transactional
    public CustomPaymentOffer cancelOffer(String id, String adminUsername) {
        CustomPaymentOffer existing = offerDao.findById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Custom offer not found with ID: " + id);
        }
        if ("PAID".equalsIgnoreCase(existing.getStatus())) {
            throw new BadGatewayRequest("Cannot cancel an offer that has already been paid.");
        }
        existing.setStatus("CANCELLED");
        existing.setUpdatedAt(LocalDateTime.now());
        CustomPaymentOffer saved = offerDao.save(existing);

        saveAudit(adminUsername, "CANCEL_CUSTOM_OFFER", String.valueOf(id),
                "Cancelled offer " + existing.getOfferCode());
        return saved;
    }

    @Override
    @Transactional
    public void deleteOffer(String id, String adminUsername) {
        CustomPaymentOffer existing = offerDao.findById(id);
        if (existing == null) {
            throw new TaskTitleNotFound("Custom offer not found with ID: " + id);
        }
        if ("PAID".equalsIgnoreCase(existing.getStatus())) {
            throw new BadGatewayRequest("Cannot delete a paid offer.");
        }
        offerDao.delete(id);
        saveAudit(adminUsername, "DELETE_CUSTOM_OFFER", String.valueOf(id),
                "Deleted offer " + existing.getOfferCode());
    }

    @Override
    public List<Map<String, Object>> getOwnerOffers(Long ownerId) {
        List<CustomPaymentOffer> list = offerDao.getOffersByOwnerId(ownerId);
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> result = new ArrayList<>();
        for (CustomPaymentOffer o : list) {
            if ("CANCELLED".equalsIgnoreCase(o.getStatus())) {
                continue;
            }
            result.add(toOfferMap(o, null, now));
        }
        return result;
    }

    @Override
    @Transactional
    public Map<String, Object> initiateOfferPayment(Long ownerId, String offerId, String branchCode) {
        CustomPaymentOffer offer = offerDao.findById(offerId);
        if (offer == null) {
            throw new TaskTitleNotFound("Offer not found.");
        }
        if (ownerId == null || !Objects.equals(offer.getOwnerId(), ownerId)) {
            throw new BadGatewayRequest("This offer does not belong to your account.");
        }
        if (!"PENDING".equalsIgnoreCase(offer.getStatus())) {
            throw new BadGatewayRequest("This offer is already " + offer.getStatus() + ".");
        }
        if (offer.getValidUntil() != null && LocalDateTime.now().isAfter(offer.getValidUntil())) {
            throw new BadGatewayRequest("This offer has expired on " + offer.getValidUntil().toLocalDate() + ".");
        }
        if (branchCode == null || branchCode.trim().isEmpty()) {
            throw new BadGatewayRequest("Please select a branch before paying.");
        }
        String cleanBranch = branchCode.trim();
        if (offer.getAssignedBranchCode() != null && !offer.getAssignedBranchCode().trim().isEmpty()) {
            if (!offer.getAssignedBranchCode().trim().equalsIgnoreCase(cleanBranch)) {
                throw new BadGatewayRequest("This offer is assigned only to branch '"
                        + offer.getAssignedBranchCode() + "'. Please select branch '"
                        + offer.getAssignedBranchCode() + "' to pay.");
            }
            cleanBranch = offer.getAssignedBranchCode().trim();
        }
        if (offer.getAmount() == null || offer.getAmount() <= 0) {
            throw new BadGatewayRequest("Invalid offer amount.");
        }

        double payableAmount = round2(offer.getAmount());

        Map<String, String> notes = new HashMap<>();
        notes.put("userId", String.valueOf(ownerId));
        notes.put("branchCode", cleanBranch);
        notes.put("offerId", String.valueOf(offer.getId()));
        notes.put("offerCode", offer.getOfferCode());
        notes.put("serviceName", offer.getServiceName());

        String shortOfferId = offer.getId() != null ? offer.getId().replace("-", "") : "0";
        shortOfferId = shortOfferId.substring(0, Math.min(8, shortOfferId.length()));
        Map<String, Object> orderDetails = razorpayService.createOrder(
                payableAmount,
                "offer_" + shortOfferId + "_" + System.currentTimeMillis(),
                offer.getCurrency() != null ? offer.getCurrency() : "INR",
                notes);

        String orderId = String.valueOf(orderDetails.get("orderId"));
        LocalDateTime now = LocalDateTime.now();

        offer.setBranchCode(cleanBranch);
        offer.setRazorpayOrderId(orderId);
        offer.setUpdatedAt(now);
        offerDao.save(offer);

        try {
            superAdminDao.savePaymentTransaction(PaymentTransaction.builder()
                    .ownerId(ownerId)
                    .branchCode(cleanBranch)
                    .subscriptionCode(offer.getOfferCode())
                    .subscriptionName(offer.getServiceName())
                    .orderId(orderId)
                    .amount(payableAmount)
                    .originalAmount(payableAmount)
                    .discountAmount(0.0)
                    .currency(offer.getCurrency() != null ? offer.getCurrency() : "INR")
                    .status("CREATED")
                    .gateway("RAZORPAY")
                    .gatewayResponse("Custom Service Offer: " + offer.getServiceName())
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
        } catch (Exception ignored) {}

        Map<String, Object> data = new HashMap<>();
        data.put("paymentRequired", true);
        data.put("offerId", offer.getId());
        data.put("offerCode", offer.getOfferCode());
        data.put("serviceName", offer.getServiceName());
        data.put("branchCode", cleanBranch);
        data.put("orderId", orderId);
        data.put("amount", payableAmount);
        data.put("amountInPaise", orderDetails.get("amount"));
        data.put("currency", orderDetails.get("currency"));
        data.put("keyId", razorpayService.getKeyId());
        data.put("mockMode", orderDetails.getOrDefault("mockMode", false));
        data.put("razorpayOrder", orderDetails);
        return data;
    }

    @Override
    @Transactional
    public Map<String, Object> verifyOfferPayment(Long ownerId, String offerId, String branchCode, String orderId,
            String paymentId, String signature) {
        CustomPaymentOffer offer = offerDao.findById(offerId);
        if (offer == null) {
            throw new TaskTitleNotFound("Offer not found.");
        }
        if (ownerId == null || !Objects.equals(offer.getOwnerId(), ownerId)) {
            throw new BadGatewayRequest("This offer does not belong to your account.");
        }
        if ("PAID".equalsIgnoreCase(offer.getStatus())) {
            if (paymentId != null && paymentId.equals(offer.getRazorpayPaymentId())) {
                Map<String, Object> idemp = new HashMap<>();
                idemp.put("offer", toOfferMap(offer, null, LocalDateTime.now()));
                idemp.put("message", "Offer payment already verified.");
                return idemp;
            }
            throw new BadGatewayRequest("This offer has already been paid.");
        }
        if ("CANCELLED".equalsIgnoreCase(offer.getStatus())) {
            throw new BadGatewayRequest("This offer was cancelled and cannot be paid.");
        }

        boolean verified = razorpayService.verifyPaymentSignature(orderId, paymentId, signature);
        if (!verified) {
            throw new BadGatewayRequest("Invalid Razorpay payment signature. Verification failed.");
        }

        LocalDateTime now = LocalDateTime.now();
        String finalBranch = (branchCode != null && !branchCode.trim().isEmpty())
                ? branchCode.trim()
                : offer.getBranchCode();
        if (offer.getAssignedBranchCode() != null && !offer.getAssignedBranchCode().trim().isEmpty()) {
            if (finalBranch == null || !offer.getAssignedBranchCode().trim().equalsIgnoreCase(finalBranch)) {
                throw new BadGatewayRequest("This offer is assigned only to branch '"
                        + offer.getAssignedBranchCode() + "'.");
            }
            finalBranch = offer.getAssignedBranchCode().trim();
        }

        offer.setStatus("PAID");
        offer.setBranchCode(finalBranch);
        offer.setRazorpayOrderId(orderId);
        offer.setRazorpayPaymentId(paymentId);
        offer.setRazorpaySignature(signature);
        offer.setPaidAt(now);
        offer.setUpdatedAt(now);
        offer = offerDao.save(offer);

        double amt = round2(offer.getAmount() != null ? offer.getAmount() : 0.0);
        try {
            PaymentTransaction tx = (orderId != null && !orderId.trim().isEmpty())
                    ? superAdminDao.findPaymentTransactionByOrderId(orderId.trim())
                    : null;
            PaymentTransaction savedTx;
            if (tx != null) {
                tx.setBranchCode(finalBranch);
                tx.setPaymentId(paymentId);
                tx.setStatus("SUCCESS");
                tx.setPaymentTimestamp(now);
                tx.setGatewayResponse("Custom Service Offer Paid: " + offer.getServiceName());
                tx.setUpdatedAt(now);
                savedTx = superAdminDao.savePaymentTransaction(tx);
            } else {
                savedTx = superAdminDao.savePaymentTransaction(PaymentTransaction.builder()
                        .ownerId(ownerId)
                        .branchCode(finalBranch)
                        .subscriptionCode(offer.getOfferCode())
                        .subscriptionName(offer.getServiceName())
                        .orderId(orderId)
                        .paymentId(paymentId)
                        .paymentTimestamp(now)
                        .amount(amt)
                        .originalAmount(amt)
                        .discountAmount(0.0)
                        .currency(offer.getCurrency() != null ? offer.getCurrency() : "INR")
                        .status("SUCCESS")
                        .gateway("RAZORPAY")
                        .gatewayResponse("Custom Service Offer Paid: " + offer.getServiceName())
                        .createdAt(now)
                        .updatedAt(now)
                        .build());
            }
            if (savedTx != null && savedTx.getInvoiceNumber() != null
                    && (offer.getInvoiceNumber() == null || offer.getInvoiceNumber().trim().isEmpty())) {
                offer.setInvoiceNumber(savedTx.getInvoiceNumber());
                offer.setInvoiceDate(savedTx.getInvoiceDate());
                offer = offerDao.save(offer);
            }
        } catch (Exception ignored) {}

        User owner = superAdminDao.getOwnerById(ownerId);
        if (emailService != null && owner != null) {
            String ownerEmail = cleanEmail(owner.getEmail_id());
            if (ownerEmail != null && !"-".equals(ownerEmail) && !ownerEmail.isEmpty()) {
                try {
                    String bodyHtml = "<p>Hello <b>" + owner.getName() + "</b>,</p>"
                            + "<p>Your payment for the custom service offer has been received successfully.</p>"
                            + "<div style='background:#f0fdf4;padding:14px 18px;border-radius:8px;border-left:4px solid #16a34a;margin:12px 0;'>"
                            + "<div><b>Service:</b> " + offer.getServiceName() + "</div>"
                            + "<div><b>Offer Code:</b> " + offer.getOfferCode() + "</div>"
                            + "<div><b>Branch:</b> " + (finalBranch != null ? finalBranch : "-") + "</div>"
                            + "<div><b>Amount Paid:</b> Rs. " + String.format("%.2f", amt) + "</div>"
                            + "<div><b>Payment ID:</b> " + paymentId + "</div>"
                            + "</div>";
                    emailService.sendGenericHtmlEmailAsync(
                            ownerEmail,
                            "Payment Confirmed: " + offer.getServiceName() + " | QunicApp",
                            emailService.wrapBrandedEmail("Service Offer Payment Confirmed",
                                    "Offer Code: " + offer.getOfferCode(), bodyHtml));
                } catch (Exception ignored) {}
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("offer", toOfferMap(offer, owner, now));
        result.put("message", "Payment verified for '" + offer.getServiceName() + "'!");
        return result;
    }

    private Map<String, Object> toOfferMap(CustomPaymentOffer o, User owner, LocalDateTime now) {
        boolean isExpired = "PENDING".equalsIgnoreCase(o.getStatus())
                && o.getValidUntil() != null
                && now.isAfter(o.getValidUntil());

        Map<String, Object> m = new HashMap<>();
        m.put("id", o.getId());
        m.put("offerCode", o.getOfferCode());
        m.put("ownerId", o.getOwnerId());
        if (owner != null) {
            m.put("ownerName", owner.getName());
            m.put("ownerEmail", cleanEmail(owner.getEmail_id()));
            m.put("ownerMobile", cleanMobile(owner.getMobile_no()));
        }
        m.put("serviceName", o.getServiceName());
        m.put("description", o.getDescription());
        m.put("amount", o.getAmount());
        m.put("currency", o.getCurrency());
        m.put("status", o.getStatus());
        m.put("isExpired", isExpired);
        m.put("assignedBranchCode", o.getAssignedBranchCode());
        m.put("branchCode", o.getBranchCode());
        m.put("razorpayOrderId", o.getRazorpayOrderId());
        m.put("razorpayPaymentId", o.getRazorpayPaymentId());
        m.put("invoiceNumber", o.getInvoiceNumber());
        m.put("invoiceDate", o.getInvoiceDate());
        m.put("validUntil", o.getValidUntil());
        m.put("paidAt", o.getPaidAt());
        m.put("createdBy", o.getCreatedBy());
        m.put("createdAt", o.getCreatedAt());
        m.put("updatedAt", o.getUpdatedAt());
        return m;
    }

    private String resolveOwnerBranch(Long ownerId, String requestedBranch) {
        String clean = trimOrNull(requestedBranch);
        if (clean == null) {
            return null;
        }
        List<OfficeBranch> ownerBranches = superAdminDao.getBranchesByOwnerId(ownerId);
        if (ownerBranches != null) {
            for (OfficeBranch b : ownerBranches) {
                if (b.getBranchCode() != null && b.getBranchCode().trim().equalsIgnoreCase(clean)) {
                    return b.getBranchCode().trim();
                }
            }
        }
        throw new BadGatewayRequest("Branch '" + clean + "' does not belong to Owner #" + ownerId + ".");
    }

    private String generateUniqueOfferCode() {
        for (int i = 0; i < 5; i++) {
            String candidate = "QOFF-" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
            if (offerDao.findByOfferCode(candidate) == null) {
                return candidate;
            }
        }
        return "QOFF-" + System.currentTimeMillis();
    }

    private void saveAudit(String adminUsername, String action, String entityId, String details) {
        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action(action)
                    .entityType("CUSTOM_PAYMENT_OFFER")
                    .entityId(entityId)
                    .details(details)
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception ignored) {}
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

    private Long parseLongOrNull(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).longValue();
        try {
            String s = String.valueOf(val).trim();
            return s.isEmpty() ? null : Long.parseLong(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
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
