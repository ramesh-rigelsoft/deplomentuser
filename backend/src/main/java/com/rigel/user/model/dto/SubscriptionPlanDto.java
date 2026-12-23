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
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;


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
    private String branchCode;
    
    private String subscriptionCode;   // Travel, Food, Salary etc.

    private String subscriptionType;   // Monthaly,Qutarily,HelfYerily,Yerily

    private Double amountPerMonth;
    private int month;
    private Double gst;
    private double totalAmount;

    private String proof;

    private int branchCount;
    @JsonProperty("isMultipleBranch")
    @JsonAlias("multipleBranch")
    private boolean isMultipleBranch;

    private int perBranchUser;
    
    @JsonProperty("isAllowMultiUserLogin")
    @JsonAlias("allowMultiUserLogin")
    private boolean isAllowMultiUserLogin;
    
    private int totalUserCount; 
       
    private String permissions;
    private boolean status;
    
    private String description;
    private String currency;
    private String durationUnit;
    private Integer durationValue;
    private String features;
    private LocalDateTime updatedAt;
    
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
}

