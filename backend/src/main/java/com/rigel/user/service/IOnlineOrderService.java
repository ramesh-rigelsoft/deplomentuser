package com.rigel.user.service;

import java.util.Map;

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
}
