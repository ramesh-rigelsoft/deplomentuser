package com.rigel.user.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Memory-bounded strict single-device session registry for Admin and SuperAdmin accounts.
 * Stores device/browser/OS/IP/login-time metadata so login conflicts can show exactly where
 * the account is currently active, and supports Email-OTP verified session revocation.
 */
@Service
public class SingleSessionService {

    public enum Scope {
        ADMIN,
        SUPERADMIN
    }

    public record SessionInfo(
        String scope,
        String account,
        String deviceType,
        String browser,
        String os,
        String deviceLabel,
        String ipAddress,
        String location,
        String loginAt,
        long loginAtMillis,
        long expiresAtMillis
    ) {}

    public record ActiveSession(String tokenHash, long expiresAtMillis, SessionInfo sessionInfo) {}

    private static final int MAX_ACTIVE_SESSIONS = 50_000;

    private final ConcurrentHashMap<String, ActiveSession> activeSessions = new ConcurrentHashMap<>();
    private final Object evictionLock = new Object();

    @Autowired(required = false)
    private GeoLocationService geoLocationService;

    public boolean hasActiveSession(Scope scope, String accountKey) {
        return getActiveSessionInfo(scope, accountKey) != null;
    }

    public SessionInfo getActiveSessionInfo(Scope scope, String accountKey) {
        if (scope == null) {
            return null;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return null;
        }
        String compositeKey = scope.name() + ":" + normalizedAccount;
        ActiveSession active = activeSessions.get(compositeKey);
        if (active == null) {
            return null;
        }
        if (active.expiresAtMillis() <= System.currentTimeMillis()) {
            activeSessions.remove(compositeKey, active);
            return null;
        }
        SessionInfo info = active.sessionInfo();
        if (info != null && geoLocationService != null && isFallbackLocation(info.location())) {
            GeoLocationService.GeoLocationResult geo = geoLocationService.resolve(info.ipAddress());
            if (geo != null && !geo.placeName().isBlank()) {
                String updatedIp = (geo.resolvedIp() != null && !geo.resolvedIp().isBlank()
                        && geoLocationService.isPrivateOrLocalIp(info.ipAddress()))
                    ? geo.resolvedIp()
                    : info.ipAddress();
                SessionInfo enriched = new SessionInfo(
                    info.scope(),
                    info.account(),
                    info.deviceType(),
                    info.browser(),
                    info.os(),
                    info.deviceLabel(),
                    updatedIp,
                    geo.placeName(),
                    info.loginAt(),
                    info.loginAtMillis(),
                    info.expiresAtMillis()
                );
                activeSessions.replace(compositeKey, active,
                    new ActiveSession(active.tokenHash(), active.expiresAtMillis(), enriched));
                return enriched;
            }
        }
        return info;
    }

    private boolean isFallbackLocation(String location) {
        return location == null
            || location.isBlank()
            || location.startsWith("Local Network")
            || location.startsWith("IP ")
            || "Unknown Location".equalsIgnoreCase(location);
    }

    public boolean tryRegisterSession(Scope scope, String accountKey, String rawToken, long expiresAtMillis) {
        return tryRegisterSession(scope, accountKey, rawToken, expiresAtMillis, null);
    }

