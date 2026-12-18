package com.rigel.user.model.dto;

import java.util.Set;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;


@Setter
@Getter
@ToString
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SearchCriteria {
	
	private int stratIndex;
	private int pageSize;
	private String order;

	// items search
	private String searchKeyword;
	
    private String itemCode;
    private String category;
	private String categoryType;
	private String itemType;
	private String measureType;
	private String brand;
	private String modelName;
	private String ram;
	private String ramUnit;
	private String storage;
	private String storageUnit;
	private String quantity;
	private String initialPrice;
	private String sellingPrice;
	private String processor;
	private String itemCondition;
	private String storageType;
	private String operatingSystem;
	private String screenSize;
	private String itemGen;
	private String description;
	private String itemId;
	private String id;
	private Long ownerId;
	private int roleId;
	private int pageId;
	private String subscriptionCode;
	private String branchCode;
	
	private String razorpayOrderId;
	private String razorpayPaymentId;
	private String razorpaySignature;
	private Boolean isQueued;
	private String couponCode;
}
