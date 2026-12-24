package com.rigel.user.security;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Resolves IP addresses to human-readable place names (City, State, Country)
 * with a bounded 24-hour in-memory cache and strict 2-second HTTP timeout.
 */
@Service
public class GeoLocationService {

    private static final Logger logger = LoggerFactory.getLogger(GeoLocationService.class);

    public record GeoLocationResult(String placeName, String resolvedIp) {}

    private record CacheEntry(GeoLocationResult result, long expiresAtMillis) {}

    private static final long CACHE_TTL_MILLIS = 24 * 60 * 60 * 1000L; // 24 hours
    private static final int MAX_CACHE_ENTRIES = 10_000;
    private static final Duration TIMEOUT = Duration.ofSeconds(2);
    private static final String LOCAL_CACHE_KEY = "__LOCAL__";

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(TIMEOUT)
        .build();

    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public GeoLocationResult getCached(String rawIp) {
        String key = buildCacheKey(rawIp);
        CacheEntry entry = cache.get(key);
        if (entry == null) {
            return null;
        }
        if (entry.expiresAtMillis() <= System.currentTimeMillis()) {
            cache.remove(key, entry);
            return null;
        }
        return entry.result();
    }

    public GeoLocationResult resolve(String rawIp) {
        String key = buildCacheKey(rawIp);
        GeoLocationResult cached = getCached(rawIp);
        if (cached != null) {
            return cached;
        }

        try {
            boolean local = isPrivateOrLocalIp(rawIp);
            String url = local
                ? "http://ip-api.com/json/?fields=status,city,regionName,country,query"
                : "http://ip-api.com/json/" + rawIp.trim() + "?fields=status,city,regionName,country,query";

            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(TIMEOUT)
                .GET()
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200 || response.body() == null) {
                return null;
            }

            JSONObject json = new JSONObject(response.body());
            if (!"success".equalsIgnoreCase(json.optString("status"))) {
                return null;
            }

            String city = json.optString("city", "").trim();
            String region = json.optString("regionName", "").trim();
            String country = json.optString("country", "").trim();
            String resolvedIp = json.optString("query", rawIp != null ? rawIp.trim() : "").trim();
            String placeName = formatPlaceName(city, region, country);

            if (placeName.isEmpty()) {
                return null;
            }

            GeoLocationResult result = new GeoLocationResult(placeName, resolvedIp);
            if (cache.size() >= MAX_CACHE_ENTRIES) {
                cleanupExpired();
            }
            cache.put(key, new CacheEntry(result, System.currentTimeMillis() + CACHE_TTL_MILLIS));
            return result;
        } catch (Exception e) {
            logger.debug("IP geolocation lookup failed for {}: {}", rawIp, e.getMessage());
            return null;
        }
    }

    public static String formatPlaceName(String city, String region, String country) {
        List<String> parts = new ArrayList<>(3);
        if (city != null && !city.isBlank()) {
            parts.add(city.trim());
        }
        if (region != null && !region.isBlank()
                && parts.stream().noneMatch(p -> p.equalsIgnoreCase(region.trim()))) {
            parts.add(region.trim());
        }
        if (country != null && !country.isBlank()
                && parts.stream().noneMatch(p -> p.equalsIgnoreCase(country.trim()))) {
            parts.add(country.trim());
        }
        return String.join(", ", parts);
    }

    public boolean isPrivateOrLocalIp(String ip) {
        if (ip == null || ip.isBlank() || "Unknown".equalsIgnoreCase(ip.trim())) {
            return true;
        }
        String clean = ip.trim();
        return "127.0.0.1".equals(clean)
            || "0:0:0:0:0:0:0:1".equals(clean)
            || "::1".equals(clean)
            || clean.startsWith("192.168.")
            || clean.startsWith("10.")
            || clean.startsWith("172.16.")
            || clean.startsWith("172.17.")
            || clean.startsWith("172.18.")
            || clean.startsWith("172.19.")
            || clean.startsWith("172.2")
            || clean.startsWith("172.30.")
            || clean.startsWith("172.31.");
    }

    @Scheduled(fixedRate = 3_600_000L)
    public void cleanupExpired() {
        long now = System.currentTimeMillis();
        cache.entrySet().removeIf(e -> e.getValue().expiresAtMillis() <= now);
    }

    private String buildCacheKey(String rawIp) {
        return isPrivateOrLocalIp(rawIp) ? LOCAL_CACHE_KEY : rawIp.trim();
    }
}
