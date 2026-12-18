package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Collections;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.controller.UserController;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.dao.IUserDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.LoginRequest;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.ILowStockAlertService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.IUserService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;

public class JwtTokenUtilPayloadTest {

    private static final String TEST_SECRET_HEX =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    private JwtTokenUtil jwtTokenUtil;

    @BeforeEach
    public void setUp() {
        jwtTokenUtil = new JwtTokenUtil(TEST_SECRET_HEX, 3600000L);
    }

    private Claims parseRawClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(jwtTokenUtil.getKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private JwtUser buildRegularJwtUser(long ownerId, String branchCode, String username) {
        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        authorities.add(new SimpleGrantedAuthority("admin"));
        return new JwtUser(
                UserPayload.builder().ownerId(ownerId).branchCode(branchCode).build(),
                username,
                "pass",
                authorities,
                1,
                null
        );
    }

    @Test
    public void testRegularLoginTokenStoresAllHeadersAndBranchCode() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Device-Id", "dev-123");
        request.addHeader("deviceId", "dev-fallback");
        request.addHeader("X-OS-Name", "Windows 11");
        request.addHeader("X-App-Version", "2.4.1");
        request.addHeader("X-App-Id", "1");
        request.addHeader("clientIP", "10.20.30.40");
        request.addHeader("ownerId", "42");
        request.addHeader("branchCode", "BR007");

        JwtUser jwtUser = buildRegularJwtUser(42L, "BR001", "user@test.com");
        String token = jwtTokenUtil.generateToken(jwtUser, request);

        Claims claims = parseRawClaims(token);
        assertEquals("42", claims.getId());
        assertEquals("user@test.com", claims.getSubject());
        assertEquals(42L, ((Number) claims.get(JwtTokenUtil.CLAIM_OWNER_ID)).longValue());
        assertEquals("BR007", claims.get(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertEquals("1", claims.get(JwtTokenUtil.CLAIM_APP_ID));
        assertEquals("2.4.1", claims.get(JwtTokenUtil.CLAIM_APP_VERSION));
        assertEquals("dev-123", claims.get(JwtTokenUtil.CLAIM_DEVICE_ID));
        assertEquals("Windows 11", claims.get(JwtTokenUtil.CLAIM_OS_NAME));
        assertEquals("10.20.30.40", claims.get(JwtTokenUtil.CLAIM_CLIENT_IP));

        UserPayload parsed = jwtTokenUtil.getUserPayloadFromToken(token);
        assertEquals(42L, parsed.getOwnerId());
        assertEquals("BR007", parsed.getBranchCode());
        assertEquals("1", parsed.getAppId());
        assertEquals("2.4.1", parsed.getAppVersion());
        assertEquals("dev-123", parsed.getDeviceId());
        assertEquals("Windows 11", parsed.getOsName());
        assertEquals("10.20.30.40", parsed.getClientIp());
    }

    @Test
    public void testAdminLoginTokenExcludesBranchCodeDeviceAppIdAndAppVersion() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Device-Id", "dev-admin");
        request.addHeader("X-OS-Name", "macOS");
        request.addHeader("X-App-Version", "3.0.0");
        request.addHeader("appId", "4");
        request.addHeader("clientIP", "192.168.1.10");
        request.addHeader("ownerId", "99");
        request.addHeader("branchCode", "BR999");

        JwtUser jwtUser = buildRegularJwtUser(99L, "BR001", "admin@test.com");
        String token = jwtTokenUtil.generateToken(jwtUser, request, false);

        Claims claims = parseRawClaims(token);
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_DEVICE_ID));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_APP_ID));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_APP_VERSION));
        assertEquals(99L, ((Number) claims.get(JwtTokenUtil.CLAIM_OWNER_ID)).longValue());
        assertEquals("macOS", claims.get(JwtTokenUtil.CLAIM_OS_NAME));
        assertEquals("192.168.1.10", claims.get(JwtTokenUtil.CLAIM_CLIENT_IP));

        UserPayload parsed = jwtTokenUtil.getUserPayloadFromToken(token);
        assertNull(parsed.getBranchCode());
        assertNull(parsed.getDeviceId());
        assertNull(parsed.getAppId());
        assertNull(parsed.getAppVersion());
        assertEquals(99L, parsed.getOwnerId());
        assertEquals("macOS", parsed.getOsName());
        assertEquals("192.168.1.10", parsed.getClientIp());
    }

    @Test
    public void testSuperAdminTokenExcludesAllLoginHeadersAndBranchCode() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Device-Id", "dev-sa");
        request.addHeader("X-OS-Name", "Linux");
        request.addHeader("X-App-Version", "1.0.0");
        request.addHeader("X-App-Id", "4");
        request.addHeader("clientIP", "127.0.0.1");
        request.addHeader("ownerId", "777");
        request.addHeader("branchCode", "BR_SA");

        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_SUPERADMIN"));
        authorities.add(new SimpleGrantedAuthority("SUPERADMIN"));

        JwtUser superAdminUser = new JwtUser(
                UserPayload.builder().ownerId(1L).build(),
                "superadmin",
                "secret",
                authorities,
                1,
                null
        );

        String token = jwtTokenUtil.generateToken(superAdminUser, request);
        Claims claims = parseRawClaims(token);

        assertEquals("1", claims.getId());
        assertEquals("superadmin", claims.getSubject());
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_OWNER_ID));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_APP_ID));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_APP_VERSION));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_DEVICE_ID));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_OS_NAME));
        assertFalse(claims.containsKey(JwtTokenUtil.CLAIM_CLIENT_IP));
    }

    @Test
    public void testHeaderFallbacksAndNullRequestSafety() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("deviceId", "fallback-device-only");
        request.addHeader("ownerId", "0");
        request.setRemoteAddr("172.16.0.5");

        JwtUser jwtUser = buildRegularJwtUser(55L, "BR055", "fallback@test.com");
        String token = jwtTokenUtil.generateToken(jwtUser, request);

        UserPayload parsed = jwtTokenUtil.getUserPayloadFromToken(token);
        assertEquals(55L, parsed.getOwnerId());
        assertEquals("BR055", parsed.getBranchCode());
        assertEquals("fallback-device-only", parsed.getDeviceId());
        assertEquals("172.16.0.5", parsed.getClientIp());

        String nullReqToken = jwtTokenUtil.generateToken(jwtUser, null);
        UserPayload nullReqParsed = jwtTokenUtil.getUserPayloadFromToken(nullReqToken);
        assertEquals(55L, nullReqParsed.getOwnerId());
        assertEquals("BR055", nullReqParsed.getBranchCode());
        assertNull(nullReqParsed.getDeviceId());
    }

    @Test
    public void testUserDetailServiceLoadsSuperAdminWithoutNpe() {
        IUserDao userDao = mock(IUserDao.class);
        ISuperAdminDao superAdminDao = mock(ISuperAdminDao.class);

        SuperAdmin sa = SuperAdmin.builder()
                .id(7)
                .username("superadmin")
                .email("superadmin@qunicapp.com")
                .password("encoded")
                .role("SUPERADMIN")
                .status(1)
                .build();

        when(userDao.findUserByEmailId("superadmin", 0L)).thenReturn(null);
        when(userDao.findUserByEmailId("superadmin|admin", 0L)).thenReturn(null);
        when(superAdminDao.findByUsername("superadmin")).thenReturn(sa);

        UserDetailService service = new UserDetailService(userDao);
        ReflectionTestUtils.setField(service, "superAdminDao", superAdminDao);

        UserDetails details = service.loadUserByUsername("superadmin");
        assertNotNull(details);
        assertTrue(details instanceof JwtUser);
        JwtUser jwtUser = (JwtUser) details;
        assertEquals(7L, jwtUser.getOwnerId().getOwnerId());
        assertNull(jwtUser.getOwnerId().getBranchCode());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testUserControllerAdminLoginExcludesBranchCodeWhileLoginAndEmployeeLoginIncludeIt() {
        UserController controller = new UserController();
        IUserService userService = mock(IUserService.class);
        UserDetailsService userDetailsService = mock(UserDetailsService.class);
        IRolesManagementService rolesManagementService = mock(IRolesManagementService.class);
        ISubscriptionPlanService subscriptionPlanService = mock(ISubscriptionPlanService.class);
        ILanguageService languageService = mock(ILanguageService.class);
        ILowStockAlertService lowStockAlertService = mock(ILowStockAlertService.class);

        ReflectionTestUtils.setField(controller, "userService", userService);
        ReflectionTestUtils.setField(controller, "userDetailsService", userDetailsService);
        ReflectionTestUtils.setField(controller, "jwtTokenUtil", jwtTokenUtil);
        ReflectionTestUtils.setField(controller, "rolesManagementService", rolesManagementService);
        ReflectionTestUtils.setField(controller, "subscriptionPlanService", subscriptionPlanService);
        ReflectionTestUtils.setField(controller, "languageService", languageService);
        ReflectionTestUtils.setField(controller, "lowStockAlertService", lowStockAlertService);
        ReflectionTestUtils.setField(controller, "objectMapper", new ObjectMapper());

        User adminUser = new User();
        adminUser.setId(10L);
        adminUser.setOwnerId(10L);
        adminUser.setEmail_id("owner@test.com|admin");
        adminUser.setRole("admin");
        adminUser.setBranchCode("BR_USER");
        adminUser.setStatus(1);
        adminUser.setPassword(User.PASSWORD_ENCODER.encode("pass123"));

        when(userService.findUserByEmailId(eq("owner@test.com|admin"), eq(0L))).thenReturn(adminUser);
        when(userService.findUserByEmailId(eq("owner@test.com"), eq(0L))).thenReturn(adminUser);
        when(userService.findUserById(eq(10L))).thenReturn(adminUser);

        JwtUser loadedJwtUser = buildRegularJwtUser(10L, "BR_USER", "owner@test.com");
        when(userDetailsService.loadUserByUsername(eq("owner@test.com|admin"))).thenReturn(loadedJwtUser);
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(Collections.emptyList());
        when(languageService.resolveLanguage(any(), any())).thenReturn(Collections.emptyMap());
        when(lowStockAlertService.getAlerts(eq(10L), any())).thenReturn(Collections.emptyList());

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Device-Id", "dev-hdr");
        request.addHeader("deviceId", "dev-hdr");
        request.addHeader("X-OS-Name", "Win11");
        request.addHeader("X-App-Id", "1");
        request.addHeader("X-App-Version", "1.2.3");
        request.addHeader("clientIP", "10.0.0.2");
        request.addHeader("ownerId", "10");
        request.addHeader("branchCode", "BR_HDR");

        LoginRequest reqBody = new LoginRequest();
        reqBody.setUsername("owner@test.com");
        reqBody.setPassword("pass123");
        reqBody.setOwnerId(10L);
        reqBody.setBranchCode("BR_BODY");
        reqBody.setDeviceId("dev-body");
        reqBody.setAppId("2");
        reqBody.setAppVersion("9.9.9");

        // 1. adminLogin must exclude branchCode, deviceId, appId, appVersion from token
        ResponseEntity<Map<String, Object>> adminResp = controller.adminLogin(reqBody, request);
        Map<String, Object> adminData = (Map<String, Object>) adminResp.getBody().get("data");
        String adminToken = (String) adminData.get("access_token");
        Claims adminClaims = parseRawClaims(adminToken);
        assertFalse(adminClaims.containsKey(JwtTokenUtil.CLAIM_BRANCH_CODE));
        assertFalse(adminClaims.containsKey(JwtTokenUtil.CLAIM_DEVICE_ID));
        assertFalse(adminClaims.containsKey(JwtTokenUtil.CLAIM_APP_ID));
        assertFalse(adminClaims.containsKey(JwtTokenUtil.CLAIM_APP_VERSION));
        assertEquals("Win11", adminClaims.get(JwtTokenUtil.CLAIM_OS_NAME));
        assertEquals("10.0.0.2", adminClaims.get(JwtTokenUtil.CLAIM_CLIENT_IP));
        assertEquals(10L, ((Number) adminClaims.get(JwtTokenUtil.CLAIM_OWNER_ID)).longValue());

        // 2. login must include branchCode, deviceId, appId, appVersion and all headers
        ResponseEntity<Map<String, Object>> loginResp = controller.login(reqBody, request);
        Map<String, Object> loginData = (Map<String, Object>) loginResp.getBody().get("data");
        String loginToken = (String) loginData.get("access_token");
        UserPayload loginPayload = jwtTokenUtil.getUserPayloadFromToken(loginToken);
        assertEquals("BR_HDR", loginPayload.getBranchCode());
        assertEquals("dev-hdr", loginPayload.getDeviceId());
        assertEquals("1", loginPayload.getAppId());
        assertEquals("1.2.3", loginPayload.getAppVersion());
        assertEquals("Win11", loginPayload.getOsName());
        assertEquals("10.0.0.2", loginPayload.getClientIp());
        assertEquals(10L, loginPayload.getOwnerId());

        // 3. employee-login must include branchCode, deviceId, appId, appVersion from headers
        ResponseEntity<Map<String, Object>> empResp = controller.employeeLogin(reqBody, request);
        Map<String, Object> empData = (Map<String, Object>) empResp.getBody().get("data");
        String empToken = (String) empData.get("access_token");
        UserPayload empPayload = jwtTokenUtil.getUserPayloadFromToken(empToken);
        assertEquals("BR_HDR", empPayload.getBranchCode());
        assertEquals("dev-hdr", empPayload.getDeviceId());
        assertEquals("1", empPayload.getAppId());
        assertEquals("1.2.3", empPayload.getAppVersion());
        assertEquals(10L, empPayload.getOwnerId());

        // 4. login & employee-login fallback to LoginRequest body when deviceId/appId/appVersion headers are absent
        MockHttpServletRequest bodyFallbackRequest = new MockHttpServletRequest();
        bodyFallbackRequest.addHeader("X-OS-Name", "Android");
        bodyFallbackRequest.addHeader("clientIP", "10.0.0.9");

        ResponseEntity<Map<String, Object>> loginBodyResp = controller.login(reqBody, bodyFallbackRequest);
        Map<String, Object> loginBodyData = (Map<String, Object>) loginBodyResp.getBody().get("data");
        UserPayload loginBodyPayload = jwtTokenUtil.getUserPayloadFromToken((String) loginBodyData.get("access_token"));
        assertEquals("BR_BODY", loginBodyPayload.getBranchCode());
        assertEquals("dev-body", loginBodyPayload.getDeviceId());
        assertEquals("2", loginBodyPayload.getAppId());
        assertEquals("9.9.9", loginBodyPayload.getAppVersion());

        ResponseEntity<Map<String, Object>> empBodyResp = controller.employeeLogin(reqBody, bodyFallbackRequest);
        Map<String, Object> empBodyData = (Map<String, Object>) empBodyResp.getBody().get("data");
        UserPayload empBodyPayload = jwtTokenUtil.getUserPayloadFromToken((String) empBodyData.get("access_token"));
        assertEquals("BR_BODY", empBodyPayload.getBranchCode());
        assertEquals("dev-body", empBodyPayload.getDeviceId());
        assertEquals("2", empBodyPayload.getAppId());
        assertEquals("9.9.9", empBodyPayload.getAppVersion());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testMandatoryOwnerIdBranchCodeDeviceIdExceptAdminLogin() {
        UserController controller = new UserController();
        IUserService userService = mock(IUserService.class);
        UserDetailsService userDetailsService = mock(UserDetailsService.class);
        IRolesManagementService rolesManagementService = mock(IRolesManagementService.class);
        ISubscriptionPlanService subscriptionPlanService = mock(ISubscriptionPlanService.class);
        ILanguageService languageService = mock(ILanguageService.class);
        ILowStockAlertService lowStockAlertService = mock(ILowStockAlertService.class);

        ReflectionTestUtils.setField(controller, "userService", userService);
        ReflectionTestUtils.setField(controller, "userDetailsService", userDetailsService);
        ReflectionTestUtils.setField(controller, "jwtTokenUtil", jwtTokenUtil);
        ReflectionTestUtils.setField(controller, "rolesManagementService", rolesManagementService);
        ReflectionTestUtils.setField(controller, "subscriptionPlanService", subscriptionPlanService);
        ReflectionTestUtils.setField(controller, "languageService", languageService);
        ReflectionTestUtils.setField(controller, "lowStockAlertService", lowStockAlertService);
        ReflectionTestUtils.setField(controller, "objectMapper", new ObjectMapper());

        User adminUser = new User();
        adminUser.setId(10L);
        adminUser.setOwnerId(10L);
        adminUser.setEmail_id("owner@test.com|admin");
        adminUser.setRole("admin");
        adminUser.setStatus(1);
        adminUser.setPassword(User.PASSWORD_ENCODER.encode("pass123"));

        when(userService.findUserByEmailId(eq("owner@test.com|admin"), eq(0L))).thenReturn(adminUser);
        when(userService.findUserByEmailId(eq("owner@test.com"), eq(0L))).thenReturn(adminUser);
        when(userService.findUserById(eq(10L))).thenReturn(adminUser);
        when(userDetailsService.loadUserByUsername(eq("owner@test.com|admin")))
                .thenReturn(buildRegularJwtUser(10L, null, "owner@test.com"));
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(Collections.emptyList());
        when(languageService.resolveLanguage(any(), any())).thenReturn(Collections.emptyMap());
        when(lowStockAlertService.getAlerts(eq(10L), any())).thenReturn(Collections.emptyList());

        LoginRequest minimalBody = new LoginRequest();
        minimalBody.setUsername("owner@test.com");
        minimalBody.setPassword("pass123");

        // 1. adminLogin must succeed WITHOUT ownerId, branchCode, or deviceId
        ResponseEntity<Map<String, Object>> adminResp = controller.adminLogin(minimalBody, new MockHttpServletRequest());
        assertEquals(200, adminResp.getStatusCode().value());

        // 2. login must reject when ownerId, branchCode, or deviceId is missing
        TaskTitleException exAllMissing = assertThrows(TaskTitleException.class,
                () -> controller.login(minimalBody, new MockHttpServletRequest()));
        assertTrue(exAllMissing.getMessage().contains("ownerId"));
        assertTrue(exAllMissing.getMessage().contains("branchCode"));
        assertTrue(exAllMissing.getMessage().contains("deviceId"));

        MockHttpServletRequest missingDeviceReq = new MockHttpServletRequest();
        missingDeviceReq.addHeader("ownerId", "10");
        missingDeviceReq.addHeader("branchCode", "BR001");
        TaskTitleException exMissingDevice = assertThrows(TaskTitleException.class,
                () -> controller.login(minimalBody, missingDeviceReq));
        assertTrue(exMissingDevice.getMessage().contains("deviceId"));

        MockHttpServletRequest missingBranchReq = new MockHttpServletRequest();
        missingBranchReq.addHeader("ownerId", "10");
        missingBranchReq.addHeader("X-Device-Id", "dev-1");
        TaskTitleException exMissingBranch = assertThrows(TaskTitleException.class,
                () -> controller.login(minimalBody, missingBranchReq));
        assertTrue(exMissingBranch.getMessage().contains("branchCode"));

        MockHttpServletRequest zeroOwnerReq = new MockHttpServletRequest();
        zeroOwnerReq.addHeader("ownerId", "0");
        zeroOwnerReq.addHeader("branchCode", "BR001");
        zeroOwnerReq.addHeader("X-Device-Id", "dev-1");
        TaskTitleException exZeroOwner = assertThrows(TaskTitleException.class,
                () -> controller.login(minimalBody, zeroOwnerReq));
        assertTrue(exZeroOwner.getMessage().contains("ownerId"));

        // 3. employee-login must reject when missing and succeed when all 3 are supplied via headers
        assertThrows(TaskTitleException.class,
                () -> controller.employeeLogin(minimalBody, missingDeviceReq));

        MockHttpServletRequest validHeaderReq = new MockHttpServletRequest();
        validHeaderReq.addHeader("ownerId", "10");
        validHeaderReq.addHeader("branchCode", "BR001");
        validHeaderReq.addHeader("X-Device-Id", "dev-emp-1");
        ResponseEntity<Map<String, Object>> empResp = controller.employeeLogin(minimalBody, validHeaderReq);
        assertEquals(200, empResp.getStatusCode().value());
        Map<String, Object> empData = (Map<String, Object>) empResp.getBody().get("data");
        UserPayload empPayload = jwtTokenUtil.getUserPayloadFromToken((String) empData.get("access_token"));
        assertEquals(10L, empPayload.getOwnerId());
        assertEquals("BR001", empPayload.getBranchCode());
        assertEquals("dev-emp-1", empPayload.getDeviceId());
    }
}
