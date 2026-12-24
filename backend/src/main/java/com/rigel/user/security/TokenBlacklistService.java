package com.rigel.user.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Memory-bounded in-memory JWT revocation list storing only SHA-256 digests of logged-out tokens.
 * Expired entries are evicted lazily on lookup and periodically every 5 minutes.
 */
@Service
public class TokenBlacklistService {

    private static final int MAX_ENTRIES = 100_000;

    private final ConcurrentHashMap<String, Long> revokedTokens = new ConcurrentHashMap<>();
    private final Object evictionLock = new Object();

    public void blacklistToken(String rawToken, long expiresAtMillis) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        long now = System.currentTimeMillis();
        if (expiresAtMillis <= now) {
            return;
        }
        String hash = hashToken(rawToken.trim());
        ensureCapacity(now);
        revokedTokens.put(hash, expiresAtMillis);
    }

    public void blacklistHash(String tokenHash, long expiresAtMillis) {
        if (tokenHash == null || tokenHash.isBlank()) {
            return;
        }
        long now = System.currentTimeMillis();
        if (expiresAtMillis <= now) {
            return;
        }
        ensureCapacity(now);
        revokedTokens.put(tokenHash.trim(), expiresAtMillis);
    }

    public boolean isBlacklisted(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return false;
        }
        String hash = hashToken(rawToken.trim());
        Long expiresAt = revokedTokens.get(hash);
        if (expiresAt == null) {
            return false;
        }
        if (expiresAt <= System.currentTimeMillis()) {
            revokedTokens.remove(hash, expiresAt);
            return false;
        }
        return true;
    }

    public int getActiveBlacklistSize() {
        return revokedTokens.size();
    }

    @Scheduled(fixedRate = 300_000L)
    public void cleanupExpired() {
        long now = System.currentTimeMillis();
        revokedTokens.entrySet().removeIf(entry -> entry.getValue() <= now);
    }

    private void ensureCapacity(long now) {
        if (revokedTokens.size() < MAX_ENTRIES) {
            return;
        }
        synchronized (evictionLock) {
            if (revokedTokens.size() < MAX_ENTRIES) {
                return;
            }
            revokedTokens.entrySet().removeIf(entry -> entry.getValue() <= now);
            if (revokedTokens.size() >= MAX_ENTRIES) {
                int removeCount = Math.max(1, (int) Math.ceil(MAX_ENTRIES * 0.10));
                List<Map.Entry<String, Long>> soonestExpiring = revokedTokens.entrySet().stream()
                    .sorted(Comparator.comparingLong(Map.Entry::getValue))
                    .limit(removeCount)
                    .toList();
                for (Map.Entry<String, Long> entry : soonestExpiring) {
                    revokedTokens.remove(entry.getKey(), entry.getValue());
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
