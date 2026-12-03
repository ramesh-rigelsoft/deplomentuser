package com.rigel.user.model;

import java.io.Serializable;

import com.fasterxml.jackson.annotation.JsonBackReference;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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
@Table(name = "online_order_item", indexes = {
    @Index(name = "idx_online_order_item_order_id", columnList = "order_id")
})
public class OnlineOrderItem implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    @JsonBackReference
    private OnlineOrder order;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "product_code", length = 60)
    private String productCode;

    @Column(name = "product_name", nullable = false, length = 150)
    private String productName;

    @Column(name = "product_type", nullable = false, length = 30)
    private String productType; // HARDWARE, SOFTWARE

    @Column(name = "platform", length = 30)
    private String platform; // NONE, DESKTOP, ANDROID, IOS

    @Column(name = "brand", length = 100)
    private String brand;

    @Column(name = "model", length = 120)
    private String model;

    @Column(name = "configuration", length = 500)
    private String configuration;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "unit_price", nullable = false)
    private Double unitPrice;

    @Column(name = "discount_amount", nullable = false)
    @Builder.Default
    private Double discountAmount = 0.0;

    @Column(name = "gst_percent", nullable = false)
    @Builder.Default
    private Double gstPercent = 18.0;

    @Column(name = "tax_amount", nullable = false)
    @Builder.Default
    private Double taxAmount = 0.0;

    @Column(name = "total_price", nullable = false)
    private Double totalPrice;
}
