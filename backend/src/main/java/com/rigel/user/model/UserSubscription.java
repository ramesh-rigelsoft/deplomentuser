package com.rigel.user.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.Builder.Default;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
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

    private boolean isMultipleBranch;

    private int perBranchUser;
    
    private int branchCount;
    
    private boolean isMultipleUser;
    
    private int userCount; 
    
//    private int perDayPhoneSale; 
//    private int perDayLaptopSale; 
    
    private LocalDateTime createdAt;
    
    private LocalDateTime subscriptionStartAt;
    private int subscriptionDuration;
   
    private String permissions;
    
    
    private boolean isRepaireAllow;
    private boolean isSalesAllow;
    private boolean isEmployeeAllow;
    
    private Integer perDayRepaireCount;
    private Integer perDayMobileSmartDevicesSalesCount; // mobile shop
    private Integer perDayComputerLaptopSalesCount;// laptop computer shop
    private Integer perDayNormalTypeSalesCount; // electronic shop
   
    
    
    private boolean isReplaceItem;
    private boolean isReturnItem;
    private boolean isDownloadInvoice;
    private boolean isfilterInventory;
    private boolean isfilterSales;
    private boolean isDownloadExcelSales;
    private boolean isDownloadExcelEntryItem;
    private int SUKCount;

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
