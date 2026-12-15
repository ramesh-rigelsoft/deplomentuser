package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CustomPaymentOffer;

public interface ICustomPaymentOfferService {

    Map<String, Object> getAllOffersWithStats(String search, String status, Integer ownerId);

    Map<String, Object> createOffersForOwners(Map<String, Object> payload, String adminUsername);

    CustomPaymentOffer updateOffer(int id, Map<String, Object> payload, String adminUsername);

    CustomPaymentOffer cancelOffer(int id, String adminUsername);

    void deleteOffer(int id, String adminUsername);

    List<Map<String, Object>> getOwnerOffers(int ownerId);

    Map<String, Object> initiateOfferPayment(int ownerId, int offerId, String branchCode);

    Map<String, Object> verifyOfferPayment(int ownerId, int offerId, String branchCode, String orderId,
            String paymentId, String signature);
}
