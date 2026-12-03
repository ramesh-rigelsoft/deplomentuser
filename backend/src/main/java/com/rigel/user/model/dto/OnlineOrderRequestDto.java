package com.rigel.user.model.dto;

import java.io.Serializable;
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
public class OnlineOrderRequestDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private String idempotencyKey;

    private String customerName;
    private String companyName;
    private String mobile;
    private String whatsapp;
    private String email;
    private String address;
    private String city;
    private String state;
    private String pincode;
    private String gstNumber;
    private String additionalRequirement;

    private List<OrderItemInput> items;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OrderItemInput implements Serializable {
        private static final long serialVersionUID = 1L;

        private Long productId;
        private String productCode;
        private String brand;
        private String model;
        private String configuration;
        private Integer quantity;
    }
}
