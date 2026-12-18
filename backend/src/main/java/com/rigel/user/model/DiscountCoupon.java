package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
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
@Table(name = "discount_coupon")
public class DiscountCoupon implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(unique = true, nullable = false, length = 50)
    private String code;

    @Column(length = 150)
    private String title;

    @Column(length = 500)
    private String description;

    // PERCENTAGE or FIXED
    @Column(length = 20, nullable = false)
    private String discountType;

    @Column(nullable = false)
    private Double discountValue;

    private Double maxDiscountAmount;

    @Builder.Default
    private Double minOrderAmount = 0.0;

    // Comma-separated plan codes; null or blank means ALL plans
    @Column(length = 1000)
    private String applicablePlanCodes;

    // ALL or ASSIGNED
    @Builder.Default
    @Column(length = 20)
    private String assignmentMode = "ALL";

    private Integer maxTotalUses;

    @Builder.Default
    private Integer maxUsesPerUser = 1;

    @Builder.Default
    private int usedCount = 0;

    private LocalDateTime validFrom;

    private LocalDateTime validUntil;

    @Builder.Default
    private boolean active = true;

    @Column(length = 100)
    private String createdBy;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
