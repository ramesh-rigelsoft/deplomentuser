package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.controller.SuperAdminController;
import com.rigel.user.controller.UserController;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.LoginRequest;
import com.rigel.user.model.User;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.ILowStockAlertService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.ISuperAdminService;
import com.rigel.user.service.IUserService;

public class CaptchaServiceTest {

    private CaptchaService captchaService;

    @BeforeEach
    public void setUp() {
        captchaService = new CaptchaService();
    }

    @Test
    public void testGenerateAndVerifyCaptchaOneTimeAndCaseInsensitive() {
        Map<String, Object> generated = captchaService.generateCaptcha();
        String captchaId = (String) generated.get("captchaId");
        String captchaImage = (String) generated.get("captchaImage");

        assertNotNull(captchaId);
        assertNotNull(captchaImage);
        assertTrue(captchaImage.startsWith("data:image/svg+xml;base64,"));
        assertFalse(generated.containsKey("code"));

        String code = captchaService.getCodeForTest(captchaId);
        assertNotNull(code);
        assertEquals(6, code.length());

        // Case-insensitive verification succeeds
        captchaService.verifyCaptcha(captchaId, code.toLowerCase());

        // Replay must fail (one-time use)
        assertThrows(TaskTitleException.class, () -> captchaService.verifyCaptcha(captchaId, code));
    }

    @Test
    public void testGenerateAndVerifyCheckboxChallenge() {
        Map<String, Object> generated = captchaService.generateCheckboxChallenge();
        String captchaId = (String) generated.get("captchaId");
        String verificationToken = (String) generated.get("verificationToken");

        assertNotNull(captchaId);
        assertNotNull(verificationToken);

        // First verification succeeds
        captchaService.verifyCaptcha(captchaId, verificationToken);

        // Replay must fail (one-time use)
        assertThrows(TaskTitleException.class,
                () -> captchaService.verifyCaptcha(captchaId, verificationToken));
    }

