package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import com.rigel.user.security.RateLimitService.Tier;

class RateLimitFilterTest {

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private RateLimitService defaultService() {
        return new RateLimitService(true, 10, 30, 40, 30, 180, 50_000);
    }

    @Test
    void authStrictAllowsTenAndRejectsEleventhWith429() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(defaultService());

        for (int i = 1; i <= 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/user/send/otp");
            req.setRemoteAddr("10.0.0.5");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());

            assertEquals(200, res.getStatus(), "Request " + i + " should be allowed");
            assertEquals("10", res.getHeader("X-RateLimit-Limit"));
            assertEquals(String.valueOf(10 - i), res.getHeader("X-RateLimit-Remaining"));
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/user/send/otp");
        blockedReq.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());

        assertEquals(429, blockedRes.getStatus());
        assertEquals("10", blockedRes.getHeader("X-RateLimit-Limit"));
        assertEquals("0", blockedRes.getHeader("X-RateLimit-Remaining"));
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertTrue(Long.parseLong(blockedRes.getHeader("Retry-After")) >= 1L);
        assertTrue(blockedRes.getContentAsString().contains("\"code\":\"429\""));
        assertTrue(blockedRes.getContentAsString().contains("TOO_MANY_REQUESTS"));
    }

    @Test
    void loginAllowsThirtyPerIpAndRejectsThirtyFirst() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(defaultService());

        for (int i = 1; i <= 30; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/user/login");
            req.setRemoteAddr("192.168.1.20");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus(), "Login request " + i + " should be allowed");
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/user/login");
        blockedReq.setRemoteAddr("192.168.1.20");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());

        assertEquals(429, blockedRes.getStatus());
        assertEquals("30", blockedRes.getHeader("X-RateLimit-Limit"));
    }

    @Test
    void authenticatedUsersSharingSameIpGetSeparateGeneralQuotas() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(defaultService());

        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("userA@shop.com", null, java.util.List.of())
        );

        for (int i = 1; i <= 180; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/access/fetch");
            req.setRemoteAddr("203.0.113.10");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        // 181st request for userA is blocked
        MockHttpServletRequest blockedA = new MockHttpServletRequest("POST", "/api/access/fetch");
        blockedA.setRemoteAddr("203.0.113.10");
        MockHttpServletResponse resA = new MockHttpServletResponse();
        filter.doFilter(blockedA, resA, new MockFilterChain());
        assertEquals(429, resA.getStatus());

        // userB behind the exact same shop Wi-Fi IP still has full quota
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("userB@shop.com", null, java.util.List.of())
        );
        MockHttpServletRequest reqB = new MockHttpServletRequest("POST", "/api/access/fetch");
        reqB.setRemoteAddr("203.0.113.10");
        MockHttpServletResponse resB = new MockHttpServletResponse();
        filter.doFilter(reqB, resB, new MockFilterChain());
        assertEquals(200, resB.getStatus());
        assertEquals("180", resB.getHeader("X-RateLimit-Limit"));
        assertEquals("179", resB.getHeader("X-RateLimit-Remaining"));
    }

    @Test
    void exemptPathsAndOptionsPreflightAreNeverRateLimited() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(true, 1, 1, 1, 1, 1, 100));

        String[][] cases = {
            { "POST", "/api/payment/razorpay/webhook" },
            { "POST", "/api/user/razorpay/webhook" },
            { "GET", "/api/files/view/logo.png" },
            { "OPTIONS", "/api/user/login" },
        };

        for (String[] c : cases) {
            for (int i = 0; i < 5; i++) {
                MockHttpServletRequest req = new MockHttpServletRequest(c[0], c[1]);
                req.setRemoteAddr("10.1.1.1");
                MockHttpServletResponse res = new MockHttpServletResponse();
                filter.doFilter(req, res, new MockFilterChain());
                assertEquals(200, res.getStatus(), c[0] + " " + c[1] + " should stay exempt");
            }
        }
    }

    @Test
    void xForwardedForSeparatesProxiedClients() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new RateLimitService(true, 1, 1, 1, 1, 1, 100));

        MockHttpServletRequest req1 = new MockHttpServletRequest("POST", "/api/user/send/otp");
        req1.setRemoteAddr("127.0.0.1");
        req1.addHeader("X-Forwarded-For", "198.51.100.1, 10.0.0.1");
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        filter.doFilter(req1, res1, new MockFilterChain());
        assertEquals(200, res1.getStatus());

        // Same client IP again -> 429
        MockHttpServletRequest req1Again = new MockHttpServletRequest("POST", "/api/user/send/otp");
        req1Again.setRemoteAddr("127.0.0.1");
        req1Again.addHeader("X-Forwarded-For", "198.51.100.1, 10.0.0.1");
        MockHttpServletResponse res1Again = new MockHttpServletResponse();
        filter.doFilter(req1Again, res1Again, new MockFilterChain());
        assertEquals(429, res1Again.getStatus());

        // Different proxied client IP behind same reverse proxy -> 200
        MockHttpServletRequest req2 = new MockHttpServletRequest("POST", "/api/user/send/otp");
        req2.setRemoteAddr("127.0.0.1");
        req2.addHeader("X-Forwarded-For", "198.51.100.2, 10.0.0.1");
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        filter.doFilter(req2, res2, new MockFilterChain());
        assertEquals(200, res2.getStatus());
    }

    @Test
    void actuatorHealthAndOtherActuatorEndpointsAreRateLimitedPerIp() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(defaultService());

        for (int i = 1; i <= 60; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/actuator/health");
            req.setRemoteAddr("10.2.0.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus(), "Health request " + i + " should be allowed");
        }
        MockHttpServletRequest blockedHealth = new MockHttpServletRequest("GET", "/actuator/health");
        blockedHealth.setRemoteAddr("10.2.0.1");
        MockHttpServletResponse blockedHealthRes = new MockHttpServletResponse();
        filter.doFilter(blockedHealth, blockedHealthRes, new MockFilterChain());
        assertEquals(429, blockedHealthRes.getStatus());
        assertEquals("60", blockedHealthRes.getHeader("X-RateLimit-Limit"));

        for (int i = 1; i <= 20; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/actuator/serverStatus");
            req.setRemoteAddr("10.2.0.2");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus(), "serverStatus request " + i + " should be allowed");
        }
        MockHttpServletRequest blockedStatus = new MockHttpServletRequest("GET", "/actuator/serverStatus");
        blockedStatus.setRemoteAddr("10.2.0.2");
        MockHttpServletResponse blockedStatusRes = new MockHttpServletResponse();
        filter.doFilter(blockedStatus, blockedStatusRes, new MockFilterChain());
        assertEquals(429, blockedStatusRes.getStatus());
        assertEquals("20", blockedStatusRes.getHeader("X-RateLimit-Limit"));
    }

    @Test
    void maxBucketsCapPreventsUnboundedMemoryGrowth() {
        RateLimitService service = new RateLimitService(true, 10, 30, 40, 30, 180, 100);
        for (int i = 0; i < 250; i++) {
            service.tryConsume(Tier.GENERAL, "ip:10.0.0." + i);
        }
        assertTrue(service.getActiveBucketCount() <= 100,
            "Active bucket count should not exceed maxBuckets=100, was " + service.getActiveBucketCount());
    }
}
