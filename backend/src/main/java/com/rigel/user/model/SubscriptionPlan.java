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

import com.rigel.user.util.PagePermission;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Entity
@Table(name = "subscription_plan")
public class SubscriptionPlan implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(length = 36, updatable = false, nullable = false)
	private String id;

    private String subscriptionName;
    
    @Column(unique = true)
    private String subscriptionCode;   // SUB01

    private String subscriptionType;   // Monthaly,Qutarily,HelfYerily,Yerily

//    private int perDayPhoneSale; 
//    private int perDayLaptopSale; 
    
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
    
    private LocalDateTime createdAt;
    
    private boolean status;
   
    @Column(name = "permissions")
    private String permissions;

    private String description;
    @Builder.Default
    private String currency = "INR";
    private String durationUnit; // DAY, MONTH, YEAR
    private Integer durationValue;
    @Column(length = 2000)
    private String features;
    private LocalDateTime updatedAt;
    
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
      
}
