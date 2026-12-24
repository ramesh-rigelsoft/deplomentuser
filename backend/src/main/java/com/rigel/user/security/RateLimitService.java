package com.rigel.user.security;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Memory-bounded, per-tier token-bucket rate limiter calibrated for 5,000+ users.
 * Zero external dependencies; stale buckets are automatically evicted.
 */
@Service
public class RateLimitService {

    private static final long MINUTE_NANOS = 60_000_000_000L;
    private static final long STALE_TTL_MILLIS = 15 * 60 * 1000L; // 15 minutes idle TTL

    private static final Set<String> EXEMPT_EXACT_PATHS = Set.of(
        "/api/payment/razorpay/webhook",
        "/api/user/razorpay/webhook",
        "/api/user/view/file"
    );

    private static final Set<String> AUTH_STRICT_PATHS = Set.of(
        "/api/user/send/otp",
        "/api/user/password/reset",
        "/api/user/auth/email-otp/send",
        "/api/user/auth/email-otp/verify",
        "/api/user/auth/forgot-password/reset",
        "/api/user/auth/session/force-logout",
        "/api/user/auth/session/logout-all",
        "/api/user/sendemail",
        "/api/user/signup"
    );

    private static final Set<String> LOGIN_PATHS = Set.of(
        "/api/user/login",
        "/api/user/adminlogin",
        "/api/user/employee-login",
        "/api/superadmin/auth/login",
        "/api/user/key/verify"
    );

    private static final Set<String> SENSITIVE_PATHS = Set.of(
        "/api/user/captcha",
        "/api/user/captcha/checkbox",
        "/api/superadmin/auth/captcha",
        "/api/user/createsubscriptionorder",
        "/api/user/verifysubscriptionpayment",
        "/api/user/custom-offers/pay",
        "/api/user/custom-offers/verify",
        "/api/online/orders",
        "/api/online/payment/verify",
        "/api/online/payment/fail"
    );

    private static final Pattern ONLINE_ORDER_PAYMENT_PATTERN =
        Pattern.compile("^/api/online/orders/[^/]+/payment$");

    private static final Set<String> UPLOAD_PATHS = Set.of(
        "/api/files/upload",
        "/api/online/admin/products/upload-photos",
        "/api/branch/save"
    );

    public enum Tier {
        EXEMPT,
        AUTH_STRICT,
        LOGIN,
        SENSITIVE,
        UPLOAD,
        GENERAL,
        ACTUATOR_HEALTH,
        ACTUATOR
    }

    public record RateLimitResult(boolean allowed, int limit, int remaining, long retryAfterSeconds) {
        public static RateLimitResult unlimited() {
            return new RateLimitResult(true, 0, 0, 0L);
        }
    }

    private static final class TokenBucket {
        private final int capacity;
        private final double tokensPerNano;
        private final double tokensPerSecond;
        private double tokens;
        private long lastRefillNanos;
        private volatile long lastAccessMillis;

        TokenBucket(int capacity, long nowNanos, long nowMillis) {
            this.capacity = Math.max(1, capacity);
            this.tokensPerNano = (double) this.capacity / (double) MINUTE_NANOS;
            this.tokensPerSecond = (double) this.capacity / 60.0;
            this.tokens = this.capacity;
            this.lastRefillNanos = nowNanos;
            this.lastAccessMillis = nowMillis;
        }

        synchronized RateLimitResult tryConsume(long nowNanos, long nowMillis) {
            if (nowNanos > lastRefillNanos) {
                double elapsed = (double) (nowNanos - lastRefillNanos);
                tokens = Math.min(capacity, tokens + elapsed * tokensPerNano);
                lastRefillNanos = nowNanos;
            }
            lastAccessMillis = nowMillis;

            if (tokens >= 1.0) {
                tokens -= 1.0;
                int remaining = Math.max(0, (int) Math.floor(tokens));
                return new RateLimitResult(true, capacity, remaining, 0L);
            }

            double deficit = 1.0 - tokens;
            long retryAfterSeconds = Math.max(1L, (long) Math.ceil(deficit / tokensPerSecond));
            return new RateLimitResult(false, capacity, 0, retryAfterSeconds);
        }

        long getLastAccessMillis() {
            return lastAccessMillis;
        }
    }

    @Value("${rate.limit.enabled:true}")
    private boolean enabled = true;

    @Value("${rate.limit.auth-strict-per-minute:10}")
    private int authStrictPerMinute = 10;

    @Value("${rate.limit.login-per-minute:30}")
    private int loginPerMinute = 30;

    @Value("${rate.limit.sensitive-per-minute:40}")
    private int sensitivePerMinute = 40;

    @Value("${rate.limit.upload-per-minute:30}")
    private int uploadPerMinute = 30;

    @Value("${rate.limit.general-per-minute:180}")
    private int generalPerMinute = 180;

    @Value("${rate.limit.actuator-health-per-minute:60}")
    private int actuatorHealthPerMinute = 60;

    @Value("${rate.limit.actuator-per-minute:20}")
    private int actuatorPerMinute = 20;

    @Value("${rate.limit.max-buckets:50000}")
    private int maxBuckets = 50_000;

    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();
    private final Object evictionLock = new Object();

    public RateLimitService() {
    }

    public RateLimitService(
            boolean enabled,
            int authStrictPerMinute,
            int loginPerMinute,
            int sensitivePerMinute,
            int uploadPerMinute,
            int generalPerMinute,
            int maxBuckets) {
        this(enabled, authStrictPerMinute, loginPerMinute, sensitivePerMinute,
            uploadPerMinute, generalPerMinute, 60, 20, maxBuckets);
    }

