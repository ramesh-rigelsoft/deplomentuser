package com.rigel.user.util;

public final class PagePermission {

    private PagePermission() {}

    public static final String DASHBOARD_VIEW = "DASHBOARD_VIEW";
    public static final String INBOUND_VIEW = "INBOUND_VIEW";
    public static final String INVENTORY_VIEW = "INVENTORY_VIEW";
    public static final String OUTBOUND_VIEW = "OUTBOUND_VIEW";
    public static final String REPAIR_CREATE = "REPAIR_CREATE";
    public static final String REPAIR_LIST = "REPAIR_LIST";
    public static final String REPAIR_VIEW = "REPAIR_VIEW";
    
    
    public static final String PARTY = "PARTY";
    public static final String PARTY_LIST = "PARTY_LIST";
    
    public static final String EXPENSE_VIEW = "EXPENSE_VIEW";
    public static final String SUMMARY_REPORT = "SUMMARY_REPORT";
    public static final String GARBAGE_LIST = "GARBAGE_LIST";
    public static final String TRANSACTION_VIEW = "TRANSACTION_VIEW";
    public static final String ACCOUNT_SETTING = "ACCOUNT_SETTING";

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

    public static final String EMPLOYEE_DOC_UPLOAD = "EMPLOYEE_DOC_UPLOAD";
    public static final String EMPLOYEE_DOC_VIEW = "EMPLOYEE_DOC_VIEW";

}