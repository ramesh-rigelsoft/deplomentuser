package com.rigel.user.serviceimpl;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.IRolesManagementDao;
import com.rigel.user.dao.ISubscriptionPlanDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.UserSubscriptionLog;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.util.PagePermission;

@Service
public class SubscriptionPlanServiceImpl implements ISubscriptionPlanService {
	
	@Autowired
	IRolesManagementDao rolesManagementDao;
	
	@Autowired
	ISubscriptionPlanDao subscriptionPlanDao;
	
	@Autowired
	PageService pageService;

	@Override
	public SubscriptionPlan saveSubscriptionPlan() {
		
		

		LocalDateTime baseTime = LocalDateTime.now();

		List<SubscriptionPlan> plans = List.of(

				// 1. BASIC PLAN - ₹399/month
				SubscriptionPlan.builder()
						.subscriptionName("BASIC")
						.subscriptionCode("RASUB01")
						.subscriptionType("YEARLY")
						.amountPerMonth(399.0)
						.month(12)
						.gst(861.84)
						.totalAmount(5649.84)
						.currency("INR")
						.durationUnit("MONTH")
						.durationValue(12)
						.branchCount(1)
						.isMultipleBranch(false)
						.perBranchUser(1)
						.isAllowMultiUserLogin(false)
						.totalUserCount(1)
						.status(true)
						.description("Ideal for single shops starting with billing, inventory, IMEI/Serial tracking, stock report & E-NoteBook.")
						.features("Admin Login, Role Assign & Change, Entry, Inventory, IMEI/Serial/Mobile Tracking, Stock Report, Bulk Import, Entry Item Tracking, Return/Replace Item, Garbage Item, Print/View Invoice (All Printers), GST & Non-GST Billing, E-NoteBook")
						.permissions(String.join(",",
								//1
								PagePermission.INBOUND_VIEW,
								PagePermission.INVENTORY_VIEW,
								PagePermission.OUTBOUND_VIEW,
								PagePermission.SUMMARY_REPORT,
								PagePermission.PARTY,
								PagePermission.PARTY_LIST,
								PagePermission.ACCOUNT_SETTING,
								// Excel Reports
								PagePermission.REPORT_CURRENT_STOCK_DOWNLOAD,
								// Invoice Share, Preview & Download
								PagePermission.INVOICE_VIEW,
								PagePermission.INVOICE_DOWNLOAD))
						.isAllowToRepaireManagement(false)
						.isAllowToEmployeeManagement(false)
						.isAllowToCreateCatalog(false)
						.isAllowToViewDashboard(false)
						.isAllowToDownloadInvoice(true)
						.isAllowToShareInvoiceOnWhatsApps(false)
						.isAllowToPrintBarcode(false)
						.isAllowToViewTransitionHistory(false)
						.isAllowLowStockAlert(false)
						.isAllowToDownloadCAReport(false)
						.isAllowToDownloadSalesReport(false)
						.isAllowToDownloadEntryReport(false)
						.isAllowToDownloadExpenseReport(false)
						.isAllowToDownloadRepaireReport(false)
						.isAllowToDownloadStockReport(true)
						.createdAt(baseTime.plusSeconds(1))
						.updatedAt(baseTime.plusSeconds(1))
						.pagesId(pageService.getPagesByIds(2, 3, 4, 5, 7, 8, 18))
						.build(),

				// 2. PRO PLAN - ₹799/month
				SubscriptionPlan.builder()
						.subscriptionName("PRO")
						.subscriptionCode("RASUB02")
						.subscriptionType("YEARLY")
						.amountPerMonth(799.0)
						.month(12)
						.gst(1725.84)
						.totalAmount(11313.84)
						.currency("INR")
						.durationUnit("MONTH")
						.durationValue(12)
						.branchCount(1)
						.isMultipleBranch(false)
						.perBranchUser(1)
						.isAllowMultiUserLogin(false)
						.totalUserCount(1)
						.status(true)
						.description("Complete shop operations with Analytics Dashboard, Barcode Print, Expense Tracking, Stock Alerts & Payment History.")
						.features("All Basic Features, Barcode Print, Complete Analytics Dashboard, Low Stock Alert, Dead Stock Alert, Fast Selling Alert, Expense Management, Vendor & Customer Payment History & Tracking")
						.permissions(String.join(",",
								//1
								PagePermission.INBOUND_VIEW,
								PagePermission.INVENTORY_VIEW,
								PagePermission.OUTBOUND_VIEW,
								PagePermission.SUMMARY_REPORT,
								PagePermission.PARTY,
								PagePermission.PARTY_LIST,
								PagePermission.ACCOUNT_SETTING,
								//2
								PagePermission.DASHBOARD_VIEW,
								PagePermission.EXPENSE_VIEW,
								PagePermission.GARBAGE_LIST,
								PagePermission.TRANSACTION_VIEW,
								// Excel Reports
								PagePermission.REPORT_CURRENT_STOCK_DOWNLOAD,
								// Invoice Share, Preview & Download
								PagePermission.INVOICE_VIEW,
								PagePermission.INVOICE_DOWNLOAD,
								PagePermission.INVOICE_SHARE
								))
						.isAllowToRepaireManagement(false)
						.isAllowToEmployeeManagement(false)
						.isAllowToCreateCatalog(false)
						.isAllowToViewDashboard(true)
						.isAllowToDownloadInvoice(true)
						.isAllowToShareInvoiceOnWhatsApps(true)
						.isAllowToPrintBarcode(true)
						.isAllowToViewTransitionHistory(true)
						.isAllowLowStockAlert(true)
						.isAllowToDownloadCAReport(false)
						.isAllowToDownloadSalesReport(false)
						.isAllowToDownloadEntryReport(false)
						.isAllowToDownloadExpenseReport(false)
						.isAllowToDownloadRepaireReport(false)
						.isAllowToDownloadStockReport(true)
						.createdAt(baseTime.plusSeconds(2))
						.updatedAt(baseTime.plusSeconds(2))
						.pagesId(pageService.getPagesByIds(1,2, 3, 4, 5,6, 7, 8,11,12,18))
						.build(),
				// 3. PRO MAX PLAN - ₹999/month
				SubscriptionPlan.builder()
						.subscriptionName("PRO MAX")
						.subscriptionCode("RASUB04")
						.subscriptionType("YEARLY")
						.amountPerMonth(999.0)
						.month(12)
						.gst(2157.84)
						.totalAmount(14145.84)
						.currency("INR")
						.durationUnit("MONTH")
						.durationValue(12)
						.branchCount(1)
						.isMultipleBranch(false)
						.perBranchUser(1)
						.isAllowMultiUserLogin(false)
						.totalUserCount(1)
						.status(true)
						.description("All Pro features plus Repair Management and full downloadable Sales, Entry, Expense, Repair & CA Reports.")
						.features("All Pro Features, Repair Management, Sales Report, Entry Report, Expense Report, Repair Report, CA Report")
						.permissions(String.join(",",
								//1
								PagePermission.INBOUND_VIEW,
								PagePermission.INVENTORY_VIEW,
								PagePermission.OUTBOUND_VIEW,
								PagePermission.SUMMARY_REPORT,
								PagePermission.PARTY,
								PagePermission.PARTY_LIST,
								PagePermission.ACCOUNT_SETTING,
								//2
								PagePermission.DASHBOARD_VIEW,
								PagePermission.EXPENSE_VIEW,
								PagePermission.GARBAGE_LIST,
								PagePermission.TRANSACTION_VIEW,
								//3
								PagePermission.REPAIR_CREATE,
								PagePermission.REPAIR_LIST,
								PagePermission.REPAIR_VIEW,
								// Excel Reports
								PagePermission.REPORT_SALES_DOWNLOAD,
								PagePermission.REPORT_ENTRY_DOWNLOAD,
								PagePermission.REPORT_EXPENSE_DOWNLOAD,
								PagePermission.REPORT_REPAIR_DOWNLOAD,
								PagePermission.REPORT_CA_DOWNLOAD,
								PagePermission.REPORT_CURRENT_STOCK_DOWNLOAD,
								// Invoice Share, Preview & Download
								PagePermission.INVOICE_VIEW,
								PagePermission.INVOICE_DOWNLOAD,
								PagePermission.INVOICE_SHARE
								))
						.isAllowToRepaireManagement(true)
						.isAllowToEmployeeManagement(false)
						.isAllowToCreateCatalog(false)
						.isAllowToViewDashboard(true)
						.isAllowToDownloadInvoice(true)
						.isAllowToShareInvoiceOnWhatsApps(true)
						.isAllowToPrintBarcode(true)
						.isAllowToViewTransitionHistory(true)
						.isAllowLowStockAlert(true)
						.isAllowToDownloadCAReport(true)
						.isAllowToDownloadSalesReport(true)
						.isAllowToDownloadEntryReport(true)
						.isAllowToDownloadExpenseReport(true)
						.isAllowToDownloadRepaireReport(true)
						.isAllowToDownloadStockReport(true)
						.createdAt(baseTime.plusSeconds(3))
						.updatedAt(baseTime.plusSeconds(3))
						.pagesId(pageService.getPagesByIds(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,18))
						.build(),

				// 4. PREMIUM PLAN - ₹1500/month
				SubscriptionPlan.builder()
						.subscriptionName("PREMIUM")
						.subscriptionCode("RASUB03")
						.subscriptionType("YEARLY")
						.amountPerMonth(1500.0)
						.month(12)
						.gst(3240.0)
						.totalAmount(21240.0)
						.currency("INR")
						.durationUnit("MONTH")
						.durationValue(12)
						.branchCount(1)
						.isMultipleBranch(false)
						.perBranchUser(2)
						.isAllowMultiUserLogin(true)
						.totalUserCount(2)
						.status(true)
						.description("All Pro Max features plus full Employee Management (Attendance, Salary, Profile, Leave Approve/Reject) with up to 10 Staff Logins on Employee Portal App.")
						.features("All Pro Max Features, Employee Management, Attendance, Salary, Employee Profile, Leave Approve/Reject, Max 10 Staff Login (Employee Portal App), Online Catalog")
						.permissions(String.join(",",
								//1
								PagePermission.INBOUND_VIEW,
								PagePermission.INVENTORY_VIEW,
								PagePermission.OUTBOUND_VIEW,
								PagePermission.SUMMARY_REPORT,
								PagePermission.PARTY,
								PagePermission.PARTY_LIST,
								PagePermission.ACCOUNT_SETTING,
								//2
								PagePermission.DASHBOARD_VIEW,
								PagePermission.EXPENSE_VIEW,
								PagePermission.GARBAGE_LIST,
								PagePermission.TRANSACTION_VIEW,
								//3
								PagePermission.REPAIR_CREATE,
								PagePermission.REPAIR_LIST,
								PagePermission.REPAIR_VIEW,
								//4 employee
								PagePermission.EMPLOYEE_VIEW,
								PagePermission.EMPLOYEE_SAVE,
								PagePermission.SALARY_VIEW,
								PagePermission.SALARY_SAVE,
								PagePermission.SALARY_HISTORY_VIEW,
								// Excel Reports
								PagePermission.REPORT_SALES_DOWNLOAD,
								PagePermission.REPORT_ENTRY_DOWNLOAD,
								PagePermission.REPORT_EXPENSE_DOWNLOAD,
								PagePermission.REPORT_REPAIR_DOWNLOAD,
								PagePermission.REPORT_CA_DOWNLOAD,
								PagePermission.REPORT_CURRENT_STOCK_DOWNLOAD,
								
								// Invoice Share, Preview & Download
								PagePermission.INVOICE_VIEW,
								PagePermission.INVOICE_DOWNLOAD,
								PagePermission.INVOICE_SHARE,
								// Catalog Management
								PagePermission.CATALOG_VIEW,
								PagePermission.CATALOG_CREATE,
								PagePermission.CATALOG_IMAGE_UPLOAD,
								PagePermission.CATALOG_PUBLISH,
								PagePermission.CATALOG_DELETE))
						.isAllowToRepaireManagement(true)
						.isAllowToEmployeeManagement(true)
						.isAllowToCreateCatalog(false)
						.isAllowToViewDashboard(true)
						.isAllowToDownloadInvoice(true)
						.isAllowToShareInvoiceOnWhatsApps(true)
						.isAllowToPrintBarcode(true)
						.isAllowToViewTransitionHistory(true)
						.isAllowLowStockAlert(true)
						.isAllowToDownloadCAReport(true)
						.isAllowToDownloadSalesReport(true)
						.isAllowToDownloadEntryReport(true)
						.isAllowToDownloadExpenseReport(true)
						.isAllowToDownloadRepaireReport(true)
						.isAllowToDownloadStockReport(true)
						.createdAt(baseTime.plusSeconds(4))
						.updatedAt(baseTime.plusSeconds(4))
						.pagesId(pageService.getPagesByIds(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,18))
						.build(),

				// 5. ENTERPRISE PLAN - ₹3000/month
				SubscriptionPlan.builder()
						.subscriptionName("ENTERPRISE")
						.subscriptionCode("RASUB05")
						.subscriptionType("YEARLY")
						.amountPerMonth(3000.0)
						.month(12)
						.gst(6480.0)
						.totalAmount(42480.0)
						.currency("INR")
						.durationUnit("MONTH")
						.durationValue(12)
						.branchCount(3)
						.isMultipleBranch(true)
						.perBranchUser(2)
						.isAllowMultiUserLogin(true)
						.totalUserCount(6)
						.status(true)
						.description("Multi-branch Enterprise plan with 3 Branches, 6 Login Users, all Premium features & Employee Management (up to 10 Staff Logins on Employee Portal App).")
						.features("3 Branches, 6 Login Users, All Premium Features, Employee Management, Attendance, Salary, Employee Profile, Leave Approve/Reject, Max 10 Staff Login (Employee Portal App), Online Catalog")
						.permissions(String.join(",",
								//1
								PagePermission.INBOUND_VIEW,
								PagePermission.INVENTORY_VIEW,
								PagePermission.OUTBOUND_VIEW,
								PagePermission.SUMMARY_REPORT,
								PagePermission.PARTY,
								PagePermission.PARTY_LIST,
								PagePermission.ACCOUNT_SETTING,
								//2
								PagePermission.DASHBOARD_VIEW,
								PagePermission.EXPENSE_VIEW,
								PagePermission.GARBAGE_LIST,
								PagePermission.TRANSACTION_VIEW,
								//3
								PagePermission.REPAIR_CREATE,
								PagePermission.REPAIR_LIST,
								PagePermission.REPAIR_VIEW,
								//4 employee
								PagePermission.EMPLOYEE_VIEW,
								PagePermission.EMPLOYEE_SAVE,
								PagePermission.SALARY_VIEW,
								PagePermission.SALARY_SAVE,
								PagePermission.SALARY_HISTORY_VIEW,
								// Excel Reports
								PagePermission.REPORT_SALES_DOWNLOAD,
								PagePermission.REPORT_ENTRY_DOWNLOAD,
								PagePermission.REPORT_EXPENSE_DOWNLOAD,
								PagePermission.REPORT_REPAIR_DOWNLOAD,
								PagePermission.REPORT_CA_DOWNLOAD,
								PagePermission.REPORT_CURRENT_STOCK_DOWNLOAD,
								// Invoice Share, Preview & Download
								PagePermission.INVOICE_VIEW,
								PagePermission.INVOICE_DOWNLOAD,
								PagePermission.INVOICE_SHARE,
								// Catalog Management
								PagePermission.CATALOG_VIEW,
								PagePermission.CATALOG_CREATE,
								PagePermission.CATALOG_IMAGE_UPLOAD,
								PagePermission.CATALOG_PUBLISH,
								PagePermission.CATALOG_DELETE))
						.isAllowToRepaireManagement(true)
						.isAllowToEmployeeManagement(true)
						.isAllowToCreateCatalog(false)
						.isAllowToViewDashboard(true)
						.isAllowToDownloadInvoice(true)
						.isAllowToShareInvoiceOnWhatsApps(true)
						.isAllowToPrintBarcode(true)
						.isAllowToViewTransitionHistory(true)
						.isAllowLowStockAlert(true)
						.isAllowToDownloadCAReport(true)
						.isAllowToDownloadSalesReport(true)
						.isAllowToDownloadEntryReport(true)
						.isAllowToDownloadExpenseReport(true)
						.isAllowToDownloadRepaireReport(true)
						.isAllowToDownloadStockReport(true)
						.createdAt(baseTime.plusSeconds(5))
						.updatedAt(baseTime.plusSeconds(5))
						.pagesId(pageService.getPagesByIds(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,18))
						.build()
		);
		plans.forEach(sp -> rolesManagementDao.saveSubscriptionPlan(sp));

		return null;
	}

