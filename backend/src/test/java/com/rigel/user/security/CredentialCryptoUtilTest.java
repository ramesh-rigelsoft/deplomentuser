package com.rigel.user.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.sql.Timestamp;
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
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.controller.UserController;
import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.LoginRequest;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.ILowStockAlertService;
import com.rigel.user.service.IRazorpayService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.IUserService;
import com.rigel.user.serviceimpl.SuperAdminServiceImpl;

public class CredentialCryptoUtilTest {

    private CredentialCryptoUtil cryptoUtil;

    @BeforeEach
    public void setUp() {
        cryptoUtil = new CredentialCryptoUtil(CredentialCryptoUtil.DEFAULT_SECRET_HEX);
    }

    @Test
    public void testEncryptDecryptRoundTripAndRandomIv() {
        String sample = "owner+admin|@test.com#123";
        String enc1 = cryptoUtil.encrypt(sample);
        String enc2 = cryptoUtil.encrypt(sample);

        assertTrue(enc1.startsWith(CredentialCryptoUtil.PREFIX));
        assertTrue(enc2.startsWith(CredentialCryptoUtil.PREFIX));
        assertNotEquals(enc1, enc2, "Random IV must produce distinct ciphertexts");
        assertEquals(sample, cryptoUtil.decrypt(enc1));
        assertEquals(sample, cryptoUtil.decrypt(enc2));
        assertEquals("plain@example.com", cryptoUtil.decrypt("plain@example.com"));
        assertNull(cryptoUtil.decrypt(null));
    }

