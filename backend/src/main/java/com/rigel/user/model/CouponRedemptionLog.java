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
@Table(name = "coupon_redemption_log", indexes = {
    @Index(name = "idx_crl_coupon_id", columnList = "couponId"),
    @Index(name = "idx_crl_owner_id", columnList = "ownerId")
})
public class CouponRedemptionLog implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(length = 36)
    private String couponId;

    @Column(length = 50)
    private String couponCode;

    private Long ownerId;

    @Column(length = 80)
    private String branchCode;

    @Column(length = 36)
    private String subscriptionId;

    @Column(length = 80)
    private String subscriptionCode;

    private Double originalAmount;

    private Double discountAmount;

    private Double finalAmount;

    @Column(length = 30)
    private String paymentGateway;

    @Column(length = 120)
    private String paymentId;

    private LocalDateTime redeemedAt;
}