    public RateLimitService(
            boolean enabled,
            int authStrictPerMinute,
            int loginPerMinute,
            int sensitivePerMinute,
            int uploadPerMinute,
            int generalPerMinute,
            int actuatorHealthPerMinute,
            int actuatorPerMinute,
            int maxBuckets) {
        this.enabled = enabled;
        this.authStrictPerMinute = authStrictPerMinute;
        this.loginPerMinute = loginPerMinute;
        this.sensitivePerMinute = sensitivePerMinute;
        this.uploadPerMinute = uploadPerMinute;
        this.generalPerMinute = generalPerMinute;
        this.actuatorHealthPerMinute = actuatorHealthPerMinute;
        this.actuatorPerMinute = actuatorPerMinute;
        this.maxBuckets = maxBuckets;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public int getActiveBucketCount() {
        return buckets.size();
    }

    public Tier resolveTier(String method, String rawPath) {
        if (method != null && "OPTIONS".equalsIgnoreCase(method)) {
            return Tier.EXEMPT;
        }

        String path = normalizePath(rawPath);
        if (path.isEmpty()) {
            return Tier.EXEMPT;
        }

        if ("/actuator/health".equals(path) || path.startsWith("/actuator/health/")) {
            return Tier.ACTUATOR_HEALTH;
        }

        if ("/actuator".equals(path) || path.startsWith("/actuator/")) {
            return Tier.ACTUATOR;
        }

        if (!path.startsWith("/api/")) {
            return Tier.EXEMPT;
        }

        if (EXEMPT_EXACT_PATHS.contains(path)
                || path.startsWith("/api/files/view/")
                || path.startsWith("/api/online/products/photos/")
                || path.startsWith("/swagger-ui/")
                || path.startsWith("/v3/api-docs/")) {
            return Tier.EXEMPT;
        }

        if (AUTH_STRICT_PATHS.contains(path)
                || ("POST".equalsIgnoreCase(method) && "/api/demo-requests".equals(path))) {
            return Tier.AUTH_STRICT;
        }

        if (LOGIN_PATHS.contains(path)) {
            return Tier.LOGIN;
        }

        if (SENSITIVE_PATHS.contains(path) || ONLINE_ORDER_PAYMENT_PATTERN.matcher(path).matches()) {
            return Tier.SENSITIVE;
        }

        if (UPLOAD_PATHS.contains(path)) {
            return Tier.UPLOAD;
        }

        return Tier.GENERAL;
    }

    public int getLimitForTier(Tier tier) {
        return switch (tier) {
            case AUTH_STRICT -> Math.max(1, authStrictPerMinute);
            case LOGIN -> Math.max(1, loginPerMinute);
            case SENSITIVE -> Math.max(1, sensitivePerMinute);
            case UPLOAD -> Math.max(1, uploadPerMinute);
            case GENERAL -> Math.max(1, generalPerMinute);
            case ACTUATOR_HEALTH -> Math.max(1, actuatorHealthPerMinute);
            case ACTUATOR -> Math.max(1, actuatorPerMinute);
            case EXEMPT -> 0;
        };
    }

    public RateLimitResult tryConsume(Tier tier, String clientKey) {
        if (!enabled || tier == null || tier == Tier.EXEMPT) {
            return RateLimitResult.unlimited();
        }

        String safeKey = (clientKey == null || clientKey.isBlank()) ? "ip:unknown" : clientKey;
        String bucketKey = tier.name() + ":" + safeKey;
        long nowNanos = System.nanoTime();
        long nowMillis = System.currentTimeMillis();

        TokenBucket bucket = buckets.get(bucketKey);
        if (bucket == null) {
            ensureCapacity(nowMillis);
            int limit = getLimitForTier(tier);
            bucket = buckets.computeIfAbsent(bucketKey, k -> new TokenBucket(limit, nowNanos, nowMillis));
        }

        return bucket.tryConsume(nowNanos, nowMillis);
    }

    @Scheduled(fixedRate = 300_000L)
    public void cleanupExpiredBuckets() {
        long cutoff = System.currentTimeMillis() - STALE_TTL_MILLIS;
        buckets.entrySet().removeIf(entry -> entry.getValue().getLastAccessMillis() < cutoff);
    }

    private void ensureCapacity(long nowMillis) {
        if (maxBuckets <= 0 || buckets.size() < maxBuckets) {
            return;
        }
        synchronized (evictionLock) {
            if (buckets.size() < maxBuckets) {
                return;
            }
            long cutoff = nowMillis - STALE_TTL_MILLIS;
            buckets.entrySet().removeIf(entry -> entry.getValue().getLastAccessMillis() < cutoff);

            if (buckets.size() >= maxBuckets) {
                int removeCount = Math.max(1, (int) Math.ceil(maxBuckets * 0.10));
                if (removeCount > buckets.size()) {
                    removeCount = buckets.size();
                }
                List<Map.Entry<String, TokenBucket>> oldest = buckets.entrySet().stream()
                    .sorted(Comparator.comparingLong(e -> e.getValue().getLastAccessMillis()))
                    .limit(removeCount)
                    .toList();
                for (Map.Entry<String, TokenBucket> entry : oldest) {
                    buckets.remove(entry.getKey(), entry.getValue());
                }
            }
        }
    }

    private String normalizePath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return "";
        }
        String path = rawPath.trim().toLowerCase();
        int queryIdx = path.indexOf('?');
        if (queryIdx >= 0) {
            path = path.substring(0, queryIdx);
        }
        while (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }
}
