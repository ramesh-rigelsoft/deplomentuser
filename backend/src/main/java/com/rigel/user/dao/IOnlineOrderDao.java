package com.rigel.user.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.rigel.user.model.OnlineOrder;
import com.rigel.user.model.OnlineOrderItem;
import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.OrderStatusHistory;
import com.rigel.user.model.PaymentTransaction;

public interface IOnlineOrderDao {

    // Products
    List<OnlineProduct> findAllActiveProducts();

    List<OnlineProduct> findAllProducts();

    long countProducts();

    OnlineProduct saveProduct(OnlineProduct product);

    OnlineProduct findProductById(Long id);

    OnlineProduct findProductByCode(String code);

    void deleteProduct(OnlineProduct product);

    // Orders
    OnlineOrder saveOrder(OnlineOrder order);

    OnlineOrder findOrderById(Long id);

    OnlineOrder findOrderWithItemsById(Long id);

    OnlineOrder findOrderByNumber(String orderNumber);

    OnlineOrder findOrderByIdempotencyKey(String idempotencyKey);

    OnlineOrder findOrderByGatewayOrderId(String gatewayOrderId);

    Map<String, Object> searchOrders(String search, String paymentStatus, String orderStatus,
                                     LocalDateTime start, LocalDateTime end,
                                     String sortBy, String sortDir, int page, int size);

    List<OnlineOrderItem> findItemsByOrderIds(List<Long> orderIds);

    Map<String, Object> getOrderDashboardStats(LocalDateTime todayStart, LocalDateTime todayEnd);

    // Status History
    OrderStatusHistory saveStatusHistory(OrderStatusHistory history);

    List<OrderStatusHistory> findHistoryByOrderId(Long orderId);

    // Payment Transactions for Online Orders
    List<PaymentTransaction> findPaymentsByOnlineOrderId(Long onlineOrderId);
}
