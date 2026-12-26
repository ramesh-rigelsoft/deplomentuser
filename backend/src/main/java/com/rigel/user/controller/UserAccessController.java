package com.rigel.user.controller;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rigel.user.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.annotation.ApiSecured;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.Pages;
import com.rigel.user.model.Roles;
import com.rigel.user.model.RolesPagePermision;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.dto.RolesPagePermisionDto;
import com.rigel.user.model.dto.RolesPermittedPagesList;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.model.dto.UserDto;
import com.rigel.user.model.dto.UserSubscriptionDto;
import com.rigel.user.security.AuthSecurityHelper;
import com.rigel.user.security.UserDetailService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.IUserService;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/access/")
@ApiSecured
@Tag(name = "User Api", description = "User API endpoints")
public class UserAccessController {

	Logger logger = LoggerFactory.getLogger(UserAccessController.class);

	@Autowired
	ObjectMapper objectMapper;

	@Autowired
	IRolesManagementService rolesManagementService;

	@Autowired
	IUserService userService;
	
	@Autowired
	ISubscriptionPlanService subscriptionPlanService;

	@Autowired(required = false)
	UserDetailService userDetailService;

	@Autowired(required = false)
	AuthSecurityHelper authSecurityHelper;

	@PostMapping(value = "saveRolePermission")
	public ResponseEntity<Map<String, Object>> rolePermission(
			@RequestBody(required = true) @Valid RolesPagePermisionDto rolesAccess, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (rolesAccess == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(rolesAccess.getOwnerId());
			}
			UserSubscription activeSub = subscriptionPlanService.requireActiveSubscription(rolesAccess.getOwnerId());
			Set<Long> allowedPageIds = subscriptionPlanService.resolveAllowedPageIds(activeSub);
			boolean isUpdate = rolesAccess.getId() != null && !rolesAccess.getId().isBlank();
			boolean isBulk = !isUpdate && rolesAccess.getPageIds() != null && !rolesAccess.getPageIds().isEmpty();

			if (isBulk) {
				if (rolesAccess.getRoleId() == null || rolesAccess.getRoleId().getId() == null
						|| rolesAccess.getRoleId().getId() <= 0L) {
					throw new BadGatewayRequest("Please select a valid role.");
				}
				if (rolesAccess.getBranchCode() == null || rolesAccess.getBranchCode().isBlank()) {
					throw new BadGatewayRequest("Please select a valid branch.");
				}

				Set<Long> uniquePageIds = new LinkedHashSet<>();
				for (Long pid : rolesAccess.getPageIds()) {
					if (pid != null && pid > 0L) {
						uniquePageIds.add(pid);
					}
				}
				if (uniquePageIds.isEmpty()) {
					throw new BadGatewayRequest("Please select at least one valid page.");
				}

				for (Long pid : uniquePageIds) {
					if (!allowedPageIds.contains(pid)) {
						throw new TaskTitleException("This page (ID #" + pid
								+ ") is not included in your current " + activeSub.getSubscriptionName()
								+ " subscription plan. Please upgrade your plan to assign this permission.");
					}
				}

				Set<Long> existingPageIds = new HashSet<>();
				List<RolesPagePermision> existingList = rolesManagementService.fetchPermittedPagesRoleWise(
						SearchCriteria.builder()
								.ownerId(rolesAccess.getOwnerId())
								.roleId(rolesAccess.getRoleId().getId().intValue())
								.branchCode(rolesAccess.getBranchCode())
								.build());
				if (existingList != null) {
					for (RolesPagePermision existing : existingList) {
						if (existing != null && existing.getPageId() != null && existing.getPageId().getId() != null) {
							existingPageIds.add(existing.getPageId().getId());
						}
					}
				}

				List<Map<String, Object>> savedList = new ArrayList<>();
				int skippedCount = 0;
				for (Long pid : uniquePageIds) {
					if (existingPageIds.contains(pid)) {
						skippedCount++;
						continue;
					}
					try {
						RolesPagePermision saved = rolesManagementService
								.saveRolesPagePermission(buildNewPermissionEntity(rolesAccess, pid));
						savedList.add(toAccessResponse(saved));
					} catch (TaskTitleException | BadGatewayRequest e) {
						throw e;
					} catch (Exception e) {
						skippedCount++;
					}
				}

				if (savedList.isEmpty() && skippedCount > 0) {
					throw new BadGatewayRequest("Selected page permission(s) already added.");
				}

				data.put("accessList", savedList);
				data.put("addedCount", savedList.size());
				data.put("skippedCount", skippedCount);
				data.put("access", savedList.isEmpty() ? null : savedList.get(0));
				response.put("data", data);
				response.put("status", "OK");
				response.put("code", "200");
				response.put("message", skippedCount > 0
						? savedList.size() + " permission(s) added successfully (" + skippedCount + " already assigned)."
						: savedList.size() + " permission(s) added successfully.");
				return new ResponseEntity<>(response, HttpStatus.OK);
			}

			Long requestedPageId = (rolesAccess.getPageId() != null) ? rolesAccess.getPageId().getId() : null;

			if (!isUpdate && (requestedPageId == null || requestedPageId <= 0L)) {
				throw new BadGatewayRequest("Please select a valid page.");
			}
			if (requestedPageId != null && requestedPageId > 0L && !allowedPageIds.contains(requestedPageId)) {
				throw new TaskTitleException("This page (ID #" + requestedPageId
						+ ") is not included in your current " + activeSub.getSubscriptionName()
						+ " subscription plan. Please upgrade your plan to assign this permission.");
			}

			try {
				if (isUpdate) {
			
					RolesPagePermision existingRolesPagePermision = rolesManagementService.findRolesPagePermissionById(rolesAccess.getId());
				if (authSecurityHelper != null && existingRolesPagePermision != null) {
					authSecurityHelper.requireAdminOwnerAccess(existingRolesPagePermision.getOwnerId());
				}
					Long existingPageId = (existingRolesPagePermision != null && existingRolesPagePermision.getPageId() != null)
							? existingRolesPagePermision.getPageId().getId()
							: null;
					if (existingPageId != null && !allowedPageIds.contains(existingPageId)) {
						throw new TaskTitleException("This page (ID #" + existingPageId
								+ ") is not included in your current " + activeSub.getSubscriptionName()
								+ " subscription plan. Please upgrade your plan to assign this permission.");
					}
					existingRolesPagePermision.setCanAll(rolesAccess.isCanAll());
					existingRolesPagePermision.setCanView(rolesAccess.isCanView());
					existingRolesPagePermision.setCanCreate(rolesAccess.isCanCreate());
					existingRolesPagePermision.setCanEdit(rolesAccess.isCanEdit());
					existingRolesPagePermision.setCanDelete(rolesAccess.isCanDelete());
					
					existingRolesPagePermision.setBranchCode(rolesAccess.getBranchCode());
					
					existingRolesPagePermision = rolesManagementService.saveRolesPagePermission(existingRolesPagePermision);
					data.put("access", toAccessResponse(existingRolesPagePermision));
				} else {
					RolesPagePermision rolesPagePermision = buildNewPermissionEntity(rolesAccess, requestedPageId);
					rolesPagePermision = rolesManagementService.saveRolesPagePermission(rolesPagePermision);
					data.put("access", toAccessResponse(rolesPagePermision));
				}
			} catch (TaskTitleException | BadGatewayRequest e) {
				throw e;
			} catch (Exception e) {
				throw new BadGatewayRequest("Permission already added");
			}
			
			
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been updated successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	private RolesPagePermision buildNewPermissionEntity(RolesPagePermisionDto dto, Long pageId) {
		RolesPagePermision entity = new RolesPagePermision();
		entity.setId(null);
		entity.setCanAll(dto.isCanAll());
		entity.setCanView(dto.isCanView());
		entity.setCanCreate(dto.isCanCreate());
		entity.setCanEdit(dto.isCanEdit());
		entity.setCanDelete(dto.isCanDelete());
		entity.setOwnerId(dto.getOwnerId());
		entity.setBranchCode(dto.getBranchCode());

		Pages page = new Pages();
		page.setId(pageId);
		entity.setPageId(page);

		if (dto.getRoleId() != null) {
			Roles role = new Roles();
			role.setId(dto.getRoleId().getId());
			entity.setRoleId(role);
		}
		return entity;
	}

	private Map<String, Object> toAccessResponse(RolesPagePermision entity) {
		if (entity == null) {
			return null;
		}
		Map<String, Object> map = new HashMap<>();
		map.put("id", entity.getId());
		map.put("canAll", entity.isCanAll());
		map.put("canView", entity.isCanView());
		map.put("canCreate", entity.isCanCreate());
		map.put("canEdit", entity.isCanEdit());
		map.put("canDelete", entity.isCanDelete());
		map.put("ownerId", entity.getOwnerId());
		map.put("branchCode", entity.getBranchCode());
		if (entity.getPageId() != null) {
			Map<String, Object> pageMap = new HashMap<>();
			pageMap.put("id", entity.getPageId().getId());
			pageMap.put("tab", entity.getPageId().getTab());
			pageMap.put("label", entity.getPageId().getLabel());
			pageMap.put("path", entity.getPageId().getPath());
			pageMap.put("icon", entity.getPageId().getIcon());
			map.put("pageId", pageMap);
		}
		if (entity.getRoleId() != null) {
			Map<String, Object> roleMap = new HashMap<>();
			roleMap.put("id", entity.getRoleId().getId());
			roleMap.put("role", entity.getRoleId().getRole());
			roleMap.put("roleName", entity.getRoleId().getRoleName());
			map.put("roleId", roleMap);
		}
		return map;
	}
	
	@PostMapping(value = "fetchPremittedPagesRoleWise")
	public ResponseEntity<Map<String, Object>> fetchPremittedPagesRoleWise(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireOwnerAccess(searchCriteria.getOwnerId());
			}
			List<RolesPagePermision> rolesPagePermision = rolesManagementService.fetchPermittedPagesRoleWise(searchCriteria);
			List<RolesPermittedPagesList> rolesPermittedPagesList = rolesPagePermision.stream()
					.map(p -> RolesPermittedPagesList.builder()
							.id(p.getPageId() != null ? p.getPageId().getId() : null)
							.pageId(p.getPageId() != null ? p.getPageId().getId() : null)
							.pageLabel(p.getPageId() != null ? p.getPageId().getLabel() : null)
							.pagePermittedId(p.getId())
							.ownerId(p.getOwnerId())
							.branchCode(p.getBranchCode())
							.roleId(p.getRoleId() != null ? String.valueOf(p.getRoleId().getId()) : null)
							.build())
					.toList();
			
			data.put("pages", rolesPermittedPagesList);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}
	
