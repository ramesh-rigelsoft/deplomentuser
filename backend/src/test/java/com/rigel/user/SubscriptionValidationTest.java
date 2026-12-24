package com.rigel.user;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.validation.BeanPropertyBindingResult;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.controller.LowStockAlertController;
import com.rigel.user.controller.OfficeBranchController;
import com.rigel.user.controller.UserAccessController;
import com.rigel.user.dao.IRolesManagementDao;
import com.rigel.user.dao.ISubscriptionPlanDao;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.LowStockAlert;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.Pages;
import com.rigel.user.model.RolesPagePermision;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.dto.LowStockAlertDto;
import com.rigel.user.model.dto.OfficeBranchDto;
import com.rigel.user.model.dto.PagesDto;
import com.rigel.user.model.dto.RolesDto;
import com.rigel.user.model.dto.RolesPagePermisionDto;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.model.dto.UserDto;
import com.rigel.user.service.ILowStockAlertService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.IUserService;
import com.rigel.user.serviceimpl.SubscriptionPlanServiceImpl;

@ExtendWith(MockitoExtension.class)
public class SubscriptionValidationTest {

    @Mock
    private IRolesManagementDao rolesManagementDao;

    @Mock
    private ISubscriptionPlanDao subscriptionPlanDao;

    @Mock
    private IRolesManagementService rolesManagementService;

    @Mock
    private IUserService userService;

    @Mock
    private ILowStockAlertService lowStockAlertService;

    @Spy
    @InjectMocks
    private SubscriptionPlanServiceImpl subscriptionPlanService;

    private OfficeBranchController officeBranchController;
    private UserAccessController userAccessController;
    private LowStockAlertController lowStockAlertController;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules();
        objectMapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

        officeBranchController = new OfficeBranchController();
        ReflectionTestUtils.setField(officeBranchController, "objectMapper", objectMapper);
        ReflectionTestUtils.setField(officeBranchController, "rolesManagementService", rolesManagementService);
        ReflectionTestUtils.setField(officeBranchController, "userService", userService);
        ReflectionTestUtils.setField(officeBranchController, "subscriptionPlanService", subscriptionPlanService);

        userAccessController = new UserAccessController();
        ReflectionTestUtils.setField(userAccessController, "objectMapper", objectMapper);
        ReflectionTestUtils.setField(userAccessController, "rolesManagementService", rolesManagementService);
        ReflectionTestUtils.setField(userAccessController, "userService", userService);
        ReflectionTestUtils.setField(userAccessController, "subscriptionPlanService", subscriptionPlanService);

