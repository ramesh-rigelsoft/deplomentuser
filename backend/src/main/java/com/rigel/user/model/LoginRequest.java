package com.rigel.user.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonSetter;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class LoginRequest {
    private String username;
    private String password;
    private String ownerId;
    private String branchCode;
    private String deviceId;
    private String appId;
    private String appVersion;
    private String captchaId;
    private String captchaText;

    @JsonSetter("ownerId")
    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    @JsonIgnore
    public void setOwnerId(Integer ownerId) {
        this.ownerId = ownerId == null ? null : String.valueOf(ownerId);
    }
}
