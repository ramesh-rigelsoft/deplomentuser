package com.rigel.user.serviceimpl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.IDemoRequestDao;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.DemoRequest;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.SuperAdminAuditLog;
import com.rigel.user.model.dto.DemoRequestDto;
import com.rigel.user.service.IDemoRequestService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;

@Service
public class DemoRequestServiceImpl implements IDemoRequestService {

    private static final Logger logger = LoggerFactory.getLogger(DemoRequestServiceImpl.class);

    private static final List<String> VALID_DEMO_STATUSES = Arrays.asList(
            "NEW", "CONTACTED", "SCHEDULED", "COMPLETED", "CANCELLED"
    );

    @Autowired
    private IDemoRequestDao demoRequestDao;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private EmailService emailService;

    @Override
    @Transactional
    public Map<String, Object> submitDemoRequest(DemoRequestDto dto) {
        if (dto == null) {
            throw new TaskTitleException("Demo request payload cannot be empty.");
        }

        String idempotencyKey = safeTrim(dto.getIdempotencyKey());
        if (!idempotencyKey.isEmpty()) {
            DemoRequest existing = demoRequestDao.findByIdempotencyKey(idempotencyKey);
            if (existing != null) {
                return buildResponse(existing, true);
            }
        }

        String name = safeTrim(dto.getName());
        String mobile = safeTrim(dto.getMobile());
        String email = safeTrim(dto.getEmail());
        String rawDemoMode = safeTrim(dto.getDemoMode());
        if (!rawDemoMode.isEmpty()
                && !rawDemoMode.equalsIgnoreCase("ONLINE")
                && !rawDemoMode.equalsIgnoreCase("OFFLINE")) {
            throw new TaskTitleException("Demo Mode must be Online or Offline.");
        }
        String demoMode = rawDemoMode.equalsIgnoreCase("OFFLINE") ? "Offline" : "Online";
        String productInterest = safeTrim(dto.getProductInterest());

        String address = safeTrim(dto.getAddress());
        String city = safeTrim(dto.getCity());
        String state = safeTrim(dto.getState());
        if ("Offline".equals(demoMode)) {
            if (address.isEmpty()) {
                throw new TaskTitleException("Address is required for Offline demo.");
            }
            if (city.isEmpty()) {
                throw new TaskTitleException("City is required for Offline demo.");
            }
            if (state.isEmpty()) {
                throw new TaskTitleException("State is required for Offline demo.");
            }
        }

        if (name.isEmpty()) {
            throw new TaskTitleException("Full Name is required.");
        }
        if (!mobile.matches("^[6-9]\\d{9}$")) {
            throw new TaskTitleException("Please enter a valid 10-digit mobile number.");
        }
        if (!email.isEmpty() && !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new TaskTitleException("Please enter a valid email address.");
        }

        // Prevent accidental duplicate demo request within last 5 minutes for same mobile, mode & email
        DemoRequest recentDuplicate = demoRequestDao.findRecentDuplicate(
                mobile, demoMode, LocalDateTime.now().minusMinutes(5));
        if (recentDuplicate != null && safeTrim(recentDuplicate.getEmail()).equalsIgnoreCase(email)) {
            logger.info("Duplicate demo request detected for mobile={}, returning existing requestNumber={}",
                    mobile, recentDuplicate.getRequestNumber());
            return buildResponse(recentDuplicate, true);
        }

        String requestNumber = "DEMO-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();

        DemoRequest entity = DemoRequest.builder()
                .requestNumber(requestNumber)
                .idempotencyKey(idempotencyKey.isEmpty() ? null : idempotencyKey)
                .name(name)
                .companyName(safeTrim(dto.getCompanyName()))
                .mobile(mobile)
                .whatsapp(safeTrim(dto.getWhatsapp()).isEmpty() ? mobile : safeTrim(dto.getWhatsapp()))
                .email(email)
                .address(address)
                .city(city)
                .state(state)
                .preferredDate(safeTrim(dto.getPreferredDate()))
                .preferredTime(safeTrim(dto.getPreferredTime()))
                .demoMode(demoMode)
                .productInterest(productInterest.isEmpty() ? null : productInterest)
                .message(safeTrim(dto.getMessage()))
                .status("NEW")
                .build();

        entity = demoRequestDao.save(entity);
        logger.info("Saved DemoRequest id={}, requestNumber={}", entity.getId(), entity.getRequestNumber());

        sendDemoNotifications(entity);

        return buildResponse(entity, false);
    }

