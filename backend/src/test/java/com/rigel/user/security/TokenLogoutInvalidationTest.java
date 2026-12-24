package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.util.Date;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.rigel.user.controller.UserController;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;

class TokenLogoutInvalidationTest {

    private static final String TEST_SECRET_HEX =
        "6f9655cabe4fc36ca8f01d6c8606021e2b048c91ac0e4a7edda4875c86d3452c";

    @AfterEach
    void cleanup() {
        SecurityContextHolder.clearContext();
    }

    private void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    private String mintToken(JwtTokenUtil jwtTokenUtil, String subject, long ttlMillis) {
        Date now = new Date();
        return Jwts.builder()
            .setSubject(subject)
            .setIssuedAt(now)
            .setExpiration(new Date(now.getTime() + ttlMillis))
            .signWith(jwtTokenUtil.getKey(), SignatureAlgorithm.HS256)
            .compact();
    }

    @Test
    void logoutBlacklistsTokenAndBlocksSubsequentProtectedCalls() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");

        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        TokenBlacklistService blacklistService = new TokenBlacklistService();
        UserDetailService userDetailService = mock(UserDetailService.class);

        JwtUser jwtUser = new JwtUser(
            UserPayload.builder().ownerId(10L).branchCode("BR001").build(),
            "owner@shop.com",
            "encoded",
            List.of(new SimpleGrantedAuthority("ROLE_ADMIN")),
            1,
            null
        );
        when(userDetailService.loadUserByUsername("owner@shop.com")).thenReturn(jwtUser);

        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, blacklistService
        );

        String token = mintToken(jwtTokenUtil, "owner@shop.com", 3_600_000L);

        // 1. Before logout: token authenticates successfully
        MockHttpServletRequest beforeReq = new MockHttpServletRequest("POST", "/api/access/fetch");
        beforeReq.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse beforeRes = new MockHttpServletResponse();
        filter.doFilter(beforeReq, beforeRes, new MockFilterChain());
        assertEquals(200, beforeRes.getStatus());
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals("owner@shop.com", SecurityContextHolder.getContext().getAuthentication().getName());

        // 2. Call UserController.logout
        UserController controller = new UserController();
        setField(controller, "jwtTokenUtil", jwtTokenUtil);
        setField(controller, "jwtConfig", jwtConfig);
        setField(controller, "tokenBlacklistService", blacklistService);
        setField(controller, "userDetailService", userDetailService);

        MockHttpServletRequest logoutReq = new MockHttpServletRequest("POST", "/api/user/logout");
        logoutReq.addHeader("Authorization", "Bearer " + token);
        ResponseEntity<Map<String, Object>> logoutRes = controller.logout(logoutReq);

        assertEquals(200, logoutRes.getStatusCode().value());
        assertEquals("200", logoutRes.getBody().get("code"));
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) logoutRes.getBody().get("data");
        assertEquals(Boolean.TRUE, data.get("tokenInvalidated"));
        assertTrue(blacklistService.isBlacklisted(token));
        verify(userDetailService).evictUserFromCache("owner@shop.com");

        // 3. After logout: reusing same token on protected endpoint returns 401
        MockHttpServletRequest afterReq = new MockHttpServletRequest("POST", "/api/access/fetch");
        afterReq.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse afterRes = new MockHttpServletResponse();
        filter.doFilter(afterReq, afterRes, new MockFilterChain());
        assertEquals(401, afterRes.getStatus());
        assertTrue(afterRes.getContentAsString().contains("Session expired or logged out"));
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // 4. Reusing revoked token on login or logout stays allowed (passthrough, unauthenticated)
        for (String path : new String[] { "/api/user/login", "/api/user/logout" }) {
            MockHttpServletRequest passReq = new MockHttpServletRequest("POST", path);
            passReq.addHeader("Authorization", "Bearer " + token);
            MockHttpServletResponse passRes = new MockHttpServletResponse();
            filter.doFilter(passReq, passRes, new MockFilterChain());
            assertEquals(200, passRes.getStatus(), path + " should pass through even with revoked token");
            assertNull(SecurityContextHolder.getContext().getAuthentication());
        }
    }

    @Test
    void blacklistEvictsExpiredEntriesCleanly() {
        TokenBlacklistService service = new TokenBlacklistService();
        String alreadyExpired = "expired.token.value";
        String shortLived = "short.lived.token";

        // Already expired token is ignored
        service.blacklistToken(alreadyExpired, System.currentTimeMillis() - 1000L);
        assertFalse(service.isBlacklisted(alreadyExpired));
        assertEquals(0, service.getActiveBlacklistSize());

        // Valid future token is blacklisted, then removed after expiry
        service.blacklistToken(shortLived, System.currentTimeMillis() + 50L);
        assertTrue(service.isBlacklisted(shortLived));
        assertEquals(1, service.getActiveBlacklistSize());

        try {
            Thread.sleep(80L);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
        service.cleanupExpired();
        assertFalse(service.isBlacklisted(shortLived));
        assertEquals(0, service.getActiveBlacklistSize());
    }
}