    @Test
    public void testMissingOrWrongCaptchaThrowsException() {
        assertThrows(TaskTitleException.class, () -> captchaService.verifyCaptcha("", "ABC123"));
        assertThrows(TaskTitleException.class, () -> captchaService.verifyCaptcha("id", ""));

        Map<String, Object> generated = captchaService.generateCaptcha();
        String captchaId = (String) generated.get("captchaId");
        assertThrows(TaskTitleException.class, () -> captchaService.verifyCaptcha(captchaId, "WRONGG"));

        // Even after wrong attempt, entry is consumed so replay fails
        String code = captchaService.getCodeForTest(captchaId);
        assertThrows(TaskTitleException.class, () -> captchaService.verifyCaptcha(captchaId, code));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testAdminLoginRequiresValidCaptcha() {
        UserController controller = new UserController();
        IUserService userService = mock(IUserService.class);
        UserDetailsService userDetailsService = mock(UserDetailsService.class);
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", 3600000L);
        IRolesManagementService rolesManagementService = mock(IRolesManagementService.class);
        ISubscriptionPlanService subscriptionPlanService = mock(ISubscriptionPlanService.class);
        ILanguageService languageService = mock(ILanguageService.class);
        ILowStockAlertService lowStockAlertService = mock(ILowStockAlertService.class);
        CredentialCryptoUtil cryptoUtil = CredentialCryptoUtil.defaultInstance();

        ReflectionTestUtils.setField(controller, "userService", userService);
        ReflectionTestUtils.setField(controller, "userDetailsService", userDetailsService);
        ReflectionTestUtils.setField(controller, "jwtTokenUtil", jwtTokenUtil);
        ReflectionTestUtils.setField(controller, "rolesManagementService", rolesManagementService);
        ReflectionTestUtils.setField(controller, "subscriptionPlanService", subscriptionPlanService);
        ReflectionTestUtils.setField(controller, "languageService", languageService);
        ReflectionTestUtils.setField(controller, "lowStockAlertService", lowStockAlertService);
        ReflectionTestUtils.setField(controller, "objectMapper", new ObjectMapper());
        ReflectionTestUtils.setField(controller, "credentialCryptoUtil", cryptoUtil);
        ReflectionTestUtils.setField(controller, "captchaService", captchaService);

        User adminUser = new User();
        adminUser.setId(30L);
        adminUser.setOwnerId(30L);
        adminUser.setEmail_id("cap@test.com|admin");
        adminUser.setRole("admin");
        adminUser.setStatus(1);
        adminUser.setPassword(User.PASSWORD_ENCODER.encode("Secret@123"));

        when(userService.findUserByEmailId(eq("cap@test.com|admin"), eq(0L))).thenReturn(adminUser);
        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        JwtUser jwtUser = new JwtUser(
                UserPayload.builder().ownerId(30L).build(),
                "cap@test.com",
                "encoded",
                authorities,
                1,
                null);
        when(userDetailsService.loadUserByUsername(eq("cap@test.com|admin"))).thenReturn(jwtUser);
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(Collections.emptyList());
        when(languageService.resolveLanguage(any(), any())).thenReturn(Collections.emptyMap());
        when(lowStockAlertService.getAlerts(eq(30L), any())).thenReturn(Collections.emptyList());

        LoginRequest missingCaptcha = new LoginRequest();
        missingCaptcha.setUsername(cryptoUtil.encrypt("cap@test.com"));
        missingCaptcha.setPassword(cryptoUtil.encrypt("Secret@123"));
        assertThrows(TaskTitleException.class,
                () -> controller.adminLogin(missingCaptcha, new MockHttpServletRequest()));

        ResponseEntity<Map<String, Object>> captchaResp = controller.generateCaptcha();
        Map<String, Object> capData = (Map<String, Object>) captchaResp.getBody().get("data");
        String captchaId = (String) capData.get("captchaId");
        String code = captchaService.getCodeForTest(captchaId);

        LoginRequest validReq = new LoginRequest();
        validReq.setUsername(cryptoUtil.encrypt("cap@test.com"));
        validReq.setPassword(cryptoUtil.encrypt("Secret@123"));
        validReq.setCaptchaId(captchaId);
        validReq.setCaptchaText(code);

        ResponseEntity<Map<String, Object>> loginResp = controller.adminLogin(validReq, new MockHttpServletRequest());
        assertEquals(200, loginResp.getStatusCode().value());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testSuperAdminControllerRequiresValidCaptcha() {
        SuperAdminController controller = new SuperAdminController();
        ISuperAdminService superAdminService = mock(ISuperAdminService.class);
        ReflectionTestUtils.setField(controller, "superAdminService", superAdminService);
        ReflectionTestUtils.setField(controller, "captchaService", captchaService);

        Map<String, String> missingReq = new HashMap<>();
        missingReq.put("username", "superadmin");
        missingReq.put("password", "SuperAdmin@123");
        assertThrows(TaskTitleException.class,
                () -> controller.login(missingReq, new MockHttpServletRequest()));

        ResponseEntity<Map<String, Object>> captchaResp = controller.generateCaptcha();
        Map<String, Object> capData = (Map<String, Object>) captchaResp.getBody().get("data");
        String captchaId = (String) capData.get("captchaId");
        String code = captchaService.getCodeForTest(captchaId);

        Map<String, Object> mockAuthData = new HashMap<>();
        mockAuthData.put("token", "sa.jwt.token");
        when(superAdminService.login(eq("superadmin"), eq("SuperAdmin@123"), any())).thenReturn(mockAuthData);

        Map<String, String> validReq = new HashMap<>();
        validReq.put("username", "superadmin");
        validReq.put("password", "SuperAdmin@123");
        validReq.put("captchaId", captchaId);
        validReq.put("captchaText", code);

        ResponseEntity<Map<String, Object>> resp = controller.login(validReq, new MockHttpServletRequest());
        assertEquals(200, resp.getStatusCode().value());
    }
}