	@Override
	public UserSubscription getSubscriptionPlanByOwnerId(Long ownerId) {
		return rolesManagementDao.getSubscriptionPlanByOwnerId(ownerId);
	}

	@Override
	public UserSubscription saveUserSubscriptionPlan(UserSubscription userSubscriptionPlan) {
		return subscriptionPlanDao.saveUserSubscription(userSubscriptionPlan);
	}

	@Override
	public void deactivateSubscription(Long ownerId) {
		 subscriptionPlanDao.deactivateSubscription(ownerId);		
	}

	@Override
	public UserSubscriptionLog saveUserSubscriptionLogPlan(UserSubscriptionLog userSubscriptionPlan) {
		return subscriptionPlanDao.saveUserSubscriptionLogPlan(userSubscriptionPlan);
	}

	@Override
	public List<SubscriptionPlan> subscriptionPlanList() {
		return subscriptionPlanDao.subscriptionPlanList();
	}

	@Override
	public List<UserSubscription> userSubscriptionPlanList(SearchCriteria searchCriteria) {
		return subscriptionPlanDao.userSubscriptionPlanList(searchCriteria);
	}

	private LocalDateTime resolveSubscriptionEndAt(UserSubscription sub) {
		if (sub == null) {
			return null;
		}
		LocalDateTime endAt = sub.getSubscriptionEndAt();
		if (endAt == null && sub.getSubscriptionStartAt() != null) {
			int months = sub.getMonth() > 0 ? sub.getMonth()
					: (sub.getSubscriptionDuration() > 0 ? sub.getSubscriptionDuration() : 1);
			endAt = sub.getSubscriptionStartAt().plusMonths(months);
		}
		return endAt;
	}

