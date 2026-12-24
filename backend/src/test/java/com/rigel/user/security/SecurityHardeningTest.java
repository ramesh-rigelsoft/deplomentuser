package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.util.Date;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.rigel.user.controller.OnlineOrderController;
import com.rigel.user.exception.UnauthorizedException;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;

class SecurityHardeningTest {

    private static final String TEST_SECRET_HEX =
        "6f9655cabe4fc36ca8f01d6c8606021e2b048c91ac0e4a7edda4875c86d3452c";

    private final AuthSecurityHelper helper = new AuthSecurityHelper();

    @AfterEach
    void cleanup() {
        SecurityContextHolder.clearContext();
    }

    private void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    private void authenticateAs(String username, Long ownerId, String... roles) {
        List<SimpleGrantedAuthority> authorities = java.util.Arrays.stream(roles)
            .map(SimpleGrantedAuthority::new)
            .toList();
        JwtUser jwtUser = new JwtUser(
            UserPayload.builder().ownerId(ownerId).branchCode("BR001").build(),
            username,
            "encoded",
            authorities,
            1,
            null
        );
        UsernamePasswordAuthenticationToken auth =
            new UsernamePasswordAuthenticationToken(username, null, authorities);
        auth.setDetails(jwtUser);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void inactiveUserJwtIsRejectedWith401() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        TokenBlacklistService blacklistService = new TokenBlacklistService();
        UserDetailService userDetailService = mock(UserDetailService.class);

        JwtUser disabledUser = new JwtUser(
            UserPayload.builder().ownerId(5L).branchCode("BR001").build(),
            "disabled@shop.com",
            "encoded",
            List.of(new SimpleGrantedAuthority("ROLE_ADMIN")),
            0, // inactive/disabled
            null
        );
        when(userDetailService.loadUserByUsername("disabled@shop.com")).thenReturn(disabledUser);

        String token = Jwts.builder()
            .setSubject("disabled@shop.com")
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + 3_600_000L))
            .signWith(jwtTokenUtil.getKey(), SignatureAlgorithm.HS256)
            .compact();

        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, blacklistService
        );

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/branch/search");
        req.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());

        assertEquals(401, res.getStatus());
        assertTrue(res.getContentAsString().contains("inactive or disabled"));
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void idorBlockedForOwnerAccessingAnotherOwner() {
        authenticateAs("owner1@shop.com", 1L, "admin", "ROLE_ADMIN");

        assertDoesNotThrow(() -> helper.requireOwnerAccess(1L));
        assertDoesNotThrow(() -> helper.requireAdminOwnerAccess(1L));
        assertThrows(AccessDeniedException.class, () -> helper.requireOwnerAccess(2L));
        assertThrows(AccessDeniedException.class, () -> helper.requireAdminOwnerAccess(2L));
        assertThrows(AccessDeniedException.class, () -> helper.requireOwnerAccess(null));
    }

    @Test
    void subUserCannotPerformAdminActions() {
        authenticateAs("staff@shop.com", 1L, "Operator", "ROLE_OPERATOR");

        assertDoesNotThrow(() -> helper.requireOwnerAccess(1L));
        assertThrows(AccessDeniedException.class, () -> helper.requireOwnerAccess(2L));
        assertThrows(AccessDeniedException.class, () -> helper.requireAdminOwnerAccess(1L));
        assertThrows(AccessDeniedException.class, () -> helper.requireAdminOrSuperAdmin());
    }

    @Test
    void superAdminAllowedAcrossOwners() {
        authenticateAs("superadmin", 99L, "SUPERADMIN", "ROLE_SUPERADMIN");

        assertDoesNotThrow(() -> helper.requireOwnerAccess(1L));
        assertDoesNotThrow(() -> helper.requireOwnerAccess(2L));
        assertDoesNotThrow(() -> helper.requireAdminOwnerAccess(1L));
        assertDoesNotThrow(() -> helper.requireAdminOrSuperAdmin());
    }

    @Test
    void unauthenticatedCallThrowsUnauthorized() {
        SecurityContextHolder.clearContext();
        assertThrows(UnauthorizedException.class, () -> helper.requireAdminOwnerAccess(1L));
        assertThrows(UnauthorizedException.class, () -> helper.requireOwnerAccess(1L));
    }

    @Test
    void onlineOrderControllerRejectsBlacklistedSuperAdminToken() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        TokenBlacklistService blacklistService = new TokenBlacklistService();

        String token = Jwts.builder()
            .setSubject("superadmin")
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + 3_600_000L))
            .signWith(jwtTokenUtil.getKey(), SignatureAlgorithm.HS256)
            .compact();
        blacklistService.blacklistToken(token, System.currentTimeMillis() + 3_600_000L);

        OnlineOrderController controller = new OnlineOrderController();
        setField(controller, "jwtConfig", jwtConfig);
        setField(controller, "tokenBlacklistService", blacklistService);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/online/dashboard");
        req.addHeader("Authorization", "Bearer " + token);

        UnauthorizedException ex = assertThrows(UnauthorizedException.class, () -> controller.getOnlineDashboard(req));
        assertTrue(ex.getMessage().contains("invalidated"));
    }
}
