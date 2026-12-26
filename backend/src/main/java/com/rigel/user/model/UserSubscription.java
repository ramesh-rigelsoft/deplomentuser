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
@Table(name = "user_subscription", indexes = {
    @Index(name = "idx_user_sub_owner_active_status", columnList = "owner_id, active, status, created_at"),
    @Index(name = "idx_user_sub_code", columnList = "subscription_code"),
    @Index(name = "idx_user_sub_razorpay_order", columnList = "razorpay_order_id")
})
public class UserSubscription implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(length = 36, updatable = false, nullable = false)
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
    
    @ColumnDefault("false")
    private boolean isAllowMultiUserLogin;
    
    @ColumnDefault("0")
    private int totalUserCount; 
    
    @ColumnDefault("0")
    private int employeeCount; 
    
//    private int perDayPhoneSale; 
//    private int perDayLaptopSale; 
    
    private LocalDateTime createdAt;
    
    private LocalDateTime subscriptionStartAt;
    private int subscriptionDuration;
   
    @Column(name = "allowed_api_list", length = 2000)
    private String allowedApiList;
    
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

    @Convert(converter = PagesIdJsonConverter.class)
    @Column(name = "tab_id", columnDefinition = "TEXT")
    private List<Map<Integer, String>> tabId;
}
