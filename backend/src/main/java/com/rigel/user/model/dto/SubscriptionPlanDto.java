package com.rigel.user.model.dto;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.Builder.Default;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;


@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
//@ToString
public class SubscriptionPlanDto{

    private String subscriptionName;
    
    private Long ownerId;
    
    private String subscriptionCode;   // Travel, Food, Salary etc.

    private String subscriptionType;   // Monthaly,Qutarily,HelfYerily,Yerily

    private Double amountPerMonth;
    private int month;
    private Double gst;
    private double totalAmount;

    private String proof;

    private int branchCount;
    private boolean isMultipleBranch;

    private int perBranchUser;
    
    private boolean isAllowMultiUserLogin;
    
    private int totalUserCount; 
    
    private int employeeCount; 
       
    private String allowedApiList;
    private boolean status;
    
    private String description;
    private String currency;
    private String durationUnit;
    private Integer durationValue;
    private String features;
    private LocalDateTime updatedAt;
    
    private boolean isAllowToRepaireManagement;
    private boolean isAllowToEmployeeManagement;
    private boolean isAllowToCreateCatalog;
    
    private boolean isAllowToViewDashboard;
    
    private boolean isAllowToDownloadInvoice;
    private boolean isAllowToShareInvoiceOnWhatsApps;
    private boolean isAllowToPrintBarcode;
    
    private boolean isAllowToViewTransitionHistory;

    private boolean isAllowLowStockAlert;
    
    private boolean isAllowToDownloadCAReport;
    private boolean isAllowToDownloadSalesReport;
    private boolean isAllowToDownloadEntryReport;
    private boolean isAllowToDownloadExpenseReport;
    private boolean isAllowToDownloadRepaireReport;
    private boolean isAllowToDownloadStockReport;

    private List<Map<Integer, String>> tabId;
}

