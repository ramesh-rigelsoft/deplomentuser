package com.rigel.user.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Memory-bounded strict single-device session registry for Admin and SuperAdmin accounts.
 * Policy: Block duplicate login — while a session is active on one device, login from another
 * device is rejected with "Already logged in on another device" until logout or expiry.
 */
@Service
public class SingleSessionService {

    public enum Scope {
        ADMIN,
        SUPERADMIN
    }

    private record ActiveSession(String tokenHash, long expiresAtMillis) {}

    private static final int MAX_ACTIVE_SESSIONS = 50_000;

    private final ConcurrentHashMap<String, ActiveSession> activeSessions = new ConcurrentHashMap<>();
    private final Object evictionLock = new Object();

    public boolean hasActiveSession(Scope scope, String accountKey) {
        if (scope == null) {
            return false;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return false;
        }
        String compositeKey = scope.name() + ":" + normalizedAccount;
        ActiveSession active = activeSessions.get(compositeKey);
        if (active == null) {
            return false;
        }
        if (active.expiresAtMillis() <= System.currentTimeMillis()) {
            activeSessions.remove(compositeKey, active);
            return false;
        }
        return true;
    }

    public boolean tryRegisterSession(Scope scope, String accountKey, String rawToken, long expiresAtMillis) {
        if (scope == null || rawToken == null || rawToken.isBlank()) {
            return false;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return true;
        }
        long now = System.currentTimeMillis();
        if (expiresAtMillis <= now) {
            return false;
        }

        String compositeKey = scope.name() + ":" + normalizedAccount;
        String newHash = hashToken(rawToken.trim());
        ensureActiveCapacity(now);

        AtomicBoolean registered = new AtomicBoolean(false);
        activeSessions.compute(compositeKey, (k, existing) -> {
            if (existing != null && existing.expiresAtMillis() > now) {
                return existing; // keep existing active device session untouched
            }
            registered.set(true);
            return new ActiveSession(newHash, expiresAtMillis);
        });
        return registered.get();
    }

    public boolean isActiveSessionValid(Scope scope, String accountKey, String rawToken) {
        if (scope == null || rawToken == null || rawToken.isBlank()) {
            return false;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return true;
        }
        String compositeKey = scope.name() + ":" + normalizedAccount;
        ActiveSession active = activeSessions.get(compositeKey);
        if (active == null) {
            return true;
        }
        if (active.expiresAtMillis() <= System.currentTimeMillis()) {
            activeSessions.remove(compositeKey, active);
            return true;
        }
        String hash = hashToken(rawToken.trim());
        return active.tokenHash().equals(hash);
    }

    public void clearSessionIfMatching(Scope scope, String accountKey, String rawToken) {
        if (scope == null || rawToken == null || rawToken.isBlank()) {
            return;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return;
        }
        String compositeKey = scope.name() + ":" + normalizedAccount;
        String hash = hashToken(rawToken.trim());
        activeSessions.computeIfPresent(compositeKey, (k, existing) ->
            existing.tokenHash().equals(hash) ? null : existing
        );
    }

    public void clearSession(Scope scope, String accountKey) {
        if (scope == null) {
            return;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return;
        }
        activeSessions.remove(scope.name() + ":" + normalizedAccount);
    }

    public int getActiveSessionCount() {
        return activeSessions.size();
    }

    @Scheduled(fixedRate = 300_000L)
    public void cleanupExpired() {
        long now = System.currentTimeMillis();
        activeSessions.entrySet().removeIf(e -> e.getValue().expiresAtMillis() <= now);
    }

    private String normalizeAccountKey(String accountKey) {
        if (accountKey == null) {
            return "";
        }
        String trimmed = accountKey.trim().toLowerCase();
        if (trimmed.contains("|")) {
            trimmed = trimmed.split("\\|", 2)[0].trim();
        }
        return trimmed;
    }

    private void ensureActiveCapacity(long now) {
        if (activeSessions.size() < MAX_ACTIVE_SESSIONS) {
            return;
        }
        synchronized (evictionLock) {
            if (activeSessions.size() < MAX_ACTIVE_SESSIONS) {
                return;
            }
            activeSessions.entrySet().removeIf(e -> e.getValue().expiresAtMillis() <= now);
            if (activeSessions.size() >= MAX_ACTIVE_SESSIONS) {
                int removeCount = Math.max(1, (int) Math.ceil(MAX_ACTIVE_SESSIONS * 0.10));
                List<Map.Entry<String, ActiveSession>> soonest = activeSessions.entrySet().stream()
                    .sorted(Comparator.comparingLong(e -> e.getValue().expiresAtMillis()))
                    .limit(removeCount)
                    .toList();
                for (Map.Entry<String, ActiveSession> entry : soonest) {
                    activeSessions.remove(entry.getKey(), entry.getValue());
                }
            }
        }
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encoded);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