	@Override
	public UserSubscription getActiveValidSubscription(Long ownerId) {
		if (ownerId == null || ownerId <= 0L) {
			return null;
		}
		UserSubscription sub = rolesManagementDao.getSubscriptionPlanByOwnerId(ownerId);
		if (sub == null || !sub.isActive() || !sub.isStatus() || sub.isQueued()) {
			return null;
		}
		LocalDateTime endAt = resolveSubscriptionEndAt(sub);
		if (endAt != null && LocalDateTime.now().isAfter(endAt)) {
			return null;
		}
		return sub;
	}

	@Override
	public UserSubscription requireActiveSubscription(Long ownerId) {
		UserSubscription sub = (ownerId != null && ownerId > 0L)
				? rolesManagementDao.getSubscriptionPlanByOwnerId(ownerId)
				: null;
		if (sub == null || !sub.isActive() || !sub.isStatus() || sub.isQueued()) {
			throw new TaskTitleException("No active subscription plan found. Please subscribe to a plan first.");
		}
		LocalDateTime endAt = resolveSubscriptionEndAt(sub);
		if (endAt != null && LocalDateTime.now().isAfter(endAt)) {
			throw new TaskTitleException("Your subscription plan (" + sub.getSubscriptionName() + ") expired on "
					+ endAt.toLocalDate() + ". Please renew your subscription.");
		}
		return sub;
	}

