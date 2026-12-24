package com.rigel.user.security;

import java.security.SecureRandom;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.rigel.user.exception.TaskTitleException;

/**
 * Memory-bounded email OTP generator & verifier for Forgot Password and Session Recovery.
 * Issues a single-use verificationToken only after a valid 6-digit OTP is confirmed.
 */
@Service
public class EmailOtpService {

    private static final long OTP_TTL_MILLIS = 10 * 60 * 1000L; // 10 minutes
    private static final long TOKEN_TTL_MILLIS = 10 * 60 * 1000L; // 10 minutes
    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_ENTRIES = 20_000;

    private static final class OtpRecord {
        final String otp;
        final long expiresAtMillis;
        int attempts;

        OtpRecord(String otp, long expiresAtMillis) {
            this.otp = otp;
            this.expiresAtMillis = expiresAtMillis;
            this.attempts = 0;
        }
    }

    public record SessionActionContext(SingleSessionService.Scope scope, String accountKey) {}

    private record VerificationRecord(String token, long expiresAtMillis) {}

    private record ActionTokenEntry(SingleSessionService.Scope scope, String accountKey, long expiresAtMillis) {}

    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentHashMap<String, OtpRecord> otpStore = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, VerificationRecord> tokenStore = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, VerificationRecord> sessionActionTokenStore = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, ActionTokenEntry> actionTokensByValue = new ConcurrentHashMap<>();

    public String generateOtp(SingleSessionService.Scope scope, String accountKey) {
        String key = buildKey(scope, accountKey);
        long now = System.currentTimeMillis();
        if (otpStore.size() >= MAX_ENTRIES) {
            cleanupExpired();
        }
        String otp = String.valueOf(100_000 + secureRandom.nextInt(900_000));
        otpStore.put(key, new OtpRecord(otp, now + OTP_TTL_MILLIS));
        return otp;
    }

    public String verifyOtpAndIssueToken(SingleSessionService.Scope scope, String accountKey, String submittedOtp) {
        if (submittedOtp == null || submittedOtp.trim().isEmpty()) {
            throw new TaskTitleException("Please enter the 6-digit OTP.");
        }
        String key = buildKey(scope, accountKey);
        OtpRecord record = otpStore.get(key);
        long now = System.currentTimeMillis();
        if (record == null || now > record.expiresAtMillis) {
            otpStore.remove(key);
            throw new TaskTitleException("OTP expired or not found. Please request a new OTP.");
        }

        synchronized (record) {
            if (record.attempts >= MAX_ATTEMPTS) {
                otpStore.remove(key);
                throw new TaskTitleException("Too many invalid attempts. Please request a new OTP.");
            }
            if (!record.otp.equals(submittedOtp.trim())) {
                record.attempts++;
                int remaining = Math.max(0, MAX_ATTEMPTS - record.attempts);
                if (remaining == 0) {
                    otpStore.remove(key);
                    throw new TaskTitleException("Too many invalid attempts. Please request a new OTP.");
                }
                throw new TaskTitleException("Invalid OTP. " + remaining + " attempt(s) remaining.");
            }
        }

        otpStore.remove(key);
        String verificationToken = UUID.randomUUID().toString().replace("-", "");
        if (tokenStore.size() >= MAX_ENTRIES) {
            cleanupExpired();
        }
        tokenStore.put(key, new VerificationRecord(verificationToken, now + TOKEN_TTL_MILLIS));
        return verificationToken;
    }

    public boolean consumeVerificationToken(SingleSessionService.Scope scope, String accountKey, String verificationToken) {
        if (verificationToken == null || verificationToken.trim().isEmpty()) {
            return false;
        }
        String key = buildKey(scope, accountKey);
        VerificationRecord record = tokenStore.get(key);
        if (record == null) {
            return false;
        }
        long now = System.currentTimeMillis();
        if (now > record.expiresAtMillis) {
            tokenStore.remove(key, record);
            return false;
        }
        if (!record.token.equals(verificationToken.trim())) {
            return false;
        }
        return tokenStore.remove(key, record);
    }

