package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CustomPaymentOffer;

public interface ICustomPaymentOfferService {

    Map<String, Object> getAllOffersWithStats(String search, String status, Long ownerId);

    Map<String, Object> createOffersForOwners(Map<String, Object> payload, String adminUsername);

    CustomPaymentOffer updateOffer(String id, Map<String, Object> payload, String adminUsername);

    CustomPaymentOffer cancelOffer(String id, String adminUsername);

    void deleteOffer(String id, String adminUsername);

    List<Map<String, Object>> getOwnerOffers(Long ownerId);

    Map<String, Object> initiateOfferPayment(Long ownerId, String offerId, String branchCode);

    Map<String, Object> verifyOfferPayment(Long ownerId, String offerId, String branchCode, String orderId,
            String paymentId, String signature);
}