	@Override
	public Set<Long> resolveAllowedPageIds(UserSubscription subscription) {
		if (subscription == null) {
			return Collections.emptySet();
		}
		List<Map<Integer, String>> rawPages = null;
		if (subscription.getSubscriptionCode() != null && !subscription.getSubscriptionCode().isBlank()) {
			SubscriptionPlan plan = rolesManagementDao.findBySubscriptionCode(subscription.getSubscriptionCode());
			if (plan != null && plan.getPagesId() != null) {
				rawPages = plan.getPagesId();
			}
		}
		if (rawPages == null) {
			rawPages = subscription.getPagesId();
		}
		if (rawPages == null || rawPages.isEmpty()) {
			return Collections.emptySet();
		}
		Set<Long> ids = new LinkedHashSet<>();
		for (Map<Integer, String> entry : rawPages) {
			if (entry == null) {
				continue;
			}
			for (Object key : entry.keySet()) {
				if (key == null) {
					continue;
				}
				try {
					long parsed = (key instanceof Number)
							? ((Number) key).longValue()
							: Long.parseLong(String.valueOf(key).trim());
					if (parsed > 0L) {
						ids.add(parsed);
					}
				} catch (NumberFormatException ignored) {
				}
			}
		}
		return ids;
	}

	@Override
	public int resolveMaxBranches(UserSubscription subscription) {
		if (subscription == null) {
			return 0;
		}
		return subscription.isMultipleBranch() ? Math.max(1, subscription.getBranchCount()) : 1;
	}