    /**
     * Issues a single-use token valid ONLY for Logout All Devices on the active-session conflict page.
     * It cannot be used for Forgot Password / reset flows (those strictly require Email OTP).
     */
    public String issueSessionActionToken(SingleSessionService.Scope scope, String accountKey) {
        String key = buildKey(scope, accountKey);
        long now = System.currentTimeMillis();
        if (sessionActionTokenStore.size() >= MAX_ENTRIES) {
            cleanupExpired();
        }
        String token = UUID.randomUUID().toString().replace("-", "");
        VerificationRecord prev = sessionActionTokenStore.put(key, new VerificationRecord(token, now + TOKEN_TTL_MILLIS));
        if (prev != null) {
            actionTokensByValue.remove(prev.token());
        }
        actionTokensByValue.put(token, new ActionTokenEntry(scope, accountKey, now + TOKEN_TTL_MILLIS));
        return token;
    }

    /**
     * Resolves (scope, accountKey) from a sessionActionToken without consuming it.
     * Used by backend recovery endpoints so the raw email never needs to be exposed to the frontend.
     */
    public SessionActionContext resolveSessionActionToken(String token) {
        if (token == null || token.trim().isEmpty()) {
            return null;
        }
        String trimmed = token.trim();
        ActionTokenEntry entry = actionTokensByValue.get(trimmed);
        if (entry == null) {
            return null;
        }
        long now = System.currentTimeMillis();
        if (now > entry.expiresAtMillis()) {
            actionTokensByValue.remove(trimmed, entry);
            return null;
        }
        String key = buildKey(entry.scope(), entry.accountKey());
        VerificationRecord record = sessionActionTokenStore.get(key);
        if (record == null || !record.token().equals(trimmed) || now > record.expiresAtMillis()) {
            actionTokensByValue.remove(trimmed, entry);
            return null;
        }
        return new SessionActionContext(entry.scope(), entry.accountKey());
    }

    public boolean consumeSessionActionToken(SingleSessionService.Scope scope, String accountKey, String token) {
        if (token == null || token.trim().isEmpty()) {
            return false;
        }
        String trimmed = token.trim();
        String key = buildKey(scope, accountKey);
        VerificationRecord record = sessionActionTokenStore.get(key);
        if (record == null) {
            actionTokensByValue.remove(trimmed);
            return false;
        }
        long now = System.currentTimeMillis();
        if (now > record.expiresAtMillis) {
            sessionActionTokenStore.remove(key, record);
            actionTokensByValue.remove(trimmed);
            return false;
        }
        if (!record.token.equals(trimmed)) {
            return false;
        }
        boolean removed = sessionActionTokenStore.remove(key, record);
        if (removed) {
            actionTokensByValue.remove(trimmed);
        }
        return removed;
    }

    public static String stripScopeSuffix(String rawEmail) {
        if (rawEmail == null) {
            return "";
        }
        String trimmed = rawEmail.trim();
        if (trimmed.contains("|")) {
            trimmed = trimmed.split("\\|", 2)[0].trim();
        }
        return trimmed;
    }

    public static String maskEmail(String rawEmail) {
        String clean = stripScopeSuffix(rawEmail);
        int at = clean.indexOf('@');
        if (at <= 0) {
            return clean;
        }
        String local = clean.substring(0, at);
        String domain = clean.substring(at);
        if (local.length() <= 2) {
            return local.charAt(0) + "***" + domain;
        }
        if (local.length() <= 4) {
            return local.charAt(0) + "***" + local.charAt(local.length() - 1) + domain;
        }
        return local.substring(0, 2) + "*****" + local.substring(local.length() - 2) + domain;
    }

    @Scheduled(fixedRate = 300_000L)
    public void cleanupExpired() {
        long now = System.currentTimeMillis();
        otpStore.entrySet().removeIf(e -> now > e.getValue().expiresAtMillis);
        tokenStore.entrySet().removeIf(e -> now > e.getValue().expiresAtMillis);
        sessionActionTokenStore.entrySet().removeIf(e -> now > e.getValue().expiresAtMillis);
        actionTokensByValue.entrySet().removeIf(e -> now > e.getValue().expiresAtMillis);
    }

    private String buildKey(SingleSessionService.Scope scope, String accountKey) {
        String scopeName = scope != null ? scope.name() : "ADMIN";
        return scopeName + ":" + stripScopeSuffix(accountKey).toLowerCase();
    }
}
