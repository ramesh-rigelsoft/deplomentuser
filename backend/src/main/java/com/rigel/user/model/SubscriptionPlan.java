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
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.rigel.user.util.PagePermission;
import com.rigel.user.util.PagesIdJsonConverter;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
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
    private int branchCount;
    private int perBranchUser;
    
    @ColumnDefault("false")
    private boolean isAllowMultiUserLogin;
    
    @ColumnDefault("0")
    private int totalUserCount; 
    
    @ColumnDefault("0")
    private int employeeCount; 
    
    
    private LocalDateTime createdAt;
    
    private boolean status;
   
    @Column(name = "allowed_api_list", length = 2000)
    private String allowedApiList;

    private String description;
    
    @Builder.Default
    private String currency = "INR";
    
    private String durationUnit; // DAY, MONTH, YEAR
    private Integer durationValue;
    
    @Column(length = 2000)
    private String features;
    
    private LocalDateTime updatedAt;
    
    @ColumnDefault("false")
    private boolean isAllowToRepaireManagement;
    
    @ColumnDefault("false")
    private boolean isAllowToEmployeeManagement;
    
    @ColumnDefault("false")
    private boolean isAllowToCreateCatalog;
    
    @ColumnDefault("false")
    private boolean isAllowToViewDashboard;
    
    @ColumnDefault("false")
    private boolean isAllowToDownloadInvoice;
    
    @ColumnDefault("false")
    private boolean isAllowToShareInvoiceOnWhatsApps;
    
    @ColumnDefault("false")
    private boolean isAllowToPrintBarcode;
    
    @ColumnDefault("false")
    private boolean isAllowToViewTransitionHistory;
    
    @ColumnDefault("false")
    private boolean isAllowLowStockAlert;
    
    @ColumnDefault("false")
    private boolean isAllowToDownloadCAReport;
    @ColumnDefault("false")
    private boolean isAllowToDownloadSalesReport;
    @ColumnDefault("false")
    private boolean isAllowToDownloadEntryReport;
    @ColumnDefault("false")
    private boolean isAllowToDownloadExpenseReport;
    @ColumnDefault("false")
    private boolean isAllowToDownloadRepaireReport;
    @ColumnDefault("false")
    private boolean isAllowToDownloadStockReport;
    
    @Convert(converter = PagesIdJsonConverter.class)
    @Column(name = "tab_id", columnDefinition = "TEXT")
    private List<Map<Integer, String>> tabId;  
}
