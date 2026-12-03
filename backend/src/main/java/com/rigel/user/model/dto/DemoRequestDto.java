package com.rigel.user.model.dto;

import java.io.Serializable;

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
public class DemoRequestDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private String idempotencyKey;
    private String name;
    private String companyName;
    private String mobile;
    private String whatsapp;
    private String email;
    private String address;
    private String city;
    private String state;
    private String preferredDate;
    private String preferredTime;
    private String demoMode;
    private String productInterest;
    private String message;
}
