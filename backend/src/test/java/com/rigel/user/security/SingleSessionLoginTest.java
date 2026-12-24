package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;
import com.rigel.user.security.SingleSessionService.Scope;
import com.rigel.user.serviceimpl.SuperAdminServiceImpl;

class SingleSessionLoginTest {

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

    private JwtUser buildUser(String username, Long ownerId, String... roles) {
        return new JwtUser(
            UserPayload.builder().ownerId(ownerId).branchCode("BR001").build(),
            username,
            "encoded",
            java.util.Arrays.stream(roles).map(SimpleGrantedAuthority::new).toList(),
            1,
            null
        );
    }

    @Test
    void adminBlocksSecondDeviceUntilFirstDeviceLogsOut() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        TokenBlacklistService blacklistService = new TokenBlacklistService();
        SingleSessionService singleSessionService = new SingleSessionService();
        UserDetailService userDetailService = mock(UserDetailService.class);

        JwtUser adminUser = buildUser("owner@shop.com", 10L, "admin", "ROLE_ADMIN");
        when(userDetailService.loadUserByUsername("owner@shop.com")).thenReturn(adminUser);

        String tokenA = jwtTokenUtil.generateToken(adminUser, null, false);
        String tokenB = jwtTokenUtil.generateToken(adminUser, null, false);
        assertNotEquals(tokenA, tokenB);

        long exp = System.currentTimeMillis() + 3_600_000L;

        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, blacklistService, singleSessionService
        );

        // 1. Device A logs in successfully
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenA, exp));
        assertTrue(singleSessionService.hasActiveSession(Scope.ADMIN, "owner@shop.com"));

        // 2. Device B login is BLOCKED while Device A is active
        assertFalse(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenB, exp));

        // 3. Device A token remains completely active
        MockHttpServletRequest reqA = new MockHttpServletRequest("POST", "/api/branch/search");
        reqA.addHeader("Authorization", "Bearer " + tokenA);
        MockHttpServletResponse resA = new MockHttpServletResponse();
        filter.doFilter(reqA, resA, new MockFilterChain());
        assertEquals(200, resA.getStatus());
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());

        // 4. Device A logs out -> Token A blacklisted & session cleared
        blacklistService.blacklistToken(tokenA, exp);
        singleSessionService.clearSessionIfMatching(Scope.ADMIN, "owner@shop.com", tokenA);
        assertFalse(singleSessionService.hasActiveSession(Scope.ADMIN, "owner@shop.com"));

        // Token A is now rejected with 401
        MockHttpServletRequest reqAAfter = new MockHttpServletRequest("POST", "/api/branch/search");
        reqAAfter.addHeader("Authorization", "Bearer " + tokenA);
        MockHttpServletResponse resAAfter = new MockHttpServletResponse();
        filter.doFilter(reqAAfter, resAAfter, new MockFilterChain());
        assertEquals(401, resAAfter.getStatus());
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // 5. Now Device B can log in cleanly!
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenB, exp));
        MockHttpServletRequest reqB = new MockHttpServletRequest("POST", "/api/branch/search");
        reqB.addHeader("Authorization", "Bearer " + tokenB);
        MockHttpServletResponse resB = new MockHttpServletResponse();
        filter.doFilter(reqB, resB, new MockFilterChain());
        assertEquals(200, resB.getStatus());
    }

    @Test
    void superAdminSecondLoginThrowsAlreadyLoggedInUntilLogout() throws Exception {
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        SingleSessionService singleSessionService = new SingleSessionService();
        ISuperAdminDao superAdminDao = mock(ISuperAdminDao.class);

        String encodedPwd = User.PASSWORD_ENCODER.encode("Secret@123");
        when(superAdminDao.findByUsername("superadmin")).thenReturn(
            SuperAdmin.builder()
                .id(1)
                .username("superadmin")
                .email("sa@qunicapp.com")
                .password(encodedPwd)
                .status(1)
                .build()
        );

        SuperAdminServiceImpl service = new SuperAdminServiceImpl();
        setField(service, "superAdminDao", superAdminDao);
        setField(service, "jwtTokenUtil", jwtTokenUtil);
        setField(service, "singleSessionService", singleSessionService);

        // 1. First login succeeds
        var first = service.login("superadmin", "Secret@123", null);
        String tokenA = String.valueOf(first.get("token"));
        assertNotNull(tokenA);
        assertTrue(singleSessionService.hasActiveSession(Scope.SUPERADMIN, "superadmin"));

        // 2. Second login is rejected with "Already logged in on another device"
        TaskTitleException ex = assertThrows(TaskTitleException.class,
            () -> service.login("superadmin", "Secret@123", null));
        assertTrue(ex.getMessage().contains("Already logged in on another device"));

        // First token stays valid
        assertTrue(singleSessionService.isActiveSessionValid(Scope.SUPERADMIN, "superadmin", tokenA));

        // 3. After logout, second login succeeds
        singleSessionService.clearSessionIfMatching(Scope.SUPERADMIN, "superadmin", tokenA);
        var second = service.login("superadmin", "Secret@123", null);
        String tokenB = String.valueOf(second.get("token"));
        assertNotEquals(tokenA, tokenB);
    }

    @Test
    void expiredSessionAllowsNewLoginAutomatically() {
        SingleSessionService service = new SingleSessionService();
        long shortExp = System.currentTimeMillis() + 50L;
        assertTrue(service.tryRegisterSession(Scope.ADMIN, "a@b.com", "tok1", shortExp));
        assertTrue(service.hasActiveSession(Scope.ADMIN, "a@b.com"));

        try {
            Thread.sleep(80L);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
        assertFalse(service.hasActiveSession(Scope.ADMIN, "a@b.com"));
        assertTrue(service.tryRegisterSession(Scope.ADMIN, "a@b.com", "tok2", System.currentTimeMillis() + 60_000L));
    }

    @Test
    void subUserTokensAreNotAffectedByAdminSingleSession() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        SingleSessionService singleSessionService = new SingleSessionService();
        UserDetailService userDetailService = mock(UserDetailService.class);

        JwtUser operator = buildUser("staff@shop.com", 10L, "Operator", "ROLE_OPERATOR");
        when(userDetailService.loadUserByUsername("staff@shop.com")).thenReturn(operator);

        String staffToken = jwtTokenUtil.generateToken(operator, null, false);
        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, null, singleSessionService
        );

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/access/fetch");
        req.addHeader("Authorization", "Bearer " + staffToken);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());

        assertEquals(200, res.getStatus());
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
    }
}