    public boolean tryRegisterSession(
            Scope scope,
            String accountKey,
            String rawToken,
            long expiresAtMillis,
            HttpServletRequest request) {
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
        SessionInfo info = buildSessionInfo(scope, normalizedAccount, request, now, expiresAtMillis);
        ensureActiveCapacity(now);

        AtomicBoolean registered = new AtomicBoolean(false);
        activeSessions.compute(compositeKey, (k, existing) -> {
            if (existing != null && existing.expiresAtMillis() > now) {
                return existing;
            }
            registered.set(true);
            return new ActiveSession(newHash, expiresAtMillis, info);
        });
        if (registered.get() && geoLocationService != null && isFallbackLocation(info.location())) {
            String ipForLookup = info.ipAddress();
            CompletableFuture.runAsync(() -> {
                GeoLocationService.GeoLocationResult geo = geoLocationService.resolve(ipForLookup);
                if (geo != null && !geo.placeName().isBlank()) {
                    activeSessions.computeIfPresent(compositeKey, (k, cur) -> {
                        if (!cur.tokenHash().equals(newHash) || cur.sessionInfo() == null) {
                            return cur;
                        }
                        SessionInfo curInfo = cur.sessionInfo();
                        String updatedIp = (geo.resolvedIp() != null && !geo.resolvedIp().isBlank()
                                && geoLocationService.isPrivateOrLocalIp(curInfo.ipAddress()))
                            ? geo.resolvedIp()
                            : curInfo.ipAddress();
                        SessionInfo enriched = new SessionInfo(
                            curInfo.scope(),
                            curInfo.account(),
                            curInfo.deviceType(),
                            curInfo.browser(),
                            curInfo.os(),
                            curInfo.deviceLabel(),
                            updatedIp,
                            geo.placeName(),
                            curInfo.loginAt(),
                            curInfo.loginAtMillis(),
                            curInfo.expiresAtMillis()
                        );
                        return new ActiveSession(cur.tokenHash(), cur.expiresAtMillis(), enriched);
                    });
                }
            });
        }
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

    public boolean revokeActiveSession(Scope scope, String accountKey, TokenBlacklistService blacklistService) {
        if (scope == null) {
            return false;
        }
        String normalizedAccount = normalizeAccountKey(accountKey);
        if (normalizedAccount.isEmpty()) {
            return false;
        }
        ActiveSession removed = activeSessions.remove(scope.name() + ":" + normalizedAccount);
        if (removed == null) {
            return false;
        }
        if (blacklistService != null) {
            blacklistService.blacklistHash(removed.tokenHash(), removed.expiresAtMillis());
        }
        return true;
    }

    public int getActiveSessionCount() {
        return activeSessions.size();
    }

    @Scheduled(fixedRate = 300_000L)
    public void cleanupExpired() {
        long now = System.currentTimeMillis();
        activeSessions.entrySet().removeIf(e -> e.getValue().expiresAtMillis() <= now);
    }

    private SessionInfo buildSessionInfo(
            Scope scope,
            String normalizedAccount,
            HttpServletRequest request,
            long loginAtMillis,
            long expiresAtMillis) {
        String userAgent = request != null ? request.getHeader("User-Agent") : null;
        String browser = detectBrowser(userAgent);
        String os = detectOs(userAgent);
        String deviceType = detectDeviceType(userAgent);
        String deviceLabel = browser + " on " + os + " (" + deviceType + ")";
        String ipAddress = extractClientIp(request);
        String location = formatLocation(ipAddress);
        if (geoLocationService != null) {
            GeoLocationService.GeoLocationResult cachedGeo = geoLocationService.getCached(ipAddress);
            if (cachedGeo != null && !cachedGeo.placeName().isBlank()) {
                location = cachedGeo.placeName();
                if (cachedGeo.resolvedIp() != null && !cachedGeo.resolvedIp().isBlank()
                        && geoLocationService.isPrivateOrLocalIp(ipAddress)) {
                    ipAddress = cachedGeo.resolvedIp();
                }
            }
        }
        String loginAt = LocalDateTime.now().toString();

        return new SessionInfo(
            scope.name(),
            normalizedAccount,
            deviceType,
            browser,
            os,
            deviceLabel,
            ipAddress,
            location,
            loginAt,
            loginAtMillis,
            expiresAtMillis
        );
    }

    private String detectBrowser(String ua) {
        if (ua == null || ua.isBlank()) {
            return "Unknown Browser";
        }
        String lower = ua.toLowerCase();
        if (lower.contains("edg/") || lower.contains("edge/")) {
            return "Microsoft Edge";
        }
        if (lower.contains("opr/") || lower.contains("opera")) {
            return "Opera";
        }
        if (lower.contains("chrome/") || lower.contains("crios/")) {
            return "Google Chrome";
        }
        if (lower.contains("firefox/") || lower.contains("fxios/")) {
            return "Mozilla Firefox";
        }
        if (lower.contains("safari/")) {
            return "Safari";
        }
        return "Web Browser";
    }

    private String detectOs(String ua) {
        if (ua == null || ua.isBlank()) {
            return "Unknown OS";
        }
        String lower = ua.toLowerCase();
        if (lower.contains("windows")) {
            return "Windows";
        }
        if (lower.contains("android")) {
            return "Android";
        }
        if (lower.contains("iphone") || lower.contains("ipad") || lower.contains("ipod")) {
            return "iOS";
        }
        if (lower.contains("mac os x") || lower.contains("macintosh")) {
            return "macOS";
        }
        if (lower.contains("linux")) {
            return "Linux";
        }
        return "Unknown OS";
    }

    private String detectDeviceType(String ua) {
        if (ua == null || ua.isBlank()) {
            return "Desktop";
        }
        String lower = ua.toLowerCase();
        if (lower.contains("ipad") || lower.contains("tablet")) {
            return "Tablet";
        }
        if (lower.contains("mobi") || lower.contains("android") || lower.contains("iphone") || lower.contains("ipod")) {
            return "Mobile";
        }
        return "Desktop";
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "Unknown";
        }
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            for (String part : forwardedFor.split(",")) {
                String candidate = part.trim();
                if (!candidate.isEmpty()) {
                    return candidate;
                }
            }
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        String remote = request.getRemoteAddr();
        return (remote != null && !remote.isBlank()) ? remote.trim() : "Unknown";
    }

    private String formatLocation(String ip) {
        if (ip == null || ip.isBlank() || "Unknown".equalsIgnoreCase(ip)) {
            return "Unknown Location";
        }
        if ("127.0.0.1".equals(ip)
                || "0:0:0:0:0:0:0:1".equals(ip)
                || "::1".equals(ip)
                || ip.startsWith("192.168.")
                || ip.startsWith("10.")
                || ip.startsWith("172.16.")
                || ip.startsWith("172.17.")
                || ip.startsWith("172.18.")
                || ip.startsWith("172.19.")
                || ip.startsWith("172.2")) {
            return "Local Network (" + ip + ")";
        }
        return "IP " + ip;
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
