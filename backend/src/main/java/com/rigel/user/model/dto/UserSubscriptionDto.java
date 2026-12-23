package com.rigel.user.model.dto;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.Builder.Default;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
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
    private String branchCode;
    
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

    @JsonProperty("isMultipleBranch")
    @JsonAlias("multipleBranch")
    private boolean isMultipleBranch;

    private int perBranchUser;
    
    private int branchCount;
    
    @JsonProperty("isAllowMultiUserLogin")
    @JsonAlias("allowMultiUserLogin")
    private boolean isAllowMultiUserLogin;
    
    private int totalUserCount; 
    
    private LocalDateTime createdAt;
    
    private LocalDateTime subscriptionStartAt;
    private int subscriptionDuration;
   
    private String permissions;
    
    @JsonProperty("isAllowToRepaireManagement")
    @JsonAlias("allowToRepaireManagement")
    private boolean isAllowToRepaireManagement;
    @JsonProperty("isAllowToEmployeeManagement")
    @JsonAlias("allowToEmployeeManagement")
    private boolean isAllowToEmployeeManagement;
    @JsonProperty("isAllowToCreateCatalog")
    @JsonAlias("allowToCreateCatalog")
    private boolean isAllowToCreateCatalog;
    
    @JsonProperty("isAllowToViewDashboard")
    @JsonAlias("allowToViewDashboard")
    private boolean isAllowToViewDashboard;
    
    @JsonProperty("isAllowToDownloadInvoice")
    @JsonAlias("allowToDownloadInvoice")
    private boolean isAllowToDownloadInvoice;
    @JsonProperty("isAllowToShareInvoiceOnWhatsApps")
    @JsonAlias("allowToShareInvoiceOnWhatsApps")
    private boolean isAllowToShareInvoiceOnWhatsApps;
    @JsonProperty("isAllowToPrintBarcode")
    @JsonAlias("allowToPrintBarcode")
    private boolean isAllowToPrintBarcode;
    
    @JsonProperty("isAllowToViewTransitionHistory")
    @JsonAlias("allowToViewTransitionHistory")
    private boolean isAllowToViewTransitionHistory;
    
    @JsonProperty("isAllowToDownloadCAReport")
    @JsonAlias("allowToDownloadCAReport")
    private boolean isAllowToDownloadCAReport;
    @JsonProperty("isAllowToDownloadSalesReport")
    @JsonAlias("allowToDownloadSalesReport")
    private boolean isAllowToDownloadSalesReport;
    @JsonProperty("isAllowToDownloadEntryReport")
    @JsonAlias("allowToDownloadEntryReport")
    private boolean isAllowToDownloadEntryReport;
    @JsonProperty("isAllowToDownloadExpenseReport")
    @JsonAlias("allowToDownloadExpenseReport")
    private boolean isAllowToDownloadExpenseReport;
    @JsonProperty("isAllowToDownloadRepaireReport")
    @JsonAlias("allowToDownloadRepaireReport")
    private boolean isAllowToDownloadRepaireReport;
    @JsonProperty("isAllowToDownloadStockReport")
    @JsonAlias("allowToDownloadStockReport")
    private boolean isAllowToDownloadStockReport;

    private String couponCode;
    private Double originalAmount;
    private Double discountAmount;

    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String invoiceNumber;
    private LocalDateTime invoiceDate;
}