        lowStockAlertController = new LowStockAlertController();
        ReflectionTestUtils.setField(lowStockAlertController, "lowStockAlertService", lowStockAlertService);
        ReflectionTestUtils.setField(lowStockAlertController, "subscriptionPlanService", subscriptionPlanService);
    }

    private UserSubscription buildSub(String name, String code, boolean active, boolean status, boolean queued,
            LocalDateTime endAt, int branchCount, boolean multiBranch, int perBranchUser, boolean multiUser,
            int totalUserCount, List<Map<Integer, String>> pagesId) {
        return UserSubscription.builder()
                .id("sub-1")
                .ownerId(1L)
                .subscriptionName(name)
                .subscriptionCode(code)
                .active(active)
                .status(status)
                .isQueued(queued)
                .subscriptionStartAt(LocalDateTime.now().minusDays(1))
                .subscriptionEndAt(endAt)
                .month(12)
                .branchCount(branchCount)
                .isMultipleBranch(multiBranch)
                .perBranchUser(perBranchUser)
                .isAllowMultiUserLogin(multiUser)
                .totalUserCount(totalUserCount)
                .pagesId(pagesId)
                .build();
    }

    private Pages makePage(long id, String label, String tab) {
        Pages p = new Pages();
        p.setId(id);
        p.setLabel(label);
        p.setTab(tab);
        p.setPath("/" + tab);
        p.setStatus(true);
        return p;
    }

    // ==================== 1. Helper Tests ====================

    @Test
    void requireActiveSubscription_throwsWhenMissingOrInactiveOrQueuedOrExpired() {
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireActiveSubscription(1L));

        UserSubscription queued = buildSub("BASIC", "RASUB01", true, true, true,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(queued);
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireActiveSubscription(1L));

        UserSubscription expired = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().minusDays(2), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(expired);
        TaskTitleException ex = assertThrows(TaskTitleException.class,
                () -> subscriptionPlanService.requireActiveSubscription(1L));
        assertTrue(ex.getMessage().contains("expired"));

        UserSubscription valid = buildSub("PREMIUM", "RASUB03", true, true, false,
                LocalDateTime.now().plusMonths(10), 1, false, 2, true, 2, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(valid);
        assertEquals(valid, subscriptionPlanService.requireActiveSubscription(1L));
    }

    @Test
    void resolveAllowedPageIds_fallsBackToPlanWhenUserSubPagesNull() {
        UserSubscription sub = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, null);
        SubscriptionPlan plan = SubscriptionPlan.builder()
                .subscriptionCode("RASUB01")
                .pagesId(List.of(Map.of(2, "Inventory"), Map.of(3, "Entry"), Map.of(8, "Transaction")))
                .build();
        when(rolesManagementDao.findBySubscriptionCode("RASUB01")).thenReturn(plan);

        Set<Long> ids = subscriptionPlanService.resolveAllowedPageIds(sub);
        assertEquals(Set.of(2L, 3L, 8L), ids);
    }

    @Test
    void resolveLimits_forBasicPremiumEnterprise() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        assertEquals(1, subscriptionPlanService.resolveMaxBranches(basic));
        assertEquals(1, subscriptionPlanService.resolveMaxPerBranchUsers(basic));
        assertEquals(1, subscriptionPlanService.resolveMaxTotalUsers(basic));

        UserSubscription premium = buildSub("PREMIUM", "RASUB03", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 2, true, 2, List.of());
        assertEquals(1, subscriptionPlanService.resolveMaxBranches(premium));
        assertEquals(2, subscriptionPlanService.resolveMaxPerBranchUsers(premium));
        assertEquals(2, subscriptionPlanService.resolveMaxTotalUsers(premium));

        UserSubscription enterprise = buildSub("ENTERPRISE", "RASUB05", true, true, false,
                LocalDateTime.now().plusMonths(12), 3, true, 2, true, 6, List.of());
        assertEquals(3, subscriptionPlanService.resolveMaxBranches(enterprise));
        assertEquals(2, subscriptionPlanService.resolveMaxPerBranchUsers(enterprise));
        assertEquals(6, subscriptionPlanService.resolveMaxTotalUsers(enterprise));
    }

    // ==================== 2. OfficeBranchController Tests ====================

    @Test
    void addBranch_blockedWhenNoSubscriptionOrExpired() {
        OfficeBranchDto dto = OfficeBranchDto.builder().ownerId(1L).branchName("Main").status(true).build();
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(dto, "dto");

        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        assertThrows(TaskTitleException.class, () -> officeBranchController.save(dto, br, null));

        UserSubscription expired = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().minusDays(1), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(expired);
        assertThrows(TaskTitleException.class, () -> officeBranchController.save(dto, br, null));
    }

    @Test
    void addBranch_basicAllowsOneBlocksSecond() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);

        OfficeBranchDto dto = OfficeBranchDto.builder().ownerId(1L).branchName("Shop 1").status(true).build();
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(dto, "dto");

        // 0 existing -> allowed
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of());
        when(rolesManagementService.saveOfficeBranch(any())).thenAnswer(inv -> inv.getArgument(0));
        ResponseEntity<Map<String, Object>> res = officeBranchController.save(dto, br, null);
        assertEquals("200", res.getBody().get("code"));

        // 1 active existing -> blocked
        OfficeBranch b1 = new OfficeBranch();
        b1.setId("branch-uuid-12345");
        b1.setBranchCode("BRT00101");
        b1.setStatus(true);
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of(b1));
        TaskTitleException ex = assertThrows(TaskTitleException.class, () -> officeBranchController.save(dto, br, null));
        assertTrue(ex.getMessage().contains("BASIC"));
    }

    @Test
    void addBranch_enterpriseAllowsThreeBlocksFourth_andAllowsUpdateAtLimit() {
        UserSubscription ent = buildSub("ENTERPRISE", "RASUB05", true, true, false,
                LocalDateTime.now().plusMonths(12), 3, true, 2, true, 6, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(ent);

        OfficeBranch b1 = new OfficeBranch(); b1.setId("branch-uuid-00001"); b1.setBranchCode("BRT00101"); b1.setStatus(true);
        OfficeBranch b2 = new OfficeBranch(); b2.setId("branch-uuid-00002"); b2.setBranchCode("BRT00102"); b2.setStatus(true);
        OfficeBranch b3 = new OfficeBranch(); b3.setId("branch-uuid-00003"); b3.setBranchCode("BRT00103"); b3.setStatus(true);

        // 2 existing -> allowed (3rd)
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of(b1, b2));
        when(rolesManagementService.saveOfficeBranch(any())).thenAnswer(inv -> inv.getArgument(0));
        OfficeBranchDto createDto = OfficeBranchDto.builder().ownerId(1L).branchName("Shop 3").status(true).build();
        BeanPropertyBindingResult createBr = new BeanPropertyBindingResult(createDto, "dto");
        assertEquals("200", officeBranchController.save(createDto, createBr, null).getBody().get("code"));

        // 3 existing -> blocked (4th)
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of(b1, b2, b3));
        TaskTitleException ex = assertThrows(TaskTitleException.class,
                () -> officeBranchController.save(createDto, createBr, null));
        assertTrue(ex.getMessage().contains("3/3"));

        // Updating existing branch allowed even at limit
        OfficeBranchDto updateDto = OfficeBranchDto.builder().id("branch-uuid-00001").ownerId(1L)
                .branchName("Shop 1 Renamed").status(true).build();
        BeanPropertyBindingResult updateBr = new BeanPropertyBindingResult(updateDto, "dto");
        when(rolesManagementService.updateOfficeBranch(any())).thenAnswer(inv -> inv.getArgument(0));
        assertEquals("200", officeBranchController.save(updateDto, updateBr, null).getBody().get("code"));
    }

    @Test
    void addBranch_ignoresInactiveBranchesAndBlocksReactivatingBeyondLimit() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);
        when(rolesManagementService.saveOfficeBranch(any())).thenAnswer(inv -> inv.getArgument(0));

        OfficeBranch active = new OfficeBranch(); active.setId("branch-uuid-act01"); active.setBranchCode("BRT00101"); active.setStatus(true);
        OfficeBranch inactive1 = new OfficeBranch(); inactive1.setId("branch-uuid-ina01"); inactive1.setBranchCode("BRT00102"); inactive1.setStatus(false);
        OfficeBranch inactive2 = new OfficeBranch(); inactive2.setId("branch-uuid-ina02"); inactive2.setBranchCode("BRT00103"); inactive2.setStatus(false);

        // 2 inactive branches -> creating 1 active branch succeeds
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of(inactive1, inactive2));
        OfficeBranchDto activeCreate = OfficeBranchDto.builder().ownerId(1L).branchName("Main").status(true).build();
        assertEquals("200", officeBranchController.save(activeCreate, new BeanPropertyBindingResult(activeCreate, "dto"), null).getBody().get("code"));

        // 1 active + 1 inactive -> creating another inactive branch succeeds
        when(rolesManagementService.searchOfficeBranch(any())).thenReturn(List.of(active, inactive1));
        OfficeBranchDto inactiveCreate = OfficeBranchDto.builder().ownerId(1L).branchName("Backup").status(false).build();
        assertEquals("200", officeBranchController.save(inactiveCreate, new BeanPropertyBindingResult(inactiveCreate, "dto"), null).getBody().get("code"));

        // 1 active + 1 inactive -> activating inactive1 is blocked
        when(rolesManagementService.searchOfficeBranch(any())).thenAnswer(inv -> {
            SearchCriteria sc = inv.getArgument(0);
            if ("branch-uuid-ina01".equals(sc.getItemId())) {
                return List.of(inactive1);
            }
            return List.of(active, inactive1);
        });
        OfficeBranchDto reactivate = OfficeBranchDto.builder().id("branch-uuid-ina01").ownerId(1L).branchName("Branch 2").status(true).build();
        TaskTitleException ex = assertThrows(TaskTitleException.class,
                () -> officeBranchController.save(reactivate, new BeanPropertyBindingResult(reactivate, "dto"), null));
        assertTrue(ex.getMessage().contains("active office/branch"));
    }

    // ==================== 3. UserAccessController.subUser Tests ====================

    private UserDto makeUserDto(Long id, String email, String mobile, String branchCode, int status) {
        UserDto dto = new UserDto();
        dto.setId(id);
        dto.setOwnerId(1L);
        dto.setName("Staff");
        dto.setEmail_id(email);
        dto.setMobile_no(mobile);
        dto.setPassword("secret123");
        dto.setRole("Operator");
        dto.setBranchCode(branchCode);
        dto.setStatus(status);
        return dto;
    }

    private User makeUser(long id, String branchCode, int status) {
        User u = new User();
        u.setId(id);
        u.setOwnerId(1L);
        u.setBranchCode(branchCode);
        u.setStatus(status);
        u.setRole("Operator");
        u.setPassword("hashed");
        return u;
    }

    @Test
    void addSubUser_blockedWhenNoSubscription() {
        UserDto dto = makeUserDto(0L, "u1@test.com", "9999999901", "BRT00101", 1);
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(dto, "dto");
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        assertThrows(TaskTitleException.class, () -> userAccessController.subUser(dto, br, null));
    }

    @Test
    void addSubUser_basicBlocksSecondWithMultiUserMessage() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);

        UserDto dto = makeUserDto(0L, "u2@test.com", "9999999902", "BRT00101", 1);
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(dto, "dto");
        when(userService.findUsersByOwnerIdAndBranch(any())).thenReturn(List.of(makeUser(10L, "BRT00101", 1)));

        TaskTitleException ex = assertThrows(TaskTitleException.class,
                () -> userAccessController.subUser(dto, br, null));
        assertTrue(ex.getMessage().contains("Multi-user login is not enabled"));
    }

    @Test
    void addSubUser_enterpriseEnforcesPerBranchAndTotalLimits() {
        UserSubscription ent = buildSub("ENTERPRISE", "RASUB05", true, true, false,
                LocalDateTime.now().plusMonths(12), 3, true, 2, true, 6, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(ent);

        UserDto dto = makeUserDto(0L, "u3@test.com", "9999999903", "BRT00101", 1);
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(dto, "dto");

        // 3rd user in same branch blocked even when total < 6
        when(userService.findUsersByOwnerIdAndBranch(any()))
                .thenReturn(List.of(makeUser(10L, "BRT00101", 1), makeUser(11L, "BRT00101", 1)));
        TaskTitleException branchEx = assertThrows(TaskTitleException.class,
                () -> userAccessController.subUser(dto, br, null));
        assertTrue(branchEx.getMessage().contains("Per-branch user limit reached"));

        // 7th user across branches blocked even when branch has 0
        when(userService.findUsersByOwnerIdAndBranch(any())).thenReturn(List.of());
        when(userService.findUsers(any())).thenReturn(List.of(
                makeUser(10L, "BRT00101", 1), makeUser(11L, "BRT00101", 1),
                makeUser(12L, "BRT00102", 1), makeUser(13L, "BRT00102", 1),
                makeUser(14L, "BRT00103", 1), makeUser(15L, "BRT00103", 1)
        ));
        TaskTitleException totalEx = assertThrows(TaskTitleException.class,
                () -> userAccessController.subUser(dto, br, null));
        assertTrue(totalEx.getMessage().contains("Total user limit reached"));
    }

    @Test
    void addSubUser_allowsInPlaceUpdateAndDeactivationEvenWhenAtLimitOrExpired() {
        User existing = makeUser(10L, "BRT00101", 1);
        when(userService.findUserById(10L)).thenReturn(existing);
        when(userService.findOtherUserByEmail(any(), eq(10L))).thenReturn(null);
        when(userService.findOtherUserByMobile(any(), eq(10L))).thenReturn(null);
        when(userService.saveSubUser(any())).thenAnswer(inv -> inv.getArgument(0));

        // In-place update when at limit (active PREMIUM with 2/2)
        UserSubscription premium = buildSub("PREMIUM", "RASUB03", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 2, true, 2, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(premium);
        UserDto editActive = makeUserDto(10L, "u10@test.com", "9999999910", "BRT00101", 1);
        BeanPropertyBindingResult br1 = new BeanPropertyBindingResult(editActive, "dto");
        assertEquals("200", userAccessController.subUser(editActive, br1, null).getBody().get("code"));

        // Deactivate allowed even if subscription expired (subscription check not invoked on status=0)
        UserDto deactivate = makeUserDto(10L, "u10@test.com", "9999999910", "BRT00101", 0);
        BeanPropertyBindingResult br2 = new BeanPropertyBindingResult(deactivate, "dto");
        assertEquals("200", userAccessController.subUser(deactivate, br2, null).getBody().get("code"));
    }

    // ==================== 4. Roles & Permissions Tests ====================

    @Test
    @SuppressWarnings("unchecked")
    void fetchPages_filtersBySubscriptionPagesIdAndReturnsEmptyWhenNoSubscription() {
        List<Pages> allPages = List.of(
                makePage(1L, "Dashboard", "dashboard"),
                makePage(2L, "Inventory", "inventory"),
                makePage(3L, "Entry", "addMobile"),
                makePage(14L, "Employee List", "empList")
        );
        when(rolesManagementService.fetchPagesList(any())).thenReturn(allPages);

        SearchCriteria sc = SearchCriteria.builder().itemType("pages").ownerId(1L).build();
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(sc, "sc");

        // BASIC allows only 2, 3
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1,
                List.of(Map.of(2, "Inventory"), Map.of(3, "Entry")));
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);

        ResponseEntity<Map<String, Object>> res = userAccessController.fetchPermission(sc, br, null);
        Map<String, Object> data = (Map<String, Object>) res.getBody().get("data");
        List<Pages> returned = (List<Pages>) data.get("pages");
        assertEquals(2, returned.size());
        assertEquals(4, data.get("totalSystemPages"));

        // No active subscription -> empty list
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        ResponseEntity<Map<String, Object>> resNoSub = userAccessController.fetchPermission(sc, br, null);
        Map<String, Object> dataNoSub = (Map<String, Object>) resNoSub.getBody().get("data");
        assertTrue(((List<Pages>) dataNoSub.get("pages")).isEmpty());
    }

    @Test
    void saveRolePermission_validatesSubscriptionAndAllowedPageId() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1,
                List.of(Map.of(2, "Inventory"), Map.of(3, "Entry")));
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);

        // Allowed page (2) -> succeeds
        RolesPagePermisionDto allowedDto = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageId(PagesDto.builder().id(2L).build())
                .canView(true)
                .build();
        BeanPropertyBindingResult brAllowed = new BeanPropertyBindingResult(allowedDto, "dto");
        when(rolesManagementService.saveRolesPagePermission(any())).thenAnswer(inv -> inv.getArgument(0));
        assertEquals("200", userAccessController.rolePermission(allowedDto, brAllowed, null).getBody().get("code"));

        // Disallowed page (14 - Employee List) -> throws TaskTitleException (NOT "Permission already added")
        RolesPagePermisionDto blockedDto = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageId(PagesDto.builder().id(14L).build())
                .canView(true)
                .build();
        BeanPropertyBindingResult brBlocked = new BeanPropertyBindingResult(blockedDto, "dto");
        TaskTitleException ex = assertThrows(TaskTitleException.class,
                () -> userAccessController.rolePermission(blockedDto, brBlocked, null));
        assertTrue(ex.getMessage().contains("not included in your current BASIC subscription plan"));

        // No subscription -> throws TaskTitleException
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        assertThrows(TaskTitleException.class,
                () -> userAccessController.rolePermission(allowedDto, brAllowed, null));
    }

    @Test
    @SuppressWarnings("unchecked")
    void saveRolePermission_bulkPageIds_validatesPlanSkipsDuplicatesAndSavesNew() {
        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1,
                List.of(Map.of(2, "Inventory"), Map.of(3, "Entry")));
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);

        // 1. Disallowed page ID in bulk request (14 not in BASIC) -> rejected before any save
        RolesPagePermisionDto disallowedBulk = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageIds(List.of(2L, 14L))
                .canAll(true)
                .canView(true)
                .canCreate(true)
                .canEdit(true)
                .canDelete(true)
                .build();
        BeanPropertyBindingResult brDisallowed = new BeanPropertyBindingResult(disallowedBulk, "dto");
        TaskTitleException planEx = assertThrows(TaskTitleException.class,
                () -> userAccessController.rolePermission(disallowedBulk, brDisallowed, null));
        assertTrue(planEx.getMessage().contains("ID #14"));
        verify(rolesManagementService, never()).saveRolesPagePermission(any());

        // 2. Bulk [2, 3, 2] where page 2 is already assigned -> skips 2, saves only 3
        RolesPagePermision alreadyAssigned = new RolesPagePermision();
        alreadyAssigned.setId("existing-perm-2");
        alreadyAssigned.setPageId(makePage(2L, "Inventory", "inventory"));
        when(rolesManagementService.fetchPermittedPagesRoleWise(any()))
                .thenReturn(List.of(alreadyAssigned));
        when(rolesManagementService.saveRolesPagePermission(any())).thenAnswer(inv -> {
            RolesPagePermision entity = inv.getArgument(0);
            entity.setId("saved-perm-" + entity.getPageId().getId());
            return entity;
        });

        RolesPagePermisionDto partialBulk = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageIds(List.of(2L, 3L, 2L))
                .canAll(true)
                .canView(true)
                .canCreate(true)
                .canEdit(true)
                .canDelete(true)
                .build();
        BeanPropertyBindingResult brPartial = new BeanPropertyBindingResult(partialBulk, "dto");
        ResponseEntity<Map<String, Object>> res = userAccessController.rolePermission(partialBulk, brPartial, null);
        assertEquals("200", res.getBody().get("code"));
        Map<String, Object> data = (Map<String, Object>) res.getBody().get("data");
        assertEquals(1, data.get("addedCount"));
        assertEquals(1, data.get("skippedCount"));
        List<Map<String, Object>> accessList = (List<Map<String, Object>>) data.get("accessList");
        assertEquals(1, accessList.size());
        verify(rolesManagementService, times(1)).saveRolesPagePermission(any());

        // 3. All requested pages already assigned -> throws BadGatewayRequest
        RolesPagePermisionDto allDupBulk = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageIds(List.of(2L))
                .canAll(true)
                .canView(true)
                .build();
        BeanPropertyBindingResult brDup = new BeanPropertyBindingResult(allDupBulk, "dto");
        assertThrows(BadGatewayRequest.class,
                () -> userAccessController.rolePermission(allDupBulk, brDup, null));
    }

    @Test
    @SuppressWarnings("unchecked")
    void resolveAllowedPageIds_prefersLiveSubscriptionPlanPagesOverUserSubSnapshot() {
        UserSubscription subWithStaleSnapshot = buildSub("PREMIUM", "RASUB03", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 2, true, 2,
                List.of(Map.of(1, "Dashboard"), Map.of(2, "Inventory"), Map.of(3, "Entry"), Map.of(14, "Employee List")));

        SubscriptionPlan livePlan = SubscriptionPlan.builder()
                .subscriptionCode("RASUB03")
                .pagesId(List.of(Map.of(2, "Inventory"), Map.of(3, "Entry"), Map.of(4, "Sales")))
                .build();
        when(rolesManagementDao.findBySubscriptionCode("RASUB03")).thenReturn(livePlan);

        Set<Long> allowedIds = subscriptionPlanService.resolveAllowedPageIds(subWithStaleSnapshot);
        assertEquals(Set.of(2L, 3L, 4L), allowedIds);

        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(subWithStaleSnapshot);
        List<Pages> allPages = List.of(
                makePage(1L, "Dashboard", "dashboard"),
                makePage(2L, "Inventory", "inventory"),
                makePage(3L, "Entry", "addMobile"),
                makePage(14L, "Employee List", "empList")
        );
        when(rolesManagementService.fetchPagesList(any())).thenReturn(allPages);

        SearchCriteria sc = SearchCriteria.builder().itemType("pages").ownerId(1L).build();
        BeanPropertyBindingResult scBr = new BeanPropertyBindingResult(sc, "sc");
        ResponseEntity<Map<String, Object>> res = userAccessController.fetchPermission(sc, scBr, null);
        Map<String, Object> data = (Map<String, Object>) res.getBody().get("data");
        List<Pages> returned = (List<Pages>) data.get("pages");
        assertEquals(List.of(2L, 3L), returned.stream().map(Pages::getId).toList());

        RolesPagePermisionDto disallowedDto = RolesPagePermisionDto.builder()
                .ownerId(1L)
                .branchCode("BRT00101")
                .roleId(RolesDto.builder().id(2L).build())
                .pageId(PagesDto.builder().id(14L).build())
                .canView(true)
                .build();
        BeanPropertyBindingResult brDisallowed = new BeanPropertyBindingResult(disallowedDto, "dto");
        assertThrows(TaskTitleException.class,
                () -> userAccessController.rolePermission(disallowedDto, brDisallowed, null));
    }

    // ==================== 5. Multi-Branch & Low Stock Alert Feature Gating Tests ====================

    @Test
    void multiBranchAccess_allowsOnlyWhenLivePlanHasMultipleBranchTrue() {
        // BASIC (isMultipleBranch=false) -> denied
        UserSubscription basicSub = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        SubscriptionPlan basicPlan = SubscriptionPlan.builder()
                .subscriptionCode("RASUB01").isMultipleBranch(false).isAllowLowStockAlert(false).build();
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basicSub);
        when(rolesManagementDao.findBySubscriptionCode("RASUB01")).thenReturn(basicPlan);

        assertFalse(subscriptionPlanService.isMultipleBranchAllowed(basicSub));
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireMultipleBranchAccess(1L));
        assertThrows(TaskTitleException.class,
                () -> officeBranchController.checkMultiBranch(SearchCriteria.builder().ownerId(1L).build()));

        // ENTERPRISE (isMultipleBranch=true) -> allowed
        UserSubscription entSub = buildSub("ENTERPRISE", "RASUB05", true, true, false,
                LocalDateTime.now().plusMonths(12), 3, true, 2, true, 6, List.of());
        SubscriptionPlan entPlan = SubscriptionPlan.builder()
                .subscriptionCode("RASUB05").isMultipleBranch(true).isAllowLowStockAlert(true).build();
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(entSub);
        when(rolesManagementDao.findBySubscriptionCode("RASUB05")).thenReturn(entPlan);

        assertTrue(subscriptionPlanService.isMultipleBranchAllowed(entSub));
        ResponseEntity<Map<String, Object>> res = officeBranchController
                .checkMultiBranch(SearchCriteria.builder().ownerId(1L).build());
        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals("200", res.getBody().get("code"));

        // No subscription -> denied
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(null);
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireMultipleBranchAccess(1L));

        // Expired subscription -> denied
        UserSubscription expired = buildSub("ENTERPRISE", "RASUB05", true, true, false,
                LocalDateTime.now().minusDays(2), 3, true, 2, true, 6, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(expired);
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireMultipleBranchAccess(1L));
    }

    @Test
    void lowStockAlertAccess_prefersLivePlanFlagAndGatesAllEndpoints() {
        // Stale snapshot has true, live BASIC plan has false -> denied with 403
        UserSubscription staleSub = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        staleSub.setAllowLowStockAlert(true);
        SubscriptionPlan liveBasic = SubscriptionPlan.builder()
                .subscriptionCode("RASUB01").isMultipleBranch(false).isAllowLowStockAlert(false).build();
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(staleSub);
        when(rolesManagementDao.findBySubscriptionCode("RASUB01")).thenReturn(liveBasic);

        assertFalse(subscriptionPlanService.isLowStockAlertAllowed(staleSub));
        assertThrows(TaskTitleException.class, () -> subscriptionPlanService.requireLowStockAlertAccess(1L));

        LowStockAlert existingAlert = new LowStockAlert();
        existingAlert.setId(55L);
        existingAlert.setOwnerId(1L);
        when(lowStockAlertService.findById(55L)).thenReturn(existingAlert);

        LowStockAlertDto dto = new LowStockAlertDto();
        dto.setOwnerId(1L);
        assertEquals(HttpStatus.FORBIDDEN, lowStockAlertController.saveAlert(dto).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, lowStockAlertController.getAlerts(Map.of("ownerId", 1L)).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, lowStockAlertController.updateStatus(Map.of("id", 55L, "status", true)).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, lowStockAlertController.deleteAlert(Map.of("id", 55L)).getStatusCode());

        // PRO plan (isAllowLowStockAlert=true) -> all 4 endpoints return 200 OK
        UserSubscription proSub = buildSub("PRO", "RASUB02", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        proSub.setAllowLowStockAlert(true);
        SubscriptionPlan livePro = SubscriptionPlan.builder()
                .subscriptionCode("RASUB02").isMultipleBranch(false).isAllowLowStockAlert(true).build();
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(proSub);
        when(rolesManagementDao.findBySubscriptionCode("RASUB02")).thenReturn(livePro);
        when(lowStockAlertService.saveAlert(any())).thenReturn(existingAlert);
        when(lowStockAlertService.getAlerts(1L, null)).thenReturn(List.of(existingAlert));
        when(lowStockAlertService.updateStatus(55L, false)).thenReturn(true);
        when(lowStockAlertService.deleteAlert(55L)).thenReturn(true);

        assertEquals(HttpStatus.OK, lowStockAlertController.saveAlert(dto).getStatusCode());
        assertEquals(HttpStatus.OK, lowStockAlertController.getAlerts(Map.of("ownerId", 1L)).getStatusCode());
        assertEquals(HttpStatus.OK, lowStockAlertController.updateStatus(Map.of("id", 55L, "status", false)).getStatusCode());
        assertEquals(HttpStatus.OK, lowStockAlertController.deleteAlert(Map.of("id", 55L)).getStatusCode());
    }

    // ==================== 6. Sub-User Password BCrypt & Non-Mutation Tests ====================

    @Test
    @SuppressWarnings("unchecked")
    void subUserUpdate_bcryptsNewPassword_keepsExistingWhenBlank_andUserListNeverMutatesEntity() {
        String existingHash = User.PASSWORD_ENCODER.encode("oldPass123");
        User existing = makeUser(5L, "BRT00101", 1);
        existing.setPassword(existingHash);

        UserSubscription basic = buildSub("BASIC", "RASUB01", true, true, false,
                LocalDateTime.now().plusMonths(12), 1, false, 1, false, 1, List.of());
        when(rolesManagementDao.getSubscriptionPlanByOwnerId(1L)).thenReturn(basic);
        when(userService.findUserById(5L)).thenReturn(existing);
        when(userService.findOtherUserByEmail(any(), eq(5L))).thenReturn(null);
        when(userService.findOtherUserByMobile(any(), eq(5L))).thenReturn(null);
        when(userService.saveSubUser(any())).thenAnswer(inv -> inv.getArgument(0));

        // 1. Updating with blank password keeps existing BCrypt hash unchanged
        UserDto blankPwdDto = makeUserDto(5L, "uday@gmail.com", "7352000128", "BRT00101", 1);
        blankPwdDto.setPassword("");
        ResponseEntity<Map<String, Object>> blankRes = userAccessController.subUser(
                blankPwdDto, new BeanPropertyBindingResult(blankPwdDto, "dto"), null);
        assertEquals(existingHash, existing.getPassword());
        UserDto blankRespUser = (UserDto) ((Map<String, Object>) blankRes.getBody().get("data")).get("user");
        assertEquals("", blankRespUser.getPassword());

        // 2. Updating with plain password ("813102") BCrypt-encodes and does not leak hash in response
        UserDto newPwdDto = makeUserDto(5L, "uday@gmail.com", "7352000128", "BRT00101", 1);
        newPwdDto.setPassword("813102");
        ResponseEntity<Map<String, Object>> newRes = userAccessController.subUser(
                newPwdDto, new BeanPropertyBindingResult(newPwdDto, "dto"), null);
        String updatedHash = existing.getPassword();
        assertTrue(updatedHash.startsWith("$2a$") && updatedHash.length() == 60);
        assertTrue(User.PASSWORD_ENCODER.matches("813102", updatedHash));
        UserDto newRespUser = (UserDto) ((Map<String, Object>) newRes.getBody().get("data")).get("user");
        assertEquals("", newRespUser.getPassword());

        // 3. userList never mutates the JPA-managed User entity password
        when(userService.findUsers(any())).thenReturn(List.of(existing));
        SearchCriteria sc = SearchCriteria.builder().ownerId(1L).build();
        ResponseEntity<Map<String, Object>> listRes = userAccessController.userList(
                sc, new BeanPropertyBindingResult(sc, "sc"), null);
        assertEquals(updatedHash, existing.getPassword());
        List<UserDto> listUsers = (List<UserDto>) ((Map<String, Object>) listRes.getBody().get("data")).get("userList");
        assertEquals(1, listUsers.size());
        assertEquals("", listUsers.get(0).getPassword());
    }
}
