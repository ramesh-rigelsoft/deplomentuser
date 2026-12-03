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
@Table(name = "online_product", indexes = {
    @Index(name = "idx_online_prod_code", columnList = "product_code"),
    @Index(name = "idx_online_prod_active", columnList = "active")
})
public class OnlineProduct implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_code", unique = true, nullable = false, length = 60)
    private String productCode; // BARCODE_PRINTER, THERMAL_PRINTER, SOFTWARE_DESKTOP, SOFTWARE_MOBILE_ANDROID, SOFTWARE_MOBILE_IOS

    @Column(name = "product_name", nullable = false, length = 150)
    private String productName;

    @Column(name = "product_type", nullable = false, length = 30)
    private String productType; // HARDWARE, SOFTWARE

    @Column(name = "platform", length = 30)
    private String platform; // NONE, DESKTOP, ANDROID, IOS

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "unit_price", nullable = false)
    private Double unitPrice;

    @Column(name = "discount_percent", nullable = false)
    @Builder.Default
    private Double discountPercent = 0.0;

    @Column(name = "gst_percent", nullable = false)
    @Builder.Default
    private Double gstPercent = 18.0;

    @Column(name = "delivery_charge", nullable = false)
    @Builder.Default
    private Double deliveryCharge = 0.0;

    @Column(name = "variants_json", length = 4000)
    private String variantsJson;

    @Column(name = "images_json", length = 4000)
    private String imagesJson;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(name = "sort_order")
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
        if (this.updatedAt == null) this.updatedAt = LocalDateTime.now();
        if (this.active == null) this.active = true;
        if (this.discountPercent == null) this.discountPercent = 0.0;
        if (this.gstPercent == null) this.gstPercent = 18.0;
        if (this.deliveryCharge == null) this.deliveryCharge = 0.0;
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
