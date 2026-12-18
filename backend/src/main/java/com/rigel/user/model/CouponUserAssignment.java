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
@Table(name = "coupon_user_assignment", indexes = {
    @Index(name = "idx_cua_coupon_id", columnList = "couponId"),
    @Index(name = "idx_cua_owner_id", columnList = "ownerId"),
    @Index(name = "idx_cua_coupon_owner", columnList = "couponId,ownerId")
})
public class CouponUserAssignment implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    private int couponId;

    @Column(length = 50)
    private String couponCode;

    private Long ownerId;

    @Builder.Default
    private int usedCount = 0;

    @Builder.Default
    private boolean active = true;

    @Column(length = 100)
    private String assignedBy;

    private LocalDateTime assignedAt;

    private LocalDateTime lastUsedAt;

    @Column(length = 300)
    private String remarks;
}
