package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonManagedReference;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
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
@Table(name = "online_order", indexes = {
    @Index(name = "idx_online_order_number", columnList = "order_number"),
    @Index(name = "idx_online_order_mobile", columnList = "mobile"),
    @Index(name = "idx_online_order_email", columnList = "email"),
    @Index(name = "idx_online_order_pay_status", columnList = "payment_status"),
    @Index(name = "idx_online_order_status", columnList = "order_status"),
    @Index(name = "idx_online_order_created_at", columnList = "created_at"),
    @Index(name = "idx_online_order_idempotency", columnList = "idempotency_key"),
    @Index(name = "idx_online_order_pay_id", columnList = "payment_id")
})
public class OnlineOrder implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", unique = true, nullable = false, length = 50)
    private String orderNumber;

    @Column(name = "idempotency_key", unique = true, length = 100)
    private String idempotencyKey;

    @Column(name = "customer_name", nullable = false, length = 150)
    private String customerName;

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

    @Column(name = "pincode", length = 15)
    private String pincode;

    @Column(name = "gst_number", length = 30)
    private String gstNumber;

    @Column(name = "additional_requirement", length = 1000)
    private String additionalRequirement;

    @Column(name = "order_type", nullable = false, length = 30)
    private String orderType; // HARDWARE_ONLY, SOFTWARE_ONLY, MIXED

    @Column(name = "subtotal", nullable = false)
    private Double subtotal;

    @Column(name = "discount", nullable = false)
    @Builder.Default
    private Double discount = 0.0;

    @Column(name = "tax", nullable = false)
    @Builder.Default
    private Double tax = 0.0;

    @Column(name = "delivery_charge", nullable = false)
    @Builder.Default
    private Double deliveryCharge = 0.0;

    @Column(name = "total_amount", nullable = false)
    private Double totalAmount;

    @Column(name = "currency", length = 10)
    @Builder.Default
    private String currency = "INR";

    // PENDING, SUCCESS, FAILED, REFUNDED
    @Column(name = "payment_status", nullable = false, length = 30)
    @Builder.Default
    private String paymentStatus = "PENDING";

    // PENDING_PAYMENT, PAYMENT_SUCCESS, ORDER_CONFIRMED, PROCESSING, SHIPPED, DELIVERED,
    // ACTIVATION_PENDING, ACTIVATED, COMPLETED, CANCELLED, REFUNDED
    @Column(name = "order_status", nullable = false, length = 40)
    @Builder.Default
    private String orderStatus = "PENDING_PAYMENT";

    @Column(name = "payment_id", length = 100)
    private String paymentId;

    @Column(name = "gateway_order_id", length = 100)
    private String gatewayOrderId;

    @Column(name = "source", length = 30)
    @Builder.Default
    private String source = "WEB_ONLINE";

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @Column(name = "courier_name", length = 120)
    private String courierName;

    @Column(name = "tracking_number", length = 100)
    private String trackingNumber;

    @Column(name = "tracking_url", length = 500)
    private String trackingUrl;

    @Column(name = "shipped_at")
    private LocalDateTime shippedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonManagedReference
    @Builder.Default
    private List<OnlineOrderItem> items = new ArrayList<>();

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
        if (this.updatedAt == null) this.updatedAt = LocalDateTime.now();
        if (this.currency == null) this.currency = "INR";
        if (this.paymentStatus == null) this.paymentStatus = "PENDING";
        if (this.orderStatus == null) this.orderStatus = "PENDING_PAYMENT";
        if (this.source == null) this.source = "WEB_ONLINE";
        if (this.discount == null) this.discount = 0.0;
        if (this.tax == null) this.tax = 0.0;
        if (this.deliveryCharge == null) this.deliveryCharge = 0.0;
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
