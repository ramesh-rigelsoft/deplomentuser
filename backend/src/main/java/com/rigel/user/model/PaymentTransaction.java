package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "payment_transaction", indexes = {
    @Index(name = "idx_pt_order_id", columnList = "orderId"),
    @Index(name = "idx_pt_payment_id", columnList = "paymentId"),
    @Index(name = "idx_pt_online_order_id", columnList = "onlineOrderId"),
    @Index(name = "idx_pt_status", columnList = "status"),
    @Index(name = "idx_pt_owner_id", columnList = "owner_id"),
    @Index(name = "idx_pt_created_at", columnList = "created_at")
})
public class PaymentTransaction implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    private Long ownerId;

    private String branchCode;

    @Column(length = 36)
    private String subscriptionId;

    private String subscriptionCode;

    private String subscriptionName;

    @Column(length = 100)
    private String orderId;

    @Column(length = 100)
    private String paymentId;

    private Long onlineOrderId;

    @Column(length = 60)
    private String onlineOrderNumber;

    @Column(length = 120)
    private String transactionId;

    @Column(unique = true, length = 16)
    private String invoiceNumber;

    private LocalDateTime invoiceDate;

    private LocalDateTime paymentTimestamp;

    private Double amount;

    @Column(length = 50)
    private String couponCode;

    private Double originalAmount;

    private Double discountAmount;

    @Builder.Default
    private String currency = "INR";

    // CREATED, SUCCESS, FAILED, REFUNDED
    private String status;

    @Builder.Default
    private String gateway = "RAZORPAY";

    @Column(length = 2000)
    private String gatewayResponse;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
