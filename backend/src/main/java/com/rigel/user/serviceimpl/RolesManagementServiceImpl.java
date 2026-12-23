package com.rigel.user.serviceimpl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheConfig;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.dao.IRolesManagementDao;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.Pages;
import com.rigel.user.model.RolesPagePermision;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.dto.MenuDto;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.service.IRolesManagementService;

import jakarta.validation.ValidationException;

@Service
//@CacheConfig(cacheNames = "userCache", keyGenerator = "TransferKeyGenerator")
public class RolesManagementServiceImpl implements IRolesManagementService {
	
	@Autowired
	private IRolesManagementDao rolesManagementDao;

	@Override
	public RolesPagePermision saveRolesPagePermission(RolesPagePermision rolesPagePermision) {
		if (rolesPagePermision.getOwnerId() == null || rolesPagePermision.getOwnerId() < 1L) {
			throw new ValidationException("Session Expired, Please Login again then try....");			
		}
		return rolesManagementDao.saveRolesPagePermission(rolesPagePermision);
	}

	@Override
	public List<RolesPagePermision> searchRolesPagePermision(SearchCriteria criteria) {
		return rolesManagementDao.searchRolesPagePermision(criteria);
	}

	@Override
	public List<Pages> fetchPagesList(SearchCriteria criteria) {
		return rolesManagementDao.fetchPagesList(criteria);
	}

	@Override
	public RolesPagePermision findRolesPagePermissionById(String id) {
		return rolesManagementDao.findRolesPagePermissionById(id);
	}

	@Override
	public List<MenuDto> getMenus(List<Integer> ids,Long roleId, Long ownerId,String branchCode) {
		return rolesManagementDao.getMenus(ids,roleId, ownerId,branchCode);
	}

	@Override
	public Long getRoleIdByRole(String role) {
		return rolesManagementDao.getRoleIdByRole(role);
	}

	@Override
	public OfficeBranch saveOfficeBranch(OfficeBranch officeBranch) {
		officeBranch.setStatus(true);
		officeBranch.setCreatedAt(LocalDateTime.now());
		return rolesManagementDao.saveOfficeBranch(officeBranch);
	}

	@Override
	public List<OfficeBranch> searchOfficeBranch(SearchCriteria search) {
		return rolesManagementDao.searchOfficeBranch(search);
	}

	@Override
	public OfficeBranch updateOfficeBranch(OfficeBranch officeBranch) {
		return rolesManagementDao.updateOfficeBranch(officeBranch);
	}

	@Override
	public SubscriptionPlan findBySubscriptionCode(String code) {
		return rolesManagementDao.findBySubscriptionCode(code);
	}

	@Override
	public List<RolesPagePermision> fetchPermittedPagesRoleWise(SearchCriteria criteria) {
		return rolesManagementDao.fetchPermittedPagesRoleWise(criteria);
	}

	@Override
	public int removePagesPermission(SearchCriteria criteria) {
		return rolesManagementDao.removePagesPermission(criteria);
	}

	
	
}