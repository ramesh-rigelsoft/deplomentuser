package com.rigel.user.dao;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.CustomPaymentOffer;

public interface ICustomPaymentOfferDao {

    CustomPaymentOffer save(CustomPaymentOffer offer);

    CustomPaymentOffer findById(int id);

    CustomPaymentOffer findByOfferCode(String offerCode);

    List<CustomPaymentOffer> getAllOffers(String search, String status, Long ownerId);

    List<CustomPaymentOffer> getOffersByOwnerId(Long ownerId);

    void delete(int id);

    Map<String, Object> getSummaryStats();
}