    @Override
    public Map<String, Object> getDemoRequests(String search, String status, String dateFilter,
                                               String startDate, String endDate, int page, int size) {
        LocalDateTime start = null;
        LocalDateTime end = null;
        if (dateFilter != null && !dateFilter.trim().isEmpty() && !"ALL".equalsIgnoreCase(dateFilter.trim())) {
            LocalDate today = LocalDate.now();
            switch (dateFilter.trim().toUpperCase()) {
                case "TODAY":
                    start = today.atStartOfDay();
                    end = today.atTime(LocalTime.MAX);
                    break;
                case "YESTERDAY":
                    start = today.minusDays(1).atStartOfDay();
                    end = today.minusDays(1).atTime(LocalTime.MAX);
                    break;
                case "LAST_7_DAYS":
                    start = today.minusDays(6).atStartOfDay();
                    end = today.atTime(LocalTime.MAX);
                    break;
                case "LAST_30_DAYS":
                    start = today.minusDays(29).atStartOfDay();
                    end = today.atTime(LocalTime.MAX);
                    break;
                case "CUSTOM":
                    try {
                        if (startDate != null && !startDate.trim().isEmpty()) {
                            start = LocalDate.parse(startDate.trim()).atStartOfDay();
                        }
                        if (endDate != null && !endDate.trim().isEmpty()) {
                            end = LocalDate.parse(endDate.trim()).atTime(LocalTime.MAX);
                        }
                    } catch (Exception ignored) {}
                    break;
                default:
                    break;
            }
        }
        return demoRequestDao.searchDemoRequests(search, status, start, end, page, size);
    }

    @Override
    @Transactional
    public DemoRequest updateDemoStatus(String id, String status, String remarks,
                                        String adminUsername, HttpServletRequest request) {
        return updateDemoStatus(id, status, remarks, null, null, adminUsername, request);
    }

