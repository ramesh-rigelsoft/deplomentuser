
const getApiBaseUrl = () => {
  if (typeof window !== "undefined" && window.location && window.location.hostname) {
    const hostname = window.location.hostname;
    const envUrl = process.env.REACT_APP_API_URL;
    if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
      return envUrl.endsWith("/") ? envUrl.slice(0, -1) : envUrl;
    }
    const protocol = window.location.protocol || "http:";
    return `${protocol}//${hostname}:8089/api`;
  }
  return process.env.REACT_APP_API_URL || "http://localhost:8089/api";
};

export const BASE_URL = getApiBaseUrl();

export const ENDPOINT = {

  LOGIN: `${BASE_URL}/user/adminLogin`,
  LOGOUT: `${BASE_URL}/user/logout`,
  CAPTCHA: `${BASE_URL}/user/captcha`,
  CAPTCHA_CHECKBOX: `${BASE_URL}/user/captcha/checkbox`,
  SIGNUP: `${BASE_URL}/user/signup`,
  ADMIN_VIEW: `${BASE_URL}/user/view`,
  VALIDATE_TOKEN: `${BASE_URL}/user/token/validate`,
  
  VIEW_FILE: `${BASE_URL}/user/view/file`,
  FILE_UPLOAD: `${BASE_URL}/files/upload`,

  RESET_PASSWORD: `${BASE_URL}/user/password/reset`,
  SAVE_OTP: `${BASE_URL}/user/send/otp`,
  EMAIL_OTP_SEND: `${BASE_URL}/user/auth/email-otp/send`,
  EMAIL_OTP_VERIFY: `${BASE_URL}/user/auth/email-otp/verify`,
  FORGOT_PASSWORD_RESET: `${BASE_URL}/user/auth/forgot-password/reset`,
  SESSION_FORCE_LOGOUT: `${BASE_URL}/user/auth/session/force-logout`,
  SESSION_LOGOUT_ALL: `${BASE_URL}/user/auth/session/logout-all`,
  SESSION_STATUS: `${BASE_URL}/user/auth/session/status`,
  SESSION_CONFLICT_STATUS: `${BASE_URL}/user/auth/session/conflict-status`,

   ADD_SUBUSER: `${BASE_URL}/access/addSubUser`,
   SAVE_ROLES_PERMISSION: `${BASE_URL}/access/saveRolePermission`,
   FETCH_PERMISSION: `${BASE_URL}/access/fetch`,
   FETCH_PERMITTED_PAGES: `${BASE_URL}/access/fetchPremittedPagesRoleWise`,
   REMOVE_PERMITTED_PAGES: `${BASE_URL}/access/removedPermission`,
   FETCH_USERLIST: `${BASE_URL}/access/userList`,
   SUBSCRIPTION_LIST: `${BASE_URL}/access/subscriptionList`,
   USER_SUBSCRIPTION_LIST: `${BASE_URL}/access/userSubscriptionList`,
   SAVE_USER_SUBSCRIPTION: `${BASE_URL}/user/userSubscription`,
   SUBSCRIPTION_ELIGIBILITY: `${BASE_URL}/user/subscriptionEligibility`,
   AVAILABLE_COUPONS: `${BASE_URL}/user/coupons/available`,
   VALIDATE_COUPON: `${BASE_URL}/user/coupons/validate`,
   CUSTOM_OFFERS_LIST: `${BASE_URL}/user/custom-offers/list`,
   CUSTOM_OFFERS_PAY: `${BASE_URL}/user/custom-offers/pay`,
   CUSTOM_OFFERS_VERIFY: `${BASE_URL}/user/custom-offers/verify`,
   COMPANY_BILLING_INFO: `${BASE_URL}/user/company-billing-info`,

   BRANCH_ADD: `${BASE_URL}/branch/save`,
   BRANCH_LIST: `${BASE_URL}/branch/search`,
   CHECK_MULTI_BRANCH: `${BASE_URL}/branch/check-multi-branch`,

   ///branch
   SEARCH_ITEMS: `${BASE_URL}/items/search`,
   SALES_LIST_AND_SEARCH: `${BASE_URL}/sales/search`,
   FETCH_DASHBOARD_DATA: `${BASE_URL}/dashboard/view`, 
   INVENTRY_LIST: `${BASE_URL}/inventory/search`,
   INVENTRY_GROUPED: `${BASE_URL}/inventory/search-grouped`,
   EXPENSE_LIST_AND_SEARCH: `${BASE_URL}/expense/search`,
   GARBAGE_SEARCH: `${BASE_URL}/garbage/search`,
   SEARCH_REPAIR: `${BASE_URL}/repaire/search`,

   LOW_STOCK_ALERT_SAVE: `${BASE_URL}/user/low-stock-alert/save`,
   LOW_STOCK_ALERT_LIST: `${BASE_URL}/user/low-stock-alert/list`,
   LOW_STOCK_ALERT_STATUS: `${BASE_URL}/user/low-stock-alert/status`,
   LOW_STOCK_ALERT_DELETE: `${BASE_URL}/user/low-stock-alert/delete`,

   // Online Orders & Demo Booking
   ONLINE_PRODUCTS: `${BASE_URL}/online/products`,
   ONLINE_ORDERS_CALCULATE: `${BASE_URL}/online/orders/calculate`,
   ONLINE_ORDERS_CREATE: `${BASE_URL}/online/orders`,
   ONLINE_ORDER_PAYMENT: `${BASE_URL}/online/orders`,
   ONLINE_PAYMENT_VERIFY: `${BASE_URL}/online/payment/verify`,
   ONLINE_PAYMENT_FAIL: `${BASE_URL}/online/payment/fail`,
   DEMO_REQUESTS: `${BASE_URL}/demo-requests`
};
