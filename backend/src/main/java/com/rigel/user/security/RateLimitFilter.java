package com.rigel.user.security;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.rigel.user.security.RateLimitService.RateLimitResult;
import com.rigel.user.security.RateLimitService.Tier;

/**
 * Servlet filter applying tiered rate limits inside the Spring Security filter chain.
 * Intentionally NOT annotated with @Component so Spring Boot does not double-register it.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(RateLimitFilter.class);

    private final RateLimitService rateLimitService;

    public RateLimitFilter(RateLimitService rateLimitService) {
        this.rateLimitService = rateLimitService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {

        if (!rateLimitService.isEnabled()) {
            chain.doFilter(request, response);
            return;
        }

        String method = request.getMethod();
        String path = request.getRequestURI();
        Tier tier = rateLimitService.resolveTier(method, path);

        if (tier == Tier.EXEMPT) {
            chain.doFilter(request, response);
            return;
        }

        String clientKey = resolveClientKey(tier, request);
        RateLimitResult result = rateLimitService.tryConsume(tier, clientKey);

        response.setHeader("X-RateLimit-Limit", String.valueOf(result.limit()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(result.remaining()));

        if (!result.allowed()) {
            long retryAfter = result.retryAfterSeconds();
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setContentType("application/json;charset=UTF-8");

            String json = "{\"status\":\"TOO_MANY_REQUESTS\",\"code\":\"429\","
                + "\"message\":\"Too many requests. Please wait " + retryAfter
                + " second(s) and try again.\","
                + "\"retryAfterSeconds\":" + retryAfter + "}";

            response.getWriter().write(json);
            response.getWriter().flush();
            logger.warn("Rate limit exceeded: tier={}, key={}, path={}", tier, clientKey, path);
            return;
        }

        chain.doFilter(request, response);
    }

    private String resolveClientKey(Tier tier, HttpServletRequest request) {
        // Login, OTP strict, and actuator tiers are always IP-scoped
        if (tier == Tier.AUTH_STRICT
                || tier == Tier.LOGIN
                || tier == Tier.ACTUATOR_HEALTH
                || tier == Tier.ACTUATOR) {
            return "ip:" + extractClientIp(request);
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null
                && auth.isAuthenticated()
                && auth.getName() != null
                && !auth.getName().isBlank()
                && !"anonymousUser".equalsIgnoreCase(auth.getName())) {
            return "user:" + auth.getName().trim().toLowerCase();
        }

        return "ip:" + extractClientIp(request);
    }

    private String extractClientIp(HttpServletRequest request) {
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

        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? remoteAddr.trim() : "unknown";
    }
}
