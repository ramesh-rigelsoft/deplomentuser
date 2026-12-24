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

import com.rigel.user.controller.UserController;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.ActiveSessionConflictException;
import com.rigel.user.exception.TaskException;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;
import com.rigel.user.security.SingleSessionService.Scope;
import com.rigel.user.security.SingleSessionService.SessionInfo;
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
    void adminBlocksSecondDeviceAndCapturesDeviceMetadataAndRevokesViaOtpFlow() throws Exception {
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

        MockHttpServletRequest deviceAReq = new MockHttpServletRequest("POST", "/api/user/adminLogin");
        deviceAReq.addHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36");
        deviceAReq.addHeader("X-Forwarded-For", "198.51.100.42, 10.0.0.1");

        // 1. Device A logs in with metadata
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenA, exp, deviceAReq));
        SessionInfo info = singleSessionService.getActiveSessionInfo(Scope.ADMIN, "owner@shop.com");
        assertNotNull(info);
        assertEquals("Google Chrome", info.browser());
        assertEquals("Windows", info.os());
        assertEquals("Desktop", info.deviceType());
        assertEquals("198.51.100.42", info.ipAddress());
        assertTrue(info.deviceLabel().contains("Google Chrome on Windows"));

        // 2. Device B login is BLOCKED while Device A is active
        assertFalse(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenB, exp));

        // 3. Revoke active session (after Email OTP verification) -> blacklists old token hash immediately
        assertTrue(singleSessionService.revokeActiveSession(Scope.ADMIN, "owner@shop.com", blacklistService));
        assertTrue(blacklistService.isBlacklisted(tokenA));
        assertFalse(singleSessionService.hasActiveSession(Scope.ADMIN, "owner@shop.com"));

        // Old Token A gets 401
        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, blacklistService, singleSessionService
        );
        MockHttpServletRequest reqAAfter = new MockHttpServletRequest("POST", "/api/branch/search");
        reqAAfter.addHeader("Authorization", "Bearer " + tokenA);
        MockHttpServletResponse resAAfter = new MockHttpServletResponse();
        filter.doFilter(reqAAfter, resAAfter, new MockFilterChain());
        assertEquals(401, resAAfter.getStatus());
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // 4. Device B can now log in cleanly
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", tokenB, exp));
    }

    @Test
    void superAdminSecondLoginThrowsConflictExceptionWithSessionDetails() throws Exception {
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

        MockHttpServletRequest reqA = new MockHttpServletRequest("POST", "/api/superadmin/auth/login");
        reqA.addHeader("User-Agent", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1");
        reqA.setRemoteAddr("192.168.1.50");

        // 1. First login succeeds
        var first = service.login("superadmin", "Secret@123", reqA);
        String tokenA = String.valueOf(first.get("token"));
        assertNotNull(tokenA);

        // 2. Second login throws ActiveSessionConflictException with device details & masked email
        ActiveSessionConflictException ex = assertThrows(ActiveSessionConflictException.class,
            () -> service.login("superadmin", "Secret@123", null));
        assertTrue(ex.getMessage().contains("Already logged in on another device"));
        assertNotNull(ex.getSessionInfo());
        assertEquals("Mobile", ex.getSessionInfo().deviceType());
        assertEquals("iOS", ex.getSessionInfo().os());
        assertEquals("192.168.1.50", ex.getSessionInfo().ipAddress());
        assertEquals("s***@qunicapp.com", ex.getMaskedEmail());

        // 3. After logout, second login succeeds
        singleSessionService.clearSessionIfMatching(Scope.SUPERADMIN, "superadmin", tokenA);
        var second = service.login("superadmin", "Secret@123", null);
        String tokenB = String.valueOf(second.get("token"));
        assertNotEquals(tokenA, tokenB);
    }

    @Test
    void emailOtpIssuesSingleUseVerificationTokenAndMasksEmail() {
        EmailOtpService otpService = new EmailOtpService();
        String otp = otpService.generateOtp(Scope.ADMIN, "ramesh123@gmail.com|admin");
        assertEquals(6, otp.length());
        assertEquals("ra*****23@gmail.com", EmailOtpService.maskEmail("ramesh123@gmail.com|admin"));

        // Wrong OTP rejected
        assertThrows(TaskTitleException.class,
            () -> otpService.verifyOtpAndIssueToken(Scope.ADMIN, "ramesh123@gmail.com", "000000"));

        // Valid OTP issues one-time verification token
        String token = otpService.verifyOtpAndIssueToken(Scope.ADMIN, "ramesh123@gmail.com", otp);
        assertNotNull(token);

        // First consume succeeds; reuse fails
        assertTrue(otpService.consumeVerificationToken(Scope.ADMIN, "ramesh123@gmail.com|admin", token));
        assertFalse(otpService.consumeVerificationToken(Scope.ADMIN, "ramesh123@gmail.com|admin", token));

        // sessionActionToken works ONLY for logout-all, NOT for forgot-password verification
        String actionToken = otpService.issueSessionActionToken(Scope.ADMIN, "ramesh123@gmail.com|admin");
        EmailOtpService.SessionActionContext ctx = otpService.resolveSessionActionToken(actionToken);
        assertNotNull(ctx);
        assertEquals(Scope.ADMIN, ctx.scope());
        assertEquals("ramesh123@gmail.com|admin", ctx.accountKey());

        // Issuing a new token invalidates the previous token in reverse lookup
        String actionToken2 = otpService.issueSessionActionToken(Scope.ADMIN, "ramesh123@gmail.com|admin");
        assertNull(otpService.resolveSessionActionToken(actionToken));
        assertNotNull(otpService.resolveSessionActionToken(actionToken2));

        assertFalse(otpService.consumeVerificationToken(Scope.ADMIN, "ramesh123@gmail.com", actionToken2));
        assertTrue(otpService.consumeSessionActionToken(Scope.ADMIN, "ramesh123@gmail.com", actionToken2));
        assertFalse(otpService.consumeSessionActionToken(Scope.ADMIN, "ramesh123@gmail.com", actionToken2));
        assertNull(otpService.resolveSessionActionToken(actionToken2));
    }

    @Test
    @SuppressWarnings("unchecked")
    void activeSessionConflictResponseAlwaysMasksAccount() {
        SessionInfo info = new SessionInfo(
            "ADMIN",
            "rameshjavadeveloper.sb@gmail.com",
            "Desktop",
            "Microsoft Edge",
            "Windows",
            "Microsoft Edge on Windows (Desktop)",
            "223.188.95.177",
            "Chandigarh, India",
            "2026-12-24T15:09:45",
            System.currentTimeMillis(),
            System.currentTimeMillis() + 3_600_000L
        );
        ActiveSessionConflictException ex = new ActiveSessionConflictException(
            "Already logged in on another device.",
            info,
            "ra*****sb@gmail.com",
            "tok-123"
        );
        TaskException advice = new TaskException();
        var response = advice.activeSessionConflictException(ex);
        var body = response.getBody();
        assertNotNull(body);
        var data = (java.util.Map<String, Object>) body.get("data");
        assertEquals("ra*****sb@gmail.com", data.get("account"));
        assertEquals("ra*****sb@gmail.com", data.get("maskedEmail"));
        assertFalse(String.valueOf(data.get("account")).contains("rameshjavadeveloper"));
    }

    @Test
    void geoLocationFormatsPlaceNameWithoutDuplicatingCityAndRegion() {
        assertEquals("Chandigarh, India",
            GeoLocationService.formatPlaceName("Chandigarh", "Chandigarh", "India"));
        assertEquals("Mohali, Punjab, India",
            GeoLocationService.formatPlaceName("Mohali", "Punjab", "India"));
        assertEquals("India",
            GeoLocationService.formatPlaceName("", "", "India"));
    }

    @Test
    void singleSessionEnrichesPlaceNameViaGeoLocationService() throws Exception {
        GeoLocationService geoService = mock(GeoLocationService.class);
        when(geoService.getCached("198.51.100.42")).thenReturn(
            new GeoLocationService.GeoLocationResult("Mohali, Punjab, India", "198.51.100.42")
        );

        SingleSessionService service = new SingleSessionService();
        setField(service, "geoLocationService", geoService);

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/user/adminLogin");
        req.addHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0");
        req.addHeader("X-Forwarded-For", "198.51.100.42");

        assertTrue(service.tryRegisterSession(Scope.ADMIN, "owner@shop.com", "tokGeo",
            System.currentTimeMillis() + 60_000L, req));
        SessionInfo info = service.getActiveSessionInfo(Scope.ADMIN, "owner@shop.com");
        assertNotNull(info);
        assertEquals("Mohali, Punjab, India", info.location());
        assertEquals("198.51.100.42", info.ipAddress());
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

    @Test
    @SuppressWarnings("unchecked")
    void conflictStatusReflectsActiveSessionAndTokenExpiry() throws Exception {
        EmailOtpService emailOtpService = new EmailOtpService();
        SingleSessionService singleSessionService = new SingleSessionService();
        UserController controller = new UserController();
        setField(controller, "emailOtpService", emailOtpService);
        setField(controller, "singleSessionService", singleSessionService);

        // Missing or invalid token -> TOKEN_EXPIRED
        var missingBody = controller.checkConflictSessionStatus(null).getBody();
        var missingData = (java.util.Map<String, Object>) missingBody.get("data");
        assertEquals(false, missingData.get("active"));
        assertEquals("TOKEN_EXPIRED", missingData.get("reason"));

        var invalidBody = controller.checkConflictSessionStatus(java.util.Map.of("sessionActionToken", "bad-token")).getBody();
        var invalidData = (java.util.Map<String, Object>) invalidBody.get("data");
        assertEquals(false, invalidData.get("active"));
        assertEquals("TOKEN_EXPIRED", invalidData.get("reason"));

        // Register active session + issue token -> active: true
        long exp = System.currentTimeMillis() + 60_000L;
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", "tok-active", exp));
        String actionToken = emailOtpService.issueSessionActionToken(Scope.ADMIN, "owner@shop.com|admin");

        var activeBody = controller.checkConflictSessionStatus(java.util.Map.of("sessionActionToken", actionToken)).getBody();
        var activeData = (java.util.Map<String, Object>) activeBody.get("data");
        assertEquals(true, activeData.get("active"));
        assertEquals("ADMIN", activeData.get("scope"));

        // Revoke active session -> SESSION_ENDED
        assertTrue(singleSessionService.revokeActiveSession(Scope.ADMIN, "owner@shop.com", new TokenBlacklistService()));
        var endedBody = controller.checkConflictSessionStatus(java.util.Map.of("sessionActionToken", actionToken)).getBody();
        var endedData = (java.util.Map<String, Object>) endedBody.get("data");
        assertEquals(false, endedData.get("active"));
        assertEquals("SESSION_ENDED", endedData.get("reason"));
        assertEquals("ADMIN", endedData.get("scope"));

        // Re-register session and consume action token -> TOKEN_EXPIRED
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", "tok-active-2", exp));
        assertTrue(emailOtpService.consumeSessionActionToken(Scope.ADMIN, "owner@shop.com", actionToken));
        var consumedBody = controller.checkConflictSessionStatus(java.util.Map.of("sessionActionToken", actionToken)).getBody();
        var consumedData = (java.util.Map<String, Object>) consumedBody.get("data");
        assertEquals(false, consumedData.get("active"));
        assertEquals("TOKEN_EXPIRED", consumedData.get("reason"));
    }

    @Test
    void sessionStatusEndpointAllowedWhileActiveAndBlockedAfterRevoke() throws Exception {
        JwtConfig jwtConfig = new JwtConfig(TEST_SECRET_HEX, 86_400L);
        setField(jwtConfig, "header", "Authorization");
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);
        TokenBlacklistService blacklistService = new TokenBlacklistService();
        SingleSessionService singleSessionService = new SingleSessionService();
        UserDetailService userDetailService = mock(UserDetailService.class);

        JwtUser adminUser = buildUser("owner@shop.com", 10L, "admin", "ROLE_ADMIN");
        when(userDetailService.loadUserByUsername("owner@shop.com")).thenReturn(adminUser);

        String token = jwtTokenUtil.generateToken(adminUser, null, false);
        long exp = System.currentTimeMillis() + 3_600_000L;
        assertTrue(singleSessionService.tryRegisterSession(Scope.ADMIN, "owner@shop.com|admin", token, exp));

        JwtTokenAuthenticationFilter filter = new JwtTokenAuthenticationFilter(
            jwtConfig, userDetailService, jwtTokenUtil, blacklistService, singleSessionService
        );

        MockHttpServletRequest reqOk = new MockHttpServletRequest("GET", "/api/user/auth/session/status");
        reqOk.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse resOk = new MockHttpServletResponse();
        filter.doFilter(reqOk, resOk, new MockFilterChain());
        assertEquals(200, resOk.getStatus());
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());

        SecurityContextHolder.clearContext();
        assertTrue(singleSessionService.revokeActiveSession(Scope.ADMIN, "owner@shop.com", blacklistService));

        MockHttpServletRequest reqRevoked = new MockHttpServletRequest("GET", "/api/user/auth/session/status");
        reqRevoked.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse resRevoked = new MockHttpServletResponse();
        filter.doFilter(reqRevoked, resRevoked, new MockFilterChain());
        assertEquals(401, resRevoked.getStatus());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void jwtTokenIncludesUserIdAlongsideOwnerIdAndBranchCode() {
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 86_400L);

        // 1. Sub-user (POS/Branch login): ownerId=10, userId=25, branchCode=BRT00101
        JwtUser subUser = new JwtUser(
            UserPayload.builder().ownerId(10L).userId(25L).branchCode("BRT00101").build(),
            "staff@shop.com",
            "encoded",
            java.util.List.of(new SimpleGrantedAuthority("Operator"), new SimpleGrantedAuthority("ROLE_OPERATOR")),
            1,
            null
        );
        String staffToken = jwtTokenUtil.generateToken(subUser, null, true);
        var staffClaims = io.jsonwebtoken.Jwts.parserBuilder()
            .setSigningKey(jwtTokenUtil.getKey()).build().parseClaimsJws(staffToken).getBody();
        assertEquals(10L, ((Number) staffClaims.get(JwtTokenUtil.CLAIM_OWNER_ID)).longValue());
        assertEquals(25L, ((Number) staffClaims.get(JwtTokenUtil.CLAIM_USER_ID)).longValue());
        assertEquals("BRT00101", staffClaims.get(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertEquals("10", staffClaims.getId()); // jti preserved as ownerId
        assertEquals(25L, jwtTokenUtil.getUserPayloadFromToken(staffToken).getUserId());
        assertEquals("25", jwtTokenUtil.getUserIdFromToken(staffToken));

        // 2. Admin (web login, includeBranchAndAppInfo=false): ownerId=10, userId=10, no branchCode
        JwtUser adminUser = new JwtUser(
            UserPayload.builder().ownerId(10L).userId(10L).branchCode("BRT00101").build(),
            "owner@shop.com",
            "encoded",
            java.util.List.of(new SimpleGrantedAuthority("admin"), new SimpleGrantedAuthority("ROLE_ADMIN")),
            1,
            null
        );
        String adminToken = jwtTokenUtil.generateToken(adminUser, null, false);
        var adminClaims = io.jsonwebtoken.Jwts.parserBuilder()
            .setSigningKey(jwtTokenUtil.getKey()).build().parseClaimsJws(adminToken).getBody();
        assertEquals(10L, ((Number) adminClaims.get(JwtTokenUtil.CLAIM_OWNER_ID)).longValue());
        assertEquals(10L, ((Number) adminClaims.get(JwtTokenUtil.CLAIM_USER_ID)).longValue());
        assertNull(adminClaims.get(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertEquals("10", jwtTokenUtil.getUserIdFromToken(adminToken));

        // 3. SuperAdmin: userId=1
        JwtUser superAdminUser = new JwtUser(
            UserPayload.builder().ownerId(1L).userId(1L).build(),
            "superadmin",
            "encoded",
            java.util.List.of(new SimpleGrantedAuthority("ROLE_SUPERADMIN"), new SimpleGrantedAuthority("SUPERADMIN")),
            1,
            null
        );
        String saToken = jwtTokenUtil.generateToken(superAdminUser, null, true);
        var saClaims = io.jsonwebtoken.Jwts.parserBuilder()
            .setSigningKey(jwtTokenUtil.getKey()).build().parseClaimsJws(saToken).getBody();
        assertEquals(1L, ((Number) saClaims.get(JwtTokenUtil.CLAIM_USER_ID)).longValue());
        assertEquals("1", jwtTokenUtil.getUserIdFromToken(saToken));
    }
}
