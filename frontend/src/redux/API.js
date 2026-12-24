// API.js
import { ENDPOINT } from "./config";
import { callAPI,callGetAPI,multipartAPI,loginAPI,branchApiCall } from "./apiService";

const API = {

  loginAccount(dispatch, requestData) {
    return loginAPI(dispatch, ENDPOINT.LOGIN, requestData);
  },
  logoutAccount(dispatch, requestData = {}) {
    return callAPI(dispatch, ENDPOINT.LOGOUT, requestData);
  },
  validateToken(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.VALIDATE_TOKEN, requestData);
  },
  signupAccount(dispatch, itemData) {
    return multipartAPI(dispatch, ENDPOINT.SIGNUP, itemData);
  },
  viewAccount(dispatch, itemData) {
    return callAPI(dispatch, ENDPOINT.ADMIN_VIEW, itemData);
  },
  sendOTP(dispatch, itemData) {
    return callAPI(dispatch, ENDPOINT.SAVE_OTP, itemData);
  },
  resetPassword(dispatch, itemData) {
    return callAPI(dispatch, ENDPOINT.RESET_PASSWORD, itemData);
  },
  uploadFile(dispatch, requestData) {
    return multipartAPI(dispatch, ENDPOINT.FILE_UPLOAD, requestData);
  },
  addUser(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.ADD_SUBUSER, requestData);
  },
  saveRolePermissionUser(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.SAVE_ROLES_PERMISSION, requestData);
  },
  fetchPermission(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.FETCH_PERMISSION, requestData);
  },
  fetchPermittedPagesRoleWise(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.FETCH_PERMITTED_PAGES, requestData);
  },
  removePermisstion(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.REMOVE_PERMITTED_PAGES, requestData);
  },
  fetchSubUser(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.FETCH_USERLIST, requestData);
  },
  fetchSubscriptionPlan(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.SUBSCRIPTION_LIST, requestData);
  },
  fetchUserSubscription(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.USER_SUBSCRIPTION_LIST, requestData);
  },
  paySubscription(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.SAVE_USER_SUBSCRIPTION, requestData);
  },
  subscriptionEligibility(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.SUBSCRIPTION_ELIGIBILITY, requestData);
  },
  fetchAvailableCoupons(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.AVAILABLE_COUPONS, requestData);
  },
  validateCoupon(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.VALIDATE_COUPON, requestData);
  },
  fetchCustomOffers(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.CUSTOM_OFFERS_LIST, requestData);
  },
  payCustomOffer(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.CUSTOM_OFFERS_PAY, requestData);
  },
  verifyCustomOffer(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.CUSTOM_OFFERS_VERIFY, requestData);
  },
  saveOfficeBranch(dispatch, requestData) {
    return multipartAPI(dispatch, ENDPOINT.BRANCH_ADD, requestData);
  },
  fetchOfficeBranch(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.BRANCH_LIST, requestData);
  },
  /// branch
  expenseListAndSearch(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.EXPENSE_LIST_AND_SEARCH, requestData);
  },
  salesSearch(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.SALES_SEARCH, requestData);
  },
  salesListAndSearch(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.SALES_LIST_AND_SEARCH, requestData);
  },
  fetchDashboardData(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.FETCH_DASHBOARD_DATA, requestData);
  },
  itemsListAndSearch(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.ITEMS_LISTS_AND_SEARCH, requestData);
  },
  inventryItemList(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.INVENTRY_LIST, requestData);
  },
  searchInventoryGrouped(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.INVENTRY_GROUPED, requestData);
  },
  searchItems(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.SEARCH_ITEMS, requestData);
  },
  searchGarbage(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.GARBAGE_SEARCH, requestData);
  },
  searchRepaire(dispatch, requestData) {
    return branchApiCall(dispatch, ENDPOINT.SEARCH_REPAIR, requestData);
  },
  saveLowStockAlert(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.LOW_STOCK_ALERT_SAVE, requestData);
  },
  fetchLowStockAlerts(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.LOW_STOCK_ALERT_LIST, requestData);
  },
  updateLowStockAlertStatus(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.LOW_STOCK_ALERT_STATUS, requestData);
  },
  deleteLowStockAlert(dispatch, requestData) {
    return callAPI(dispatch, ENDPOINT.LOW_STOCK_ALERT_DELETE, requestData);
  },
};

export default API;
