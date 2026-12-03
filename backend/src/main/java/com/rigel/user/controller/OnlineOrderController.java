package com.rigel.user.controller;

import java.util.HashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.UnauthorizedException;
import com.rigel.user.model.DemoRequest;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.dto.DemoRequestDto;
import com.rigel.user.model.dto.OnlineOrderDetailDto;
import com.rigel.user.model.dto.OnlineOrderRequestDto;
import com.rigel.user.security.JwtConfig;
import com.rigel.user.service.IDemoRequestService;
import com.rigel.user.service.IOnlineOrderService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = {"*"}, allowedHeaders = "*", allowCredentials = "true")
public class OnlineOrderController {

    private static final Logger logger = LoggerFactory.getLogger(OnlineOrderController.class);

    @Autowired
    private IOnlineOrderService onlineOrderService;

    @Autowired
    private IDemoRequestService demoRequestService;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private JwtConfig jwtConfig;

    private String authenticateSuperAdmin(HttpServletRequest request) {
        String authHeader = request.getHeader(jwtConfig.getHeader());
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedException("Missing or invalid Authorization header.");
        }
        String token = authHeader.substring(7);
        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(jwtConfig.getKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
            String username = claims.getSubject();
            if (username == null || username.trim().isEmpty()) {
                throw new UnauthorizedException("Invalid token subject.");
            }
            SuperAdmin admin = superAdminDao.findByUsername(username);
            if (admin == null || admin.getStatus() != 1) {
                throw new UnauthorizedException("Unauthorized: Super Admin access required.");
            }
            return admin.getUsername();
        } catch (UnauthorizedException ue) {
            throw ue;
        } catch (Exception e) {
            throw new UnauthorizedException("Invalid or expired Super Admin token.");
        }
    }

    // ========================================================
    // PUBLIC CUSTOMER ENDPOINTS (NO SUPERADMIN DATA EXPOSED)
    // ========================================================

    @GetMapping("/online/products")
    public ResponseEntity<Map<String, Object>> getPublicCatalog() {
        Map<String, Object> catalog = onlineOrderService.getPublicCatalog();
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", catalog);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/orders/calculate")
    public ResponseEntity<Map<String, Object>> calculateOrderQuote(@RequestBody OnlineOrderRequestDto requestDto) {
        Map<String, Object> quote = onlineOrderService.calculateOrderQuote(requestDto);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", quote);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/orders")
    public ResponseEntity<Map<String, Object>> createOrder(@RequestBody OnlineOrderRequestDto requestDto) {
        Map<String, Object> orderData = onlineOrderService.createOrder(requestDto);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Order created successfully. Please proceed to payment.");
        response.put("data", orderData);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/online/orders/{id}/payment")
    public ResponseEntity<Map<String, Object>> initiatePayment(@PathVariable Long id) {
        Map<String, Object> paymentOrder = onlineOrderService.initiatePayment(id);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Payment order initiated successfully.");
        response.put("data", paymentOrder);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/payment/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(@RequestBody Map<String, Object> payload) {
        Map<String, Object> result = onlineOrderService.verifyPayment(payload);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Payment verified and order confirmed successfully.");
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/payment/fail")
    public ResponseEntity<Map<String, Object>> recordPaymentFailure(@RequestBody Map<String, Object> payload) {
        Map<String, Object> result = onlineOrderService.recordPaymentFailure(payload);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Payment failure recorded.");
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/demo-requests")
    public ResponseEntity<Map<String, Object>> submitDemoRequest(@RequestBody DemoRequestDto dto) {
        Map<String, Object> result = demoRequestService.submitDemoRequest(dto);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Your free demo request has been submitted successfully.");
        response.put("data", result);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // ========================================================
    // SUPERADMIN PROTECTED ENDPOINTS (ONLINE TAB)
    // ========================================================

    @GetMapping("/online/dashboard")
    public ResponseEntity<Map<String, Object>> getOnlineDashboard(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        Map<String, Object> stats = onlineOrderService.getOnlineDashboardStats();
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", stats);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/online/orders")
    public ResponseEntity<Map<String, Object>> getAllOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) String orderStatus,
            @RequestParam(required = false) String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false, defaultValue = "createdAt") String sortBy,
            @RequestParam(required = false, defaultValue = "DESC") String sortDir,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "10") int size,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> result = onlineOrderService.getOrdersForSuperAdmin(
                search, paymentStatus, orderStatus, dateFilter, startDate, endDate, sortBy, sortDir, page, size);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/online/orders/{id}")
    public ResponseEntity<Map<String, Object>> getOrderDetail(@PathVariable Long id, HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        OnlineOrderDetailDto detail = onlineOrderService.getOrderDetail(id, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", detail);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/online/orders/{id}/status")
    public ResponseEntity<Map<String, Object>> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        String status = body != null ? body.get("status") : null;
        String remarks = body != null ? body.get("remarks") : null;

        OnlineOrderDetailDto updated = onlineOrderService.updateOrderStatus(id, status, remarks, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Order status updated to " + updated.getOrderStatus());
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/demo-requests")
    public ResponseEntity<Map<String, Object>> getDemoRequests(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String dateFilter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "10") int size,
            HttpServletRequest request) {

        authenticateSuperAdmin(request);
        Map<String, Object> result = demoRequestService.getDemoRequests(
                search, status, dateFilter, startDate, endDate, page, size);

        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", result);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/demo-requests/{id}/status")
    public ResponseEntity<Map<String, Object>> updateDemoRequestStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {

        String adminUser = authenticateSuperAdmin(request);
        String status = body != null ? body.get("status") : null;
        String remarks = body != null ? body.get("remarks") : null;
        String preferredDate = body != null ? body.get("preferredDate") : null;
        String preferredTime = body != null ? body.get("preferredTime") : null;

        DemoRequest updated = demoRequestService.updateDemoStatus(
                id, status, remarks, preferredDate, preferredTime, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Demo request status updated to " + updated.getStatus());
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }
}
