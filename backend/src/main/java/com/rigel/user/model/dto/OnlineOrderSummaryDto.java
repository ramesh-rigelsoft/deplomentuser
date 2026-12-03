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
public class OnlineOrderSummaryDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;
    private String orderNumber;
    private LocalDateTime orderDate;
    private String customerName;
    private String companyName;
    private String mobile;
    private String email;
    private String orderType;
    private List<String> productSummaries;
    private Integer totalQuantity;
    private Double subtotal;
    private Double discount;
    private Double tax;
    private Double deliveryCharge;
    private Double totalAmount;
    private String currency;
    private String paymentStatus;
    private String orderStatus;
    private String paymentId;
    private String source;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
