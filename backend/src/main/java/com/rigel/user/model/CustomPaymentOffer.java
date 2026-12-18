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
@Table(name = "custom_payment_offer", indexes = {
    @Index(name = "idx_cpo_owner_id", columnList = "ownerId"),
    @Index(name = "idx_cpo_status", columnList = "status"),
    @Index(name = "idx_cpo_offer_code", columnList = "offerCode")
})
public class CustomPaymentOffer implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(unique = true, nullable = false, length = 50)
    private String offerCode;

    private Long ownerId;

    @Column(nullable = false, length = 200)
    private String serviceName;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private Double amount;

    @Builder.Default
    @Column(length = 10)
    private String currency = "INR";

    // PENDING, PAID, CANCELLED
    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(length = 80)
    private String assignedBranchCode;

    @Column(length = 80)
    private String branchCode;

    @Column(length = 100)
    private String razorpayOrderId;

    @Column(length = 100)
    private String razorpayPaymentId;

    @Column(length = 255)
    private String razorpaySignature;

    @Column(length = 16)
    private String invoiceNumber;

    private LocalDateTime invoiceDate;

    private LocalDateTime validUntil;

    private LocalDateTime paidAt;

    @Column(length = 100)
    private String createdBy;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
