package com.rigel.user.model.dto;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OnlineOrderDetailDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;
    private String orderNumber;
    private LocalDateTime orderDate;
    private String orderType;

    // Customer
    private String customerName;
    private String companyName;
    private String mobile;
    private String whatsapp;
    private String email;
    private String address;
    private String city;
    private String state;
    private String pincode;
    private String gstNumber;
    private String additionalRequirement;

    // Totals
    private Double subtotal;
    private Double discount;
    private Double tax;
    private Double deliveryCharge;
    private Double totalAmount;
    private String currency;

    // Status & Payment
    private String paymentStatus;
    private String orderStatus;
    private String paymentId;
    private String gatewayOrderId;
    private String source;
    private String updatedBy;
    private String courierName;
    private String trackingNumber;
    private String trackingUrl;
    private LocalDateTime shippedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private List<ItemDto> items;
    private List<PaymentInfoDto> payments;
    private List<HistoryDto> statusHistory;
    private List<String> allowedNextStatuses;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ItemDto implements Serializable {
        private static final long serialVersionUID = 1L;
        private Long id;
        private Long productId;
        private String productCode;
        private String productName;
        private String productType;
        private String platform;
        private String brand;
        private String model;
        private String configuration;
        private Integer quantity;
        private Double unitPrice;
        private Double discountAmount;
        private Double gstPercent;
        private Double taxAmount;
        private Double totalPrice;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentInfoDto implements Serializable {
        private static final long serialVersionUID = 1L;
        private Integer id;
        private String gateway;
        private String orderId;
        private String paymentId;
        private String transactionId;
        private Double amount;
        private String currency;
        private String status;
        private LocalDateTime paymentTimestamp;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HistoryDto implements Serializable {
        private static final long serialVersionUID = 1L;
        private Long id;
        private String status;
        private String remarks;
        private String changedBy;
        private LocalDateTime changedAt;
    }
}
