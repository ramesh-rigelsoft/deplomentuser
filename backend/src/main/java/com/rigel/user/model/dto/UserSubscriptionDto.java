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

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.rigel.user.util.PagePermission;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserSubscriptionDto{
	
	private String id;
    
    private Long ownerId;
    
    private boolean status;
    
    private boolean active;

    private String subscriptionName;
    
 
    private String subscriptionCode;   // SUB01

    private String subscriptionType;   // Monthaly,Qutarily,HelfYerily,Yerily

    private Double amountPerMonth;
    private int month;
    private Double gst;
    private double totalAmount;

    private String proof;

    private boolean isMultipleBranch;

    private int perBranchUser;
    
    private int branchCount;
    
    private boolean isAllowMultiUserLogin;
    
    private int totalUserCount; 
    
    private int employeeCount; 
    
    private LocalDateTime createdAt;
    
    private LocalDateTime subscriptionStartAt;
    private int subscriptionDuration;
   
    private String allowedApiList;
    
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

    private String couponCode;
    private Double originalAmount;
    private Double discountAmount;

    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String invoiceNumber;
    private LocalDateTime invoiceDate;

    private List<Map<Integer, String>> tabId;
}