	@Override
	public int resolveMaxPerBranchUsers(UserSubscription subscription) {
		if (subscription == null) {
			return 0;
		}
		return subscription.isAllowMultiUserLogin() ? Math.max(1, subscription.getPerBranchUser()) : 1;
	}

	@Override
	public int resolveMaxTotalUsers(UserSubscription subscription) {
		if (subscription == null) {
			return 0;
		}
		int maxBranches = resolveMaxBranches(subscription);
		int maxPerBranch = resolveMaxPerBranchUsers(subscription);
		if (!subscription.isAllowMultiUserLogin()) {
			return subscription.getTotalUserCount() > 0
					? Math.min(subscription.getTotalUserCount(), maxBranches)
					: maxBranches;
		}
		return subscription.getTotalUserCount() > 0
				? subscription.getTotalUserCount()
				: (maxBranches * maxPerBranch);
	}

	@Override
	public boolean isMultipleBranchAllowed(UserSubscription subscription) {
		if (subscription == null) {
			return false;
		}
		if (subscription.getSubscriptionCode() != null && !subscription.getSubscriptionCode().isBlank()) {
			SubscriptionPlan plan = rolesManagementDao.findBySubscriptionCode(subscription.getSubscriptionCode());
			if (plan != null) {
				return plan.isMultipleBranch();
			}
		}
		return subscription.isMultipleBranch();
	}

