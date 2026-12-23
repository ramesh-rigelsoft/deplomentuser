package com.rigel.user.service;

import java.util.List;
import java.util.Map;
import java.util.Set;

import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.UserSubscriptionLog;
import com.rigel.user.model.dto.SearchCriteria;

public interface ISubscriptionPlanService {
	
  public SubscriptionPlan saveSubscriptionPlan();
  
  public List<SubscriptionPlan> subscriptionPlanList();
  
  public List<UserSubscription> userSubscriptionPlanList(SearchCriteria searchCriteria);  
  
  public UserSubscription getSubscriptionPlanByOwnerId(Long ownerId);
  
  public UserSubscription saveUserSubscriptionPlan(UserSubscription userSubscriptionPlan);
  public UserSubscriptionLog saveUserSubscriptionLogPlan(UserSubscriptionLog userSubscriptionPlan);
  
  public void deactivateSubscription(Long ownerId);

  public UserSubscription getActiveValidSubscription(Long ownerId);

  public UserSubscription requireActiveSubscription(Long ownerId);

  public Set<Long> resolveAllowedPageIds(UserSubscription subscription);

  public int resolveMaxBranches(UserSubscription subscription);

  public int resolveMaxPerBranchUsers(UserSubscription subscription);

  public int resolveMaxTotalUsers(UserSubscription subscription);

  public boolean isMultipleBranchAllowed(UserSubscription subscription);

  public boolean isLowStockAlertAllowed(UserSubscription subscription);

  public UserSubscription requireMultipleBranchAccess(Long ownerId);

  public UserSubscription requireLowStockAlertAccess(Long ownerId);

  public Map<String, Object> buildSubscriptionSummary(Long ownerId);

}
