package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Entity
@Table(name = "demo_request", indexes = {
    @Index(name = "idx_demo_req_number", columnList = "request_number"),
    @Index(name = "idx_demo_req_mobile", columnList = "mobile"),
    @Index(name = "idx_demo_req_status", columnList = "status"),
    @Index(name = "idx_demo_req_created_at", columnList = "created_at"),
    @Index(name = "idx_demo_req_idempotency", columnList = "idempotency_key")
})
public class DemoRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "request_number", unique = true, nullable = false, length = 50)
    private String requestNumber;

    @Column(name = "idempotency_key", unique = true, length = 100)
    private String idempotencyKey;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "company_name", length = 200)
    private String companyName;

    @Column(name = "mobile", nullable = false, length = 20)
    private String mobile;

    @Column(name = "whatsapp", length = 20)
    private String whatsapp;

    @Column(name = "email", length = 150)
    private String email;

    @Column(name = "address", length = 500)
    private String address;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "state", length = 100)
    private String state;

    @Column(name = "preferred_date", length = 30)
    private String preferredDate;

    @Column(name = "preferred_time", length = 30)
    private String preferredTime;

    @Column(name = "demo_mode", length = 20)
    private String demoMode;

    @Column(name = "product_interest", length = 255)
    private String productInterest;

    @Column(name = "message", length = 1500)
    private String message;

    // NEW, CONTACTED, SCHEDULED, COMPLETED, CANCELLED
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    private String status = "NEW";

    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
        if (this.updatedAt == null) this.updatedAt = LocalDateTime.now();
        if (this.status == null) this.status = "NEW";
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