	@Override
	public boolean isLowStockAlertAllowed(UserSubscription subscription) {
		if (subscription == null) {
			return false;
		}
		if (subscription.getSubscriptionCode() != null && !subscription.getSubscriptionCode().isBlank()) {
			SubscriptionPlan plan = rolesManagementDao.findBySubscriptionCode(subscription.getSubscriptionCode());
			if (plan != null) {
				return plan.isAllowLowStockAlert();
			}
		}
		return subscription.isAllowLowStockAlert();
	}

	@Override
	public UserSubscription requireMultipleBranchAccess(Long ownerId) {
		UserSubscription activeSub = requireActiveSubscription(ownerId);
		if (!isMultipleBranchAllowed(activeSub)) {
			throw new TaskTitleException(
					"Branch Management is only available on multi-branch subscription plans. Your current "
							+ activeSub.getSubscriptionName()
							+ " plan does not include multi-branch access. Please upgrade to Enterprise plan.");
		}
		return activeSub;
	}

	@Override
	public UserSubscription requireLowStockAlertAccess(Long ownerId) {
		UserSubscription activeSub = requireActiveSubscription(ownerId);
		if (!isLowStockAlertAllowed(activeSub)) {
			throw new TaskTitleException("Low Stock Alert is not included in your current "
					+ activeSub.getSubscriptionName()
					+ " subscription plan. Please upgrade to Pro or higher plan.");
		}
		return activeSub;
	}

	@Override
	public Map<String, Object> buildSubscriptionSummary(Long ownerId) {
		UserSubscription sub = (ownerId != null && ownerId > 0L)
				? rolesManagementDao.getSubscriptionPlanByOwnerId(ownerId)
				: null;
		LocalDateTime endAt = resolveSubscriptionEndAt(sub);
		boolean expired = sub != null && endAt != null && LocalDateTime.now().isAfter(endAt);
		boolean hasActive = sub != null && sub.isActive() && sub.isStatus() && !sub.isQueued() && !expired;
		Set<Long> allowedPageIds = hasActive ? resolveAllowedPageIds(sub) : Collections.emptySet();
		boolean multiBranch = hasActive && isMultipleBranchAllowed(sub);
		boolean lowStockAlert = hasActive && isLowStockAlertAllowed(sub);

		Map<String, Object> summary = new LinkedHashMap<>();
		summary.put("hasActiveSubscription", hasActive);
		summary.put("expired", expired);
		summary.put("planName", sub != null ? sub.getSubscriptionName() : null);
		summary.put("planCode", sub != null ? sub.getSubscriptionCode() : null);
		summary.put("branchCount", hasActive ? resolveMaxBranches(sub) : 0);
		summary.put("multipleBranch", multiBranch);
		summary.put("allowLowStockAlert", lowStockAlert);
		summary.put("perBranchUser", hasActive ? resolveMaxPerBranchUsers(sub) : 0);
		summary.put("allowMultiUserLogin", hasActive && sub.isAllowMultiUserLogin());
		summary.put("totalUserCount", hasActive ? resolveMaxTotalUsers(sub) : 0);
		summary.put("allowedPageIds", hasActive ? allowedPageIds.stream().sorted().toList() : List.of());
		summary.put("allowedPageCount", hasActive ? allowedPageIds.size() : 0);
		summary.put("expiryDate", endAt != null ? endAt.toLocalDate().toString() : null);

		String message = null;
		if (!hasActive) {
			if (expired && sub != null && endAt != null) {
				message = "Your subscription plan (" + sub.getSubscriptionName() + ") expired on "
						+ endAt.toLocalDate() + ". Please renew your subscription.";
			} else {
				message = "No active subscription plan found. Please subscribe to a plan first.";
			}
		}
		summary.put("message", message);
		return summary;
	}

}
