package com.rigel.user.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.Builder.Default;
import org.hibernate.annotations.ColumnDefault;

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
@Entity
@Table(name = "user_subscription")
public class UserSubscription implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(length = 36, updatable = false, nullable = false)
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
    
    @ColumnDefault("false")
    @JsonProperty("isAllowMultiUserLogin")
    @JsonAlias("allowMultiUserLogin")
    private boolean isAllowMultiUserLogin;
    
    @ColumnDefault("0")
    private int totalUserCount; 
    
//    private int perDayPhoneSale; 
//    private int perDayLaptopSale; 
    
    private LocalDateTime createdAt;
    
    private LocalDateTime subscriptionStartAt;
    private int subscriptionDuration;
   
    @Column(length = 2000)
    private String permissions;
    
    @ColumnDefault("false")
    @JsonProperty("isAllowToRepaireManagement")
    @JsonAlias("allowToRepaireManagement")
    private boolean isAllowToRepaireManagement;
    @ColumnDefault("false")
    @JsonProperty("isAllowToEmployeeManagement")
    @JsonAlias("allowToEmployeeManagement")
    private boolean isAllowToEmployeeManagement;
    @ColumnDefault("false")
    @JsonProperty("isAllowToCreateCatalog")
    @JsonAlias("allowToCreateCatalog")
    private boolean isAllowToCreateCatalog;
    
    @ColumnDefault("false")
    @JsonProperty("isAllowToViewDashboard")
    @JsonAlias("allowToViewDashboard")
    private boolean isAllowToViewDashboard;
    
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadInvoice")
    @JsonAlias("allowToDownloadInvoice")
    private boolean isAllowToDownloadInvoice;
    @ColumnDefault("false")
    @JsonProperty("isAllowToShareInvoiceOnWhatsApps")
    @JsonAlias("allowToShareInvoiceOnWhatsApps")
    private boolean isAllowToShareInvoiceOnWhatsApps;
    @ColumnDefault("false")
    @JsonProperty("isAllowToPrintBarcode")
    @JsonAlias("allowToPrintBarcode")
    private boolean isAllowToPrintBarcode;
    
    @ColumnDefault("false")
    @JsonProperty("isAllowToViewTransitionHistory")
    @JsonAlias("allowToViewTransitionHistory")
    private boolean isAllowToViewTransitionHistory;
    
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadCAReport")
    @JsonAlias("allowToDownloadCAReport")
    private boolean isAllowToDownloadCAReport;
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadSalesReport")
    @JsonAlias("allowToDownloadSalesReport")
    private boolean isAllowToDownloadSalesReport;
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadEntryReport")
    @JsonAlias("allowToDownloadEntryReport")
    private boolean isAllowToDownloadEntryReport;
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadExpenseReport")
    @JsonAlias("allowToDownloadExpenseReport")
    private boolean isAllowToDownloadExpenseReport;
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadRepaireReport")
    @JsonAlias("allowToDownloadRepaireReport")
    private boolean isAllowToDownloadRepaireReport;
    @ColumnDefault("false")
    @JsonProperty("isAllowToDownloadStockReport")
    @JsonAlias("allowToDownloadStockReport")
    private boolean isAllowToDownloadStockReport;

    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String razorpaySignature;
    private String paymentStatus;

    @Column(length = 16)
    private String invoiceNumber;
    private LocalDateTime invoiceDate;

    private LocalDateTime subscriptionEndAt;
    private boolean isQueued;
    private String queueStatus;

    @Column(length = 50)
    private String couponCode;
    private Double originalAmount;
    private Double discountAmount;
}