    @Test
    public void testInvalidCiphertextThrowsTaskTitleException() {
        assertThrows(TaskTitleException.class, () -> cryptoUtil.decrypt("enc:v1:not-valid-base64!"));
        assertThrows(TaskTitleException.class, () -> cryptoUtil.decrypt("enc:v1:c2hvcnQ="));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testAdminLoginDecryptsUsernameAndPassword() {
        UserController controller = new UserController();
        IUserService userService = mock(IUserService.class);
        UserDetailsService userDetailsService = mock(UserDetailsService.class);
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", 3600000L);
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
        ReflectionTestUtils.setField(controller, "credentialCryptoUtil", cryptoUtil);

        User adminUser = new User();
        adminUser.setId(25L);
        adminUser.setOwnerId(25L);
        adminUser.setEmail_id("admin@test.com|admin");
        adminUser.setRole("admin");
        adminUser.setStatus(1);
        adminUser.setPassword(User.PASSWORD_ENCODER.encode("MySecret@99"));

        when(userService.findUserByEmailId(eq("admin@test.com|admin"), eq(0L))).thenReturn(adminUser);

        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        JwtUser jwtUser = new JwtUser(
                UserPayload.builder().ownerId(25L).build(),
                "admin@test.com",
                "encoded",
                authorities,
                1,
                null);
        when(userDetailsService.loadUserByUsername(eq("admin@test.com|admin"))).thenReturn(jwtUser);
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(Collections.emptyList());
        when(languageService.resolveLanguage(any(), any())).thenReturn(Collections.emptyMap());
        when(lowStockAlertService.getAlerts(eq(25L), any())).thenReturn(Collections.emptyList());

        LoginRequest encryptedReq = new LoginRequest();
        encryptedReq.setUsername(cryptoUtil.encrypt("admin@test.com"));
        encryptedReq.setPassword(cryptoUtil.encrypt("MySecret@99"));

        ResponseEntity<Map<String, Object>> resp = controller.adminLogin(encryptedReq, new MockHttpServletRequest());
        assertEquals(200, resp.getStatusCode().value());
        Map<String, Object> data = (Map<String, Object>) resp.getBody().get("data");
        assertTrue(data.get("access_token") instanceof String);

        LoginRequest tamperedReq = new LoginRequest();
        tamperedReq.setUsername("enc:v1:invalid!!!");
        tamperedReq.setPassword(cryptoUtil.encrypt("MySecret@99"));
        assertThrows(TaskTitleException.class,
                () -> controller.adminLogin(tamperedReq, new MockHttpServletRequest()));
    }

    @Test
    public void testSuperAdminLoginDecryptsUsernameAndPassword() {
        ISuperAdminDao superAdminDao = mock(ISuperAdminDao.class);
        JwtTokenUtil jwtTokenUtil = mock(JwtTokenUtil.class);
        IRazorpayService razorpayService = mock(IRazorpayService.class);

        SuperAdminServiceImpl service = new SuperAdminServiceImpl();
        ReflectionTestUtils.setField(service, "superAdminDao", superAdminDao);
        ReflectionTestUtils.setField(service, "jwtTokenUtil", jwtTokenUtil);
        ReflectionTestUtils.setField(service, "razorpayService", razorpayService);
        ReflectionTestUtils.setField(service, "credentialCryptoUtil", cryptoUtil);

        SuperAdmin admin = SuperAdmin.builder()
                .id(1)
                .username("superadmin")
                .email("superadmin@qunicapp.com")
                .name("Super Admin")
                .password(SuperAdmin.PASSWORD_ENCODER.encode("SuperAdmin@123"))
                .role("SUPERADMIN")
                .status(1)
                .createdAt(new Timestamp(System.currentTimeMillis()))
                .build();

        when(superAdminDao.findByUsername("superadmin")).thenReturn(admin);
        when(jwtTokenUtil.generateToken(any(), any())).thenReturn("mock.jwt.token");

        Map<String, Object> result = service.login(
                cryptoUtil.encrypt("superadmin"),
                cryptoUtil.encrypt("SuperAdmin@123"),
                null);
        assertEquals("mock.jwt.token", result.get("token"));
        assertEquals("superadmin", result.get("username"));

        assertThrows(TaskTitleException.class,
                () -> service.login("enc:v1:corrupted", cryptoUtil.encrypt("SuperAdmin@123"), null));
    }

    @Test
    public void testLoginRequestJacksonDeserializesEncryptedAndNumericOwnerId() throws Exception {
        ObjectMapper mapper = new ObjectMapper();

        LoginRequest encryptedOwner = mapper.readValue(
                "{\"username\":\"enc:v1:abc\",\"ownerId\":\"" + cryptoUtil.encrypt("42") + "\"}",
                LoginRequest.class);
        assertEquals("42", cryptoUtil.decrypt(encryptedOwner.getOwnerId()));

        LoginRequest numericOwner = mapper.readValue(
                "{\"username\":\"u\",\"ownerId\":42}",
                LoginRequest.class);
        assertEquals("42", numericOwner.getOwnerId());

        LoginRequest stringOwner = mapper.readValue(
                "{\"username\":\"u\",\"ownerId\":\"42\"}",
                LoginRequest.class);
        assertEquals("42", stringOwner.getOwnerId());

        LoginRequest nullOwner = mapper.readValue(
                "{\"username\":\"u\",\"ownerId\":null}",
                LoginRequest.class);
        assertNull(nullOwner.getOwnerId());

        SearchCriteria byOwnerId = mapper.readValue("{\"ownerId\":123}", SearchCriteria.class);
        assertEquals(Long.valueOf(123L), byOwnerId.getOwnerId());

        SearchCriteria byLegacyUserId = mapper.readValue("{\"userId\":456}", SearchCriteria.class);
        assertEquals(Long.valueOf(456L), byLegacyUserId.getOwnerId());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void testUserLoginDecryptsAllEncryptedLoginRequestFieldsAndStoresInToken() {
        UserController controller = new UserController();
        IUserService userService = mock(IUserService.class);
        UserDetailsService userDetailsService = mock(UserDetailsService.class);
        JwtTokenUtil jwtTokenUtil = new JwtTokenUtil(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", 3600000L);
        ReflectionTestUtils.setField(jwtTokenUtil, "credentialCryptoUtil", cryptoUtil);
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
        ReflectionTestUtils.setField(controller, "credentialCryptoUtil", cryptoUtil);

        User subUser = new User();
        subUser.setId(42L);
        subUser.setOwnerId(42L);
        subUser.setEmail_id("cashier@test.com");
        subUser.setRole("cashier");
        subUser.setBranchCode("BR001");
        subUser.setStatus(1);
        subUser.setPassword(User.PASSWORD_ENCODER.encode("Cashier@123"));

        when(userService.findUserByEmailId(eq("cashier@test.com"), eq(0L))).thenReturn(subUser);

        Set<GrantedAuthority> authorities = new HashSet<>();
        authorities.add(new SimpleGrantedAuthority("cashier"));
        JwtUser jwtUser = new JwtUser(
                UserPayload.builder().ownerId(42L).branchCode("BR001").build(),
                "cashier@test.com",
                "encoded",
                authorities,
                1,
                null);
        when(userDetailsService.loadUserByUsername(eq("cashier@test.com"))).thenReturn(jwtUser);
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(Collections.emptyList());
        when(languageService.resolveLanguage(any(), any())).thenReturn(Collections.emptyMap());
        when(lowStockAlertService.getAlerts(eq(42L), any())).thenReturn(Collections.emptyList());

        LoginRequest encryptedReq = new LoginRequest();
        encryptedReq.setUsername(cryptoUtil.encrypt("cashier@test.com"));
        encryptedReq.setPassword(cryptoUtil.encrypt("Cashier@123"));
        encryptedReq.setOwnerId(cryptoUtil.encrypt("42"));
        encryptedReq.setBranchCode(cryptoUtil.encrypt("BR009"));
        encryptedReq.setDeviceId(cryptoUtil.encrypt("dev-enc-99"));
        encryptedReq.setAppId(cryptoUtil.encrypt("1"));
        encryptedReq.setAppVersion(cryptoUtil.encrypt("3.2.1"));

        ResponseEntity<Map<String, Object>> resp = controller.login(encryptedReq, new MockHttpServletRequest());
        assertEquals(200, resp.getStatusCode().value());

        Map<String, Object> data = (Map<String, Object>) resp.getBody().get("data");
        String token = (String) data.get("access_token");
        UserPayload payload = jwtTokenUtil.getUserPayloadFromToken(token);
        assertEquals(42L, payload.getOwnerId());
        assertEquals("BR009", payload.getBranchCode());
        assertEquals("dev-enc-99", payload.getDeviceId());
        assertEquals("1", payload.getAppId());
        assertEquals("3.2.1", payload.getAppVersion());

        // Tampered encrypted ownerId fails cleanly
        LoginRequest tamperedOwner = new LoginRequest();
        tamperedOwner.setUsername(cryptoUtil.encrypt("cashier@test.com"));
        tamperedOwner.setPassword(cryptoUtil.encrypt("Cashier@123"));
        tamperedOwner.setOwnerId("enc:v1:invalid!!!");
        tamperedOwner.setBranchCode(cryptoUtil.encrypt("BR009"));
        tamperedOwner.setDeviceId(cryptoUtil.encrypt("dev-enc-99"));
        assertThrows(TaskTitleException.class,
                () -> controller.login(tamperedOwner, new MockHttpServletRequest()));

        // Encrypted zero ownerId fails mandatory validation
        LoginRequest zeroOwner = new LoginRequest();
        zeroOwner.setUsername(cryptoUtil.encrypt("cashier@test.com"));
        zeroOwner.setPassword(cryptoUtil.encrypt("Cashier@123"));
        zeroOwner.setOwnerId(cryptoUtil.encrypt("0"));
        zeroOwner.setBranchCode(cryptoUtil.encrypt("BR009"));
        zeroOwner.setDeviceId(cryptoUtil.encrypt("dev-enc-99"));
        TaskTitleException exZero = assertThrows(TaskTitleException.class,
                () -> controller.login(zeroOwner, new MockHttpServletRequest()));
        assertTrue(exZero.getMessage().contains("ownerId"));
    }
}