    @Override
    @Transactional
    public DemoRequest updateDemoStatus(String id, String status, String remarks, String preferredDate,
                                        String preferredTime, String adminUsername, HttpServletRequest request) {
        DemoRequest entity = demoRequestDao.findById(id);
        if (entity == null) {
            throw new TaskTitleNotFound("Demo request not found.");
        }

        String targetStatus = safeTrim(status).toUpperCase();
        if (!VALID_DEMO_STATUSES.contains(targetStatus)) {
            throw new TaskTitleException("Invalid demo status: " + targetStatus);
        }

        String previousStatus = safeTrim(entity.getStatus()).toUpperCase();
        entity.setStatus(targetStatus);
        if (remarks != null) {
            entity.setRemarks(safeTrim(remarks));
        }
        if (preferredDate != null && !safeTrim(preferredDate).isEmpty()) {
            entity.setPreferredDate(safeTrim(preferredDate));
        }
        if (preferredTime != null && !safeTrim(preferredTime).isEmpty()) {
            entity.setPreferredTime(safeTrim(preferredTime));
        }
        entity.setUpdatedBy(adminUsername);
        entity = demoRequestDao.save(entity);

        try {
            superAdminDao.saveAuditLog(SuperAdminAuditLog.builder()
                    .adminUsername(adminUsername)
                    .action("UPDATE_DEMO_REQUEST_STATUS")
                    .entityType("DEMO_REQUEST")
                    .entityId(String.valueOf(entity.getId()))
                    .details("Demo " + entity.getRequestNumber() + " status changed from " + previousStatus
                            + " to " + targetStatus
                            + (safeTrim(entity.getPreferredDate()).isEmpty() ? "" : " (Schedule: " + entity.getPreferredDate() + " " + safeTrim(entity.getPreferredTime()) + ")"))
                    .ipAddress(request != null ? request.getRemoteAddr() : "UNKNOWN")
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception ignored) {}

        if ("SCHEDULED".equals(targetStatus) || !targetStatus.equals(previousStatus)) {
            sendDemoStatusUpdateEmail(entity, targetStatus);
        }

        return entity;
    }

    private void sendDemoStatusUpdateEmail(DemoRequest entity, String targetStatus) {
        try {
            String customerEmail = safeTrim(entity.getEmail());
            if (customerEmail.isEmpty() || emailService == null) {
                return;
            }
            String modeDisplay = !safeTrim(entity.getDemoMode()).isEmpty() ? entity.getDemoMode() : "Online";
            String addressDisplay = String.join(", ",
                    Arrays.asList(safeTrim(entity.getAddress()), safeTrim(entity.getCity()), safeTrim(entity.getState()))
                            .stream().filter(s -> !s.isEmpty()).toList());
            String scheduleStr = (safeTrim(entity.getPreferredDate()) + " " + safeTrim(entity.getPreferredTime())).trim();

            String introText;
            String subject;
            String subtitle;
            String boxColor;
            if ("SCHEDULED".equals(targetStatus)) {
                subject = "Demo Scheduled: " + entity.getRequestNumber() + " | QunicApp";
                subtitle = "Demo Schedule Confirmed (" + escapeHtml(modeDisplay) + ")";
                introText = "Great news! Your QunicApp free demo has been <b>scheduled</b>. Here are your complete demo details:";
                boxColor = "#2563eb";
            } else if ("COMPLETED".equals(targetStatus)) {
                subject = "Demo Completed: " + entity.getRequestNumber() + " | QunicApp";
                subtitle = "Thank you for attending our demo";
                introText = "Your QunicApp demo session has been marked as <b>Completed</b>. Summary of your request:";
                boxColor = "#16a34a";
            } else if ("CANCELLED".equals(targetStatus)) {
                subject = "Demo Request Cancelled: " + entity.getRequestNumber() + " | QunicApp";
                subtitle = "Demo Request Status Update";
                introText = "Your QunicApp demo request has been marked as <b>Cancelled</b>. Request details:";
                boxColor = "#dc2626";
            } else {
                subject = "Demo Request Update (" + targetStatus + "): " + entity.getRequestNumber() + " | QunicApp";
                subtitle = "Demo Request Status Update";
                introText = "Your QunicApp demo request status has been updated to <b>" + escapeHtml(targetStatus) + "</b>. Details:";
                boxColor = "#0284c7";
            }

            String html = "<p>Hello <b>" + escapeHtml(entity.getName()) + "</b>,</p>"
                    + "<p>" + introText + "</p>"
                    + "<div style='background:#f8fafc;padding:14px 16px;border-radius:8px;border-left:4px solid " + boxColor + ";line-height:1.7;'>"
                    + "<b>Demo Request ID:</b> " + escapeHtml(entity.getRequestNumber()) + "<br/>"
                    + "<b>Status:</b> " + escapeHtml(targetStatus) + "<br/>"
                    + "<b>Demo Mode:</b> " + escapeHtml(modeDisplay) + "<br/>"
                    + (scheduleStr.isEmpty() ? "" : "<b>Scheduled Date & Time:</b> " + escapeHtml(scheduleStr) + "<br/>")
                    + (safeTrim(entity.getCompanyName()).isEmpty() ? "" : "<b>Company / Shop:</b> " + escapeHtml(entity.getCompanyName()) + "<br/>")
                    + "<b>Mobile / WhatsApp:</b> " + escapeHtml(entity.getMobile())
                    + (safeTrim(entity.getWhatsapp()).isEmpty() || safeTrim(entity.getWhatsapp()).equals(safeTrim(entity.getMobile()))
                        ? "" : " / " + escapeHtml(entity.getWhatsapp())) + "<br/>"
                    + (addressDisplay.isEmpty() ? "" : "<b>Address:</b> " + escapeHtml(addressDisplay) + "<br/>")
                    + (safeTrim(entity.getMessage()).isEmpty() ? "" : "<b>Your Requirement:</b> " + escapeHtml(entity.getMessage()) + "<br/>")
                    + (safeTrim(entity.getRemarks()).isEmpty() ? "" : "<b>Schedule / Meeting Notes:</b> " + escapeHtml(entity.getRemarks()) + "<br/>")
                    + "</div>"
                    + "<p style='margin-top:14px;'>For any assistance or rescheduling, reach out to our team anytime.</p>";

            emailService.sendGenericHtmlEmailAsync(
                    customerEmail,
                    subject,
                    emailService.wrapBrandedEmail("QunicApp Demo " + targetStatus, subtitle, html)
            );
        } catch (Exception e) {
            logger.warn("Failed to queue demo status update email for {}: {}", entity.getRequestNumber(), e.getMessage());
        }
    }

    private void sendDemoNotifications(DemoRequest entity) {
        try {
            if (entity.getEmail() != null && !entity.getEmail().isEmpty()) {
                String modeDisplay = entity.getDemoMode() != null && !entity.getDemoMode().isEmpty()
                        ? entity.getDemoMode() : "Online";
                String customerHtml = "<p>Hello <b>" + escapeHtml(entity.getName()) + "</b>,</p>"
                        + "<p>Your free demo request has been submitted successfully.</p>"
                        + "<p style='background:#eff6ff;padding:12px 16px;border-radius:8px;border-left:4px solid #2563eb;'>"
                        + "<b>Demo Request ID:</b> " + escapeHtml(entity.getRequestNumber()) + "<br/>"
                        + "<b>Demo Mode:</b> " + escapeHtml(modeDisplay) + "<br/>"
                        + (entity.getPreferredDate() == null || entity.getPreferredDate().isEmpty() ? "" : "<b>Preferred Date:</b> " + escapeHtml(entity.getPreferredDate()) + " " + escapeHtml(entity.getPreferredTime()))
                        + "</p>"
                        + "<p>Our product specialist will reach out to you on <b>" + escapeHtml(entity.getMobile()) + "</b> shortly.</p>";

                emailService.sendGenericHtmlEmailAsync(
                        entity.getEmail(),
                        "Free Demo Request Confirmed: " + entity.getRequestNumber() + " | QunicApp",
                        emailService.wrapBrandedEmail("Free Demo Request Received", "Request ID: " + escapeHtml(entity.getRequestNumber()), customerHtml)
                );
            }

            SuperAdmin admin = superAdminDao.findByUsername("superadmin");
            if (admin != null && admin.getEmail() != null && !admin.getEmail().isEmpty()) {
                String modeDisplay = entity.getDemoMode() != null && !entity.getDemoMode().isEmpty()
                        ? entity.getDemoMode() : "Online";
                String adminHtml = "<p>A new Free Demo Request has been submitted:</p>"
                        + "<p><b>Request ID:</b> " + escapeHtml(entity.getRequestNumber()) + "<br/>"
                        + "<b>Name:</b> " + escapeHtml(entity.getName()) + "<br/>"
                        + "<b>Company:</b> " + escapeHtml(entity.getCompanyName()) + "<br/>"
                        + "<b>Mobile:</b> " + escapeHtml(entity.getMobile()) + "<br/>"
                        + "<b>Address:</b> " + escapeHtml(entity.getAddress()) + "<br/>"
                        + "<b>City/State:</b> " + escapeHtml(entity.getCity()) + ", " + escapeHtml(entity.getState()) + "<br/>"
                        + "<b>Demo Mode:</b> " + escapeHtml(modeDisplay) + "<br/>"
                        + "<b>Preferred Schedule:</b> " + escapeHtml(entity.getPreferredDate()) + " " + escapeHtml(entity.getPreferredTime()) + "<br/>"
                        + "<b>Message:</b> " + escapeHtml(entity.getMessage()) + "</p>";

                emailService.sendGenericHtmlEmailAsync(
                        admin.getEmail(),
                        "New Free Demo Request: " + entity.getRequestNumber(),
                        emailService.wrapBrandedEmail("New Free Demo Request", "SuperAdmin Notification", adminHtml)
                );
            }
        } catch (Exception e) {
            logger.warn("Failed to queue demo email notification: {}", e.getMessage());
        }
    }

    private Map<String, Object> buildResponse(DemoRequest d, boolean duplicate) {
        Map<String, Object> data = new HashMap<>();
        data.put("id", d.getId());
        data.put("requestNumber", d.getRequestNumber());
        data.put("name", d.getName());
        data.put("companyName", d.getCompanyName());
        data.put("mobile", d.getMobile());
        data.put("whatsapp", d.getWhatsapp());
        data.put("email", d.getEmail());
        data.put("address", d.getAddress());
        data.put("city", d.getCity());
        data.put("state", d.getState());
        data.put("demoMode", d.getDemoMode());
        data.put("productInterest", d.getProductInterest());
        data.put("preferredDate", d.getPreferredDate());
        data.put("preferredTime", d.getPreferredTime());
        data.put("status", d.getStatus());
        data.put("createdAt", d.getCreatedAt());
        data.put("duplicate", duplicate);
        return data;
    }

    private String safeTrim(String val) {
        return val != null ? val.trim() : "";
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
