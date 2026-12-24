package com.rigel.user.util;

public final class PagePermission {

    private PagePermission() {}

    // Dashboard
    public static final String DASHBOARD_VIEW = "DASHBOARD_VIEW";

    // Inbound / Item Entry
    public static final String INBOUND_VIEW = "INBOUND_VIEW";
    public static final String INBOUND_SAVE = "INBOUND_SAVE";
    public static final String INBOUND_DELETE = "INBOUND_DELETE";

    // Inventory
    public static final String INVENTORY_VIEW = "INVENTORY_VIEW";

    // Outbound / Sales & Buyer
    public static final String OUTBOUND_VIEW = "OUTBOUND_VIEW";
    public static final String OUTBOUND_CREATE = "OUTBOUND_CREATE";
    public static final String OUTBOUND_PAYMENT = "OUTBOUND_PAYMENT";
    public static final String SALES_RETURN = "SALES_RETURN";
    public static final String SALES_REPLACE = "SALES_REPLACE";

    // Repair Management
    public static final String REPAIR_CREATE = "REPAIR_CREATE";
    public static final String REPAIR_LIST = "REPAIR_LIST";
    public static final String REPAIR_VIEW = "REPAIR_VIEW";
    public static final String REPAIR_UPDATE = "REPAIR_UPDATE";
    public static final String REPAIR_PAYMENT = "REPAIR_PAYMENT";

    // Garbage / Scrap Devices
    public static final String GARBAGE_LIST = "GARBAGE_LIST";
    public static final String GARBAGE_CREATE = "GARBAGE_CREATE";
    public static final String GARBAGE_UPDATE = "GARBAGE_UPDATE";

    // Party / Supplier & Vendor Payments
    public static final String PARTY = "PARTY";
    public static final String PARTY_LIST = "PARTY_LIST";
    public static final String VENDOR_PAYMENT_SAVE = "VENDOR_PAYMENT_SAVE";
    public static final String VENDOR_PAYMENT_UPDATE = "VENDOR_PAYMENT_UPDATE";

    // Expense Management
    public static final String EXPENSE_VIEW = "EXPENSE_VIEW";
    public static final String EXPENSE_SAVE = "EXPENSE_SAVE";
    public static final String EXPENSE_DELETE = "EXPENSE_DELETE";

    // Summary & Transactions
    public static final String SUMMARY_REPORT = "SUMMARY_REPORT";
    public static final String TRANSACTION_VIEW = "TRANSACTION_VIEW";

    // Item Cards
    public static final String ITEM_CARD_VIEW = "ITEM_CARD_VIEW";
    public static final String ITEM_CARD_CREATE = "ITEM_CARD_CREATE";
    public static final String ITEM_CARD_UPDATE = "ITEM_CARD_UPDATE";
    public static final String ITEM_CARD_DELETE = "ITEM_CARD_DELETE";

    // Settings & Bulk Excel Entry
    public static final String ACCOUNT_SETTING = "ACCOUNT_SETTING";
    public static final String BULK_ENTRY_EXCEL_DOWNLOAD = "BULK_ENTRY_EXCEL_DOWNLOAD";
    public static final String BULK_ENTRY_EXCEL_UPLOAD = "BULK_ENTRY_EXCEL_UPLOAD";

    // Employee Management
    public static final String EMPLOYEE_VIEW = "EMPLOYEE_VIEW";
    public static final String EMPLOYEE_SAVE = "EMPLOYEE_SAVE";

    public static final String EMPLOYEE_LEAVE_VIEW = "EMPLOYEE_LEAVE_VIEW";
    public static final String EMPLOYEE_LEAVE_SAVE = "EMPLOYEE_LEAVE_SAVE";

    public static final String SALARY_VIEW = "SALARY_VIEW";
    public static final String SALARY_SAVE = "SALARY_SAVE";
    public static final String SALARY_HISTORY_VIEW = "SALARY_HISTORY_VIEW";

    public static final String ATTENDANCE_VIEW = "ATTENDANCE_VIEW";
    public static final String ATTENDANCE_SAVE = "ATTENDANCE_SAVE";

    // Excel Reports
    public static final String REPORT_SALES_DOWNLOAD = "REPORT_SALES_DOWNLOAD";
    public static final String REPORT_ENTRY_DOWNLOAD = "REPORT_ENTRY_DOWNLOAD";
    public static final String REPORT_EXPENSE_DOWNLOAD = "REPORT_EXPENSE_DOWNLOAD";
    public static final String REPORT_REPAIR_DOWNLOAD = "REPORT_REPAIR_DOWNLOAD";
    public static final String REPORT_CA_DOWNLOAD = "REPORT_CA_DOWNLOAD";
    public static final String REPORT_CURRENT_STOCK_DOWNLOAD = "REPORT_CURRENT_STOCK_DOWNLOAD";

    // Catalog Management
    public static final String CATALOG_VIEW = "CATALOG_VIEW";
    public static final String CATALOG_CREATE = "CATALOG_CREATE";
    public static final String CATALOG_IMAGE_UPLOAD = "CATALOG_IMAGE_UPLOAD";
    public static final String CATALOG_PUBLISH = "CATALOG_PUBLISH";
    public static final String CATALOG_DELETE = "CATALOG_DELETE";

