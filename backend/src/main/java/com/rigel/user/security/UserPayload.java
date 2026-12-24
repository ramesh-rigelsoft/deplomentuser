package com.rigel.user.security;

import java.io.Serializable;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Builder
@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UserPayload implements Serializable {

	private static final long serialVersionUID = 1L;

	private long ownerId;
	private long userId;
	private String branchCode;
	private String appId; //1-desktop,2-mobile,3-isoMobile,4-web
	private String appVersion;
	private String deviceId;
	private String osName;
	private String clientIp;

}
