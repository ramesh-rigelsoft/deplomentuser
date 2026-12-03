package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.dto.OnlineOrderDetailDto;
import com.rigel.user.model.dto.OnlineOrderRequestDto;

import jakarta.servlet.http.HttpServletRequest;

public interface IOnlineOrderService {

    Map<String, Object> getPublicCatalog();

    Map<String, Object> calculateOrderQuote(OnlineOrderRequestDto requestDto);

    Map<String, Object> createOrder(OnlineOrderRequestDto requestDto);

    Map<String, Object> initiatePayment(Long orderId);

    Map<String, Object> verifyPayment(Map<String, Object> payload);

    Map<String, Object> recordPaymentFailure(Map<String, Object> payload);

    Map<String, Object> getOrdersForSuperAdmin(String search, String paymentStatus, String orderStatus,
                                               String dateFilter, String startDate, String endDate,
                                               String sortBy, String sortDir, int page, int size);

    Map<String, Object> getOnlineDashboardStats();

    OnlineOrderDetailDto getOrderDetail(Long orderId, String adminUsername, HttpServletRequest request);

    OnlineOrderDetailDto updateOrderStatus(Long orderId, String newStatus, String remarks,
                                           String adminUsername, HttpServletRequest request);

    OnlineOrderDetailDto updateOrderStatus(Long orderId, String newStatus, String remarks,
                                           String courierName, String trackingNumber, String trackingUrl,
                                           String adminUsername, HttpServletRequest request);

    List<OnlineProduct> getAllProductsForSuperAdmin();

    OnlineProduct createOnlineProduct(OnlineProduct product, String adminUsername, HttpServletRequest request);

    OnlineProduct updateOnlineProduct(Long id, OnlineProduct product, String adminUsername, HttpServletRequest request);

    OnlineProduct toggleOnlineProductStatus(Long id, Boolean active, String adminUsername, HttpServletRequest request);

    void deleteOnlineProduct(Long id, String adminUsername, HttpServletRequest request);
}
