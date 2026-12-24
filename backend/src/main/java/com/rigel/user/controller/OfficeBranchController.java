package com.rigel.user.controller;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.annotation.ApiSecured;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.User;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.dto.OfficeBranchDto;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.security.AuthSecurityHelper;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.IUserService;
import com.rigel.user.util.UploadFileUtlity;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/branch/")
@ApiSecured
@Tag(name = "User Api", description = "User API endpoints")
public class OfficeBranchController {

	Logger logger = LoggerFactory.getLogger(OfficeBranchController.class);

	@Autowired
	ObjectMapper objectMapper;

	@Autowired
	IRolesManagementService rolesManagementService;

	@Autowired
	IUserService userService;
	
	@Autowired
	ISubscriptionPlanService subscriptionPlanService;

	@Autowired(required = false)
	AuthSecurityHelper authSecurityHelper;

	@PostMapping(value = "save", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<Map<String, Object>> save(@ModelAttribute @Valid OfficeBranchDto officeBranchDto, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (officeBranchDto == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(officeBranchDto.getOwnerId());
			}
						
			if (officeBranchDto.getId() != null&&!officeBranchDto.getId().isBlank()&&officeBranchDto.getId().length()>10) {
				OfficeBranch existingBranch = rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(officeBranchDto.getOwnerId()).itemId(officeBranchDto.getId()).build()).stream().findFirst().orElse(null);
				if (existingBranch == null) {
					throw new TaskTitleException("Office branch not found.");
				}
				if (authSecurityHelper != null) {
					authSecurityHelper.requireAdminOwnerAccess(existingBranch.getOwnerId());
				}
				if (!existingBranch.isStatus() && officeBranchDto.isStatus()) {
					final String targetBranchId = existingBranch.getId();
					UserSubscription activeSub = subscriptionPlanService.requireActiveSubscription(officeBranchDto.getOwnerId());
					List<OfficeBranch> allBranches = rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(officeBranchDto.getOwnerId()).build());
					long otherActiveCount = allBranches == null ? 0 : allBranches.stream()
							.filter(b -> b.isStatus() && !Objects.equals(b.getId(), targetBranchId))
							.count();
					int maxBranches = subscriptionPlanService.resolveMaxBranches(activeSub);
					if (otherActiveCount >= maxBranches) {
						if (!activeSub.isMultipleBranch()) {
							throw new TaskTitleException("Your current " + activeSub.getSubscriptionName()
									+ " plan allows only " + maxBranches
									+ " active office/branch (multi-branch is not enabled). Please upgrade your subscription plan to activate more offices.");
						} else {
							throw new TaskTitleException("Active office/branch limit reached for your "
									+ activeSub.getSubscriptionName() + " plan (" + otherActiveCount + "/" + maxBranches
									+ " active branches). Please upgrade your subscription plan.");
						}
					}
				}
				existingBranch.setBranchName(officeBranchDto.getBranchName());
				existingBranch.setAddress(officeBranchDto.getAddress());
				existingBranch.setAdditionalDetails(officeBranchDto.getAdditionalDetails());
				existingBranch.setStatus(officeBranchDto.isStatus());
				existingBranch.setUpdatedAt(LocalDateTime.now());
				
				existingBranch.setCinNumber(officeBranchDto.getCinNumber());
				existingBranch.setShopType(officeBranchDto.getShopType());
				existingBranch.setGstNumber(officeBranchDto.getGstNumber());
				existingBranch.setPanNumber(officeBranchDto.getPanNumber());
				existingBranch.setState(officeBranchDto.getState());
				existingBranch.setCity(officeBranchDto.getCity());
				existingBranch.setPincode(officeBranchDto.getPincode());
				if(officeBranchDto.getOfcLat()!=null) {
					existingBranch.setOfcLat(officeBranchDto.getOfcLat());
					existingBranch.setOfcLng(officeBranchDto.getOfcLng());
					existingBranch.setCenterRedious(officeBranchDto.getCenterRedious());
				}
				
				String fileName = UploadFileUtlity.uploadLogo(officeBranchDto.getLogo(),existingBranch.getBranchCode());

				if(fileName!=null) {
				  existingBranch.setBranchLogo(fileName);
				}
				existingBranch=rolesManagementService.updateOfficeBranch(existingBranch);				
//				System.out.println("Logo: " + logo);
//				System.out.println("Type: " + (logo != null ? logo.getClass().getName() : "null"));
				officeBranchDto.setLogo(null);
				data.put("branch", existingBranch);
			} else {
				UserSubscription activeSub = subscriptionPlanService.requireActiveSubscription(officeBranchDto.getOwnerId());
				List<OfficeBranch> existingBranchList = rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(officeBranchDto.getOwnerId()).build());
				long activeBranchCount = existingBranchList == null ? 0 : existingBranchList.stream()
						.filter(OfficeBranch::isStatus)
						.count();
				int maxBranches = subscriptionPlanService.resolveMaxBranches(activeSub);
				if (officeBranchDto.isStatus() && activeBranchCount >= maxBranches) {
					if (!activeSub.isMultipleBranch()) {
						throw new TaskTitleException("Your current " + activeSub.getSubscriptionName()
								+ " plan allows only " + maxBranches
								+ " active office/branch (multi-branch is not enabled). Please upgrade your subscription plan to add more offices.");
					} else {
						throw new TaskTitleException("Active office/branch limit reached for your "
								+ activeSub.getSubscriptionName() + " plan (" + activeBranchCount + "/" + maxBranches
								+ " active branches). Please upgrade your subscription plan.");
					}
				}
				int maxNo = existingBranchList == null ? 0 : existingBranchList.stream().mapToInt(b -> {
					try {
						String code = b.getBranchCode();
						return (code != null && code.length() > 6) ? Integer.parseInt(code.substring(6)) : 0;
					} catch (Exception ex) {
						return 0;
					}
				}).max().orElse(0);
				OfficeBranch officeBranch = objectMapper.convertValue(officeBranchDto,OfficeBranch.class);
				officeBranch.setId(null);
				officeBranch.setBranchCode("BRT"+String.format("%03d", officeBranch.getOwnerId() != null ? officeBranch.getOwnerId() : 0L)+String.format("%02d", maxNo+1));
				String fileName = UploadFileUtlity.uploadLogo(officeBranchDto.getLogo(),officeBranch.getBranchCode());
				if(fileName!=null) {
					officeBranch.setBranchLogo(fileName);
				}
				officeBranch = rolesManagementService.saveOfficeBranch(officeBranch);
//				System.out.println("Logo: " + logo);
//				System.out.println("Type: " + (logo != null ? logo.getClass().getName() : "null"));
				data.put("branch", officeBranch);
			}
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been updated successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "search")
	public ResponseEntity<Map<String, Object>> fetchOffice(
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
			List<OfficeBranch> branchList = rolesManagementService.searchOfficeBranch(searchCriteria);
			data.put("branchList", branchList);
			data.put("subscription", subscriptionPlanService.buildSubscriptionSummary(searchCriteria.getOwnerId()));
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your access has been fetch successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "check-multi-branch")
	public ResponseEntity<Map<String, Object>> checkMultiBranch(
			@RequestBody(required = false) SearchCriteria searchCriteria) {
		Long ownerId = searchCriteria != null ? searchCriteria.getOwnerId() : null;
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(ownerId);
		}
		UserSubscription activeSub = subscriptionPlanService.requireMultipleBranchAccess(ownerId);

		Map<String, Object> data = new HashMap<>();
		data.put("allowed", true);
		data.put("multipleBranch", true);
		data.put("planName", activeSub.getSubscriptionName());

		Map<String, Object> response = new HashMap<>();
		response.put("data", data);
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Multi-branch access allowed.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

}