	@PostMapping(value = "removedPermission")
	public ResponseEntity<Map<String, Object>> removedPermission(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(searchCriteria.getOwnerId());
			}
			int rolesPagePermision = rolesManagementService.removePagesPermission(searchCriteria);
			response.put("data", rolesPagePermision);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "fetch")
	public ResponseEntity<Map<String, Object>> fetchPermission(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireOwnerAccess(searchCriteria.getOwnerId());
			}
			if (!searchCriteria.getItemType().equalsIgnoreCase("pages")) {
				List<RolesPagePermision> rolesPagePermision = rolesManagementService
						.searchRolesPagePermision(searchCriteria);
				data.put("access", rolesPagePermision);
			} else {
				List<Pages> allPages = rolesManagementService.fetchPagesList(searchCriteria);
				if (searchCriteria.getOwnerId() != null && searchCriteria.getOwnerId() > 0L) {
					UserSubscription activeSub = subscriptionPlanService.getActiveValidSubscription(searchCriteria.getOwnerId());
					Map<String, Object> subSummary = subscriptionPlanService.buildSubscriptionSummary(searchCriteria.getOwnerId());
					if (activeSub == null) {
						data.put("pages", List.of());
					} else {
						Set<Long> allowedPageIds = subscriptionPlanService.resolveAllowedPageIds(activeSub);
						List<Pages> filteredPages = allPages.stream()
								.filter(p -> p != null && p.getId() != null && allowedPageIds.contains(p.getId()))
								.toList();
						data.put("pages", filteredPages);
					}
					data.put("totalSystemPages", allPages.size());
					data.put("subscription", subSummary);
				} else {
					data.put("pages", allPages);
				}
			}
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "addSubUser")
	public ResponseEntity<Map<String, Object>> subUser(@RequestBody @Valid UserDto userDtoReq, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (userDtoReq == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(userDtoReq.getOwnerId());
			}
			
			boolean isUpdate = userDtoReq.getId() != null && userDtoReq.getId() > 0L;
			Long targetId = isUpdate ? userDtoReq.getId() : 0L;

			User existingUser = null;
			if (isUpdate) {
				existingUser = userService.findUserById(targetId);
				if (existingUser == null) {
					throw new TaskTitleException("User not found to update.");
				}
				if (authSecurityHelper != null) {
					authSecurityHelper.requireAdminOwnerAccess(existingUser.getOwnerId());
				}
			}

			UserSubscription activeSub = null;
			if (!isUpdate || userDtoReq.getStatus() == 1) {
				activeSub = subscriptionPlanService.requireActiveSubscription(userDtoReq.getOwnerId());
			}

			if (userDtoReq.getStatus() == 1 && activeSub != null) {
				boolean alreadyActiveInSameBranch = isUpdate
						&& existingUser.getStatus() == 1
						&& Objects.equals(existingUser.getBranchCode(), userDtoReq.getBranchCode());
				boolean alreadyActiveForOwner = isUpdate && existingUser.getStatus() == 1;

				int maxPerBranch = subscriptionPlanService.resolveMaxPerBranchUsers(activeSub);
				int maxTotalUsers = subscriptionPlanService.resolveMaxTotalUsers(activeSub);

				if (!alreadyActiveInSameBranch) {
					List<User> branchActiveUsers = userService.findUsersByOwnerIdAndBranch(
							SearchCriteria.builder().branchCode(userDtoReq.getBranchCode()).ownerId(userDtoReq.getOwnerId()).build());
					long otherBranchActiveCount = branchActiveUsers == null ? 0
							: branchActiveUsers.stream().filter(u -> !Objects.equals(u.getId(), targetId)).count();
					if (otherBranchActiveCount + 1 > maxPerBranch) {
						if (!activeSub.isAllowMultiUserLogin()) {
							throw new TaskTitleException("Multi-user login is not enabled in your "
									+ activeSub.getSubscriptionName() + " plan (max " + maxPerBranch
									+ " user per branch). Please upgrade to Premium or Enterprise plan.");
						} else {
							throw new TaskTitleException("Per-branch user limit reached for your "
									+ activeSub.getSubscriptionName() + " plan (" + otherBranchActiveCount + "/"
									+ maxPerBranch + " active users in this office). Please upgrade your subscription plan.");
						}
					}
				}

				if (!alreadyActiveForOwner) {
					List<User> allOwnerSubUsers = userService.findUsers(
							SearchCriteria.builder().ownerId(userDtoReq.getOwnerId()).build());
					long otherTotalActiveCount = allOwnerSubUsers == null ? 0
							: allOwnerSubUsers.stream()
									.filter(u -> u.getStatus() == 1 && !Objects.equals(u.getId(), targetId))
									.count();
					if (otherTotalActiveCount + 1 > maxTotalUsers) {
						if (!activeSub.isAllowMultiUserLogin()) {
							throw new TaskTitleException("Multi-user login is not enabled in your "
									+ activeSub.getSubscriptionName() + " plan (max " + maxTotalUsers
									+ " total user). Please upgrade to Premium or Enterprise plan.");
						} else {
							throw new TaskTitleException("Total user limit reached for your "
									+ activeSub.getSubscriptionName() + " plan (" + otherTotalActiveCount + "/"
									+ maxTotalUsers + " active users). Please upgrade your subscription plan.");
						}
					}
				}
			}
			
			// Check email uniqueness (excluding target user)
			User userByEmail = userService.findOtherUserByEmail(userDtoReq.getEmail_id(), targetId);
			if (userByEmail != null) {
				throw new TaskTitleException("Email id already registered with us.");
			}
			
			// Check mobile uniqueness (excluding target user)
			User userByMobile = userService.findOtherUserByMobile(userDtoReq.getMobile_no(), targetId);
			if (userByMobile != null) {
				throw new TaskTitleException("Mobile Number already registered with us.");
			}
			
			String previousEmail = null;
			User user;
			if (isUpdate) {
				user = existingUser;
				previousEmail = existingUser.getEmail_id();
				user.setName(userDtoReq.getName());
				user.setEmail_id(userDtoReq.getEmail_id());
				user.setMobile_no(userDtoReq.getMobile_no());
				user.setRole(userDtoReq.getRole());
				user.setStatus(userDtoReq.getStatus());
				user.setBranchCode(userDtoReq.getBranchCode());
				user.setOwnerId(userDtoReq.getOwnerId());
				// Only update password if a new plain password was provided
				if (userDtoReq.getPassword() != null && !userDtoReq.getPassword().trim().isEmpty()) {
					String rawPwd = userDtoReq.getPassword().trim();
					if (!rawPwd.startsWith("$2a$") && !rawPwd.startsWith("$2b$") && !rawPwd.startsWith("$2y$")) {
						user.setPassword(User.PASSWORD_ENCODER.encode(rawPwd));
					}
				}
			} else {
				user = objectMapper.convertValue(userDtoReq, User.class);
				user.setId(null);
				if (userDtoReq.getPassword() != null) {
					String rawPwd = userDtoReq.getPassword().trim();
					if (!rawPwd.startsWith("$2a$") && !rawPwd.startsWith("$2b$") && !rawPwd.startsWith("$2y$")) {
						user.setPassword(User.PASSWORD_ENCODER.encode(rawPwd));
					} else {
						user.setPassword(rawPwd);
					}
				}
				user.setCreated_at(new Timestamp(new Date().getTime()));
				user.setSoftwareKey(LicenseKeyGenerator.generateLicenseKey());
			}
			
			user = userService.saveSubUser(user);
			if (isUpdate && userDetailService != null) {
				userDetailService.evictUserFromCache(previousEmail);
				userDetailService.evictUserFromCache(user.getEmail_id());
			}

			UserDto savedUserDto = objectMapper.convertValue(user, UserDto.class);
			savedUserDto.setPassword("");
			data.put("user", savedUserDto);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", isUpdate ? "User updated successfully." : "User created successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "userList")
	public ResponseEntity<Map<String, Object>> userList(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireOwnerAccess(searchCriteria.getOwnerId());
			}
		
			List<UserDto> users = userService.findUsers(searchCriteria)
			        .stream()
			        .map(u -> {
			            UserDto dto = objectMapper.convertValue(u, UserDto.class);
			            dto.setPassword("");
			            return dto;
			        })
			        .toList();
            data.put("userList", users);
            data.put("subscription", subscriptionPlanService.buildSubscriptionSummary(searchCriteria.getOwnerId()));
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Users has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}
	
	@PostMapping(value = "subscriptionList")
	public ResponseEntity<Map<String, Object>> subscriptionList() {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
			List<SubscriptionPlan> subscriptionPlanList = subscriptionPlanService.subscriptionPlanList();
			data.put("subscriptionPlanList", subscriptionPlanList);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Users has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
	}
	
	@PostMapping(value = "userSubscriptionList")
	public ResponseEntity<Map<String, Object>> userSubscriptionList(@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(searchCriteria.getOwnerId());
		}
			List<UserSubscription> subscriptionPlanList = subscriptionPlanService.userSubscriptionPlanList(searchCriteria);
			data.put("mysubscriptionList", subscriptionPlanList);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Users has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
	}
	
	
//	/////////////////////////////////////////////////////////////addd employee user ///////////////////////////////////////
	@PostMapping(value = "addEmpUser")
	public ResponseEntity<Map<String, Object>> addEmpUser(@RequestBody @Valid UserDto userDtoReq, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (userDtoReq == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(userDtoReq.getOwnerId());
			}
			
			boolean isUpdate = userDtoReq.getId() != null && userDtoReq.getId() > 0L;
			Long targetId = isUpdate ? userDtoReq.getId() : 0L;

			User existingUser = null;
			if (isUpdate) {
				existingUser = userService.findUserById(targetId);
				if (existingUser == null) {
					throw new TaskTitleException("User not found to update.");
				}
				if (authSecurityHelper != null) {
					authSecurityHelper.requireAdminOwnerAccess(existingUser.getOwnerId());
				}
			}

			UserSubscription activeSub = null;
			if (!isUpdate || userDtoReq.getStatus() == 1) {
				activeSub = subscriptionPlanService.requireActiveSubscription(userDtoReq.getOwnerId());
			}

			List<User> branchActiveUsers = userService.findUsersByOwnerIdAndBranch(SearchCriteria.builder().branchCode(userDtoReq.getBranchCode()).ownerId(userDtoReq.getOwnerId()).build());
		    if(!activeSub.isAllowToEmployeeManagement()) {
		    	throw new TaskTitleException("you are not authorized to add employee");	
		    }else {
		    	
		    }
			
			// Check email uniqueness (excluding target user)
			User userByEmail = userService.findOtherUserByEmail(userDtoReq.getEmail_id(), targetId);
			if (userByEmail != null) {
				throw new TaskTitleException("Email id already registered with us.");
			}
			
			// Check mobile uniqueness (excluding target user)
			User userByMobile = userService.findOtherUserByMobile(userDtoReq.getMobile_no(), targetId);
			if (userByMobile != null) {
				throw new TaskTitleException("Mobile Number already registered with us.");
			}
			
			String previousEmail = null;
			User user;
			if (isUpdate) {
				user = existingUser;
				previousEmail = existingUser.getEmail_id();
				user.setName(userDtoReq.getName());
				user.setEmail_id(userDtoReq.getEmail_id());
				user.setMobile_no(userDtoReq.getMobile_no());
				user.setRole(userDtoReq.getRole());
				user.setStatus(userDtoReq.getStatus());
				user.setBranchCode(userDtoReq.getBranchCode());
				user.setOwnerId(userDtoReq.getOwnerId());
				// Only update password if a new plain password was provided
				if (userDtoReq.getPassword() != null && !userDtoReq.getPassword().trim().isEmpty()) {
					String rawPwd = userDtoReq.getPassword().trim();
					if (!rawPwd.startsWith("$2a$") && !rawPwd.startsWith("$2b$") && !rawPwd.startsWith("$2y$")) {
						user.setPassword(User.PASSWORD_ENCODER.encode(rawPwd));
					}
				}
			} else {
				user = objectMapper.convertValue(userDtoReq, User.class);
				user.setId(null);
				if (userDtoReq.getPassword() != null) {
					String rawPwd = userDtoReq.getPassword().trim();
					if (!rawPwd.startsWith("$2a$") && !rawPwd.startsWith("$2b$") && !rawPwd.startsWith("$2y$")) {
						user.setPassword(User.PASSWORD_ENCODER.encode(rawPwd));
					} else {
						user.setPassword(rawPwd);
					}
				}
				user.setCreated_at(new Timestamp(new Date().getTime()));
				user.setSoftwareKey(LicenseKeyGenerator.generateLicenseKey());
			}
			
			user = userService.saveSubUser(user);
			if (isUpdate && userDetailService != null) {
				userDetailService.evictUserFromCache(previousEmail);
				userDetailService.evictUserFromCache(user.getEmail_id());
			}

			UserDto savedUserDto = objectMapper.convertValue(user, UserDto.class);
			savedUserDto.setPassword("");
			data.put("user", savedUserDto);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", isUpdate ? "User updated successfully." : "User created successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}
}