    // Invoice Share, Preview & Download
    public static final String INVOICE_VIEW = "INVOICE_VIEW";
    public static final String INVOICE_DOWNLOAD = "INVOICE_DOWNLOAD";
    public static final String INVOICE_SHARE = "INVOICE_SHARE";

    // File Upload, Preview & Download
    public static final String FILE_UPLOAD = "FILE_UPLOAD";
    public static final String FILE_VIEW = "FILE_VIEW";
    public static final String FILE_DOWNLOAD = "FILE_DOWNLOAD";

    // Notifications
    public static final String NOTIFICATION_VIEW = "NOTIFICATION_VIEW";
    public static final String NOTIFICATION_UPDATE = "NOTIFICATION_UPDATE";

    // Offline / Desktop Sync
    public static final String SYNC_INVENTORY = "SYNC_INVENTORY";
    public static final String SYNC_REPAIR = "SYNC_REPAIR";
    public static final String SYNC_BUYER = "SYNC_BUYER";

    // User Profile
    public static final String USER_PROFILE_VIEW = "USER_PROFILE_VIEW";

}

//package com.rigel.user.util;
//
//public final class PagePermission {
//
//    private PagePermission() {}
//
//    public static final String DASHBOARD_VIEW = "DASHBOARD_VIEW";
//    public static final String INBOUND_VIEW = "INBOUND_VIEW";
//    public static final String INVENTORY_VIEW = "INVENTORY_VIEW";
//    public static final String OUTBOUND_VIEW = "OUTBOUND_VIEW";
//    public static final String REPAIR_CREATE = "REPAIR_CREATE";
//    public static final String REPAIR_LIST = "REPAIR_LIST";
//    public static final String REPAIR_VIEW = "REPAIR_VIEW";
//    
//    
//    public static final String PARTY = "PARTY";
//    public static final String PARTY_LIST = "PARTY_LIST";
//    
//    public static final String EXPENSE_VIEW = "EXPENSE_VIEW";
//    public static final String SUMMARY_REPORT = "SUMMARY_REPORT";
//    public static final String GARBAGE_LIST = "GARBAGE_LIST";
//    public static final String TRANSACTION_VIEW = "TRANSACTION_VIEW";
//    public static final String ACCOUNT_SETTING = "ACCOUNT_SETTING";
//
//    // Employee Management
//    public static final String EMPLOYEE_VIEW = "EMPLOYEE_VIEW";
//    public static final String EMPLOYEE_SAVE = "EMPLOYEE_SAVE";
//
////    public static final String EMPLOYEE_LEAVE_VIEW = "EMPLOYEE_LEAVE_VIEW";
////    public static final String EMPLOYEE_LEAVE_SAVE = "EMPLOYEE_LEAVE_SAVE";
//
//    public static final String SALARY_VIEW = "SALARY_VIEW";
//    public static final String SALARY_SAVE = "SALARY_SAVE";
//    public static final String SALARY_HISTORY_VIEW = "SALARY_HISTORY_VIEW";
//
////    public static final String ATTENDANCE_VIEW = "ATTENDANCE_VIEW";
////    public static final String ATTENDANCE_SAVE = "ATTENDANCE_SAVE";
//
////    public static final String EMPLOYEE_DOC_UPLOAD = "EMPLOYEE_DOC_UPLOAD";
////    public static final String EMPLOYEE_DOC_VIEW = "EMPLOYEE_DOC_VIEW";
//
//    // Excel Reports
//    public static final String REPORT_SALES_DOWNLOAD = "REPORT_SALES_DOWNLOAD";
//    public static final String REPORT_ENTRY_DOWNLOAD = "REPORT_ENTRY_DOWNLOAD";
//    public static final String REPORT_EXPENSE_DOWNLOAD = "REPORT_EXPENSE_DOWNLOAD";
//    public static final String REPORT_REPAIR_DOWNLOAD = "REPORT_REPAIR_DOWNLOAD";
//    public static final String REPORT_CA_DOWNLOAD = "REPORT_CA_DOWNLOAD";
//    public static final String REPORT_CURRENT_STOCK_DOWNLOAD = "REPORT_CURRENT_STOCK_DOWNLOAD";
////    public static final String BULK_ENTRY_EXCEL_DOWNLOAD = "BULK_ENTRY_EXCEL_DOWNLOAD";
////    public static final String BULK_ENTRY_EXCEL_UPLOAD = "BULK_ENTRY_EXCEL_UPLOAD";
//
//    // Catalog Management
//    public static final String CATALOG_VIEW = "CATALOG_VIEW";
//    public static final String CATALOG_CREATE = "CATALOG_CREATE";
//    public static final String CATALOG_IMAGE_UPLOAD = "CATALOG_IMAGE_UPLOAD";
//    public static final String CATALOG_PUBLISH = "CATALOG_PUBLISH";
//    public static final String CATALOG_DELETE = "CATALOG_DELETE";
//
//    // Invoice Share, Preview & Download
//    public static final String INVOICE_VIEW = "INVOICE_VIEW";
//    public static final String INVOICE_DOWNLOAD = "INVOICE_DOWNLOAD";
//    public static final String INVOICE_SHARE = "INVOICE_SHARE";
//
//}