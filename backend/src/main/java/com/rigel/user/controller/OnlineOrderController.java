package com.rigel.user.controller;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.UnauthorizedException;
import com.rigel.user.model.DemoRequest;
import com.rigel.user.model.OnlineProduct;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.dto.DemoRequestDto;
import com.rigel.user.model.dto.OnlineOrderDetailDto;
import com.rigel.user.model.dto.OnlineOrderRequestDto;
import com.rigel.user.security.JwtConfig;
import com.rigel.user.security.SingleSessionService;
import com.rigel.user.security.TokenBlacklistService;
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
    private static final int MAX_PRODUCT_PHOTOS = 5;
    private static final long MAX_PHOTO_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");

    @Value("${online.product.upload-dir:uploads/online-products}")
    private String productUploadDir;

    @Autowired
    private IOnlineOrderService onlineOrderService;

    @Autowired
    private IDemoRequestService demoRequestService;

    @Autowired
    private ISuperAdminDao superAdminDao;

    @Autowired
    private JwtConfig jwtConfig;

    @Autowired(required = false)
    private TokenBlacklistService tokenBlacklistService;

    @Autowired(required = false)
    private SingleSessionService singleSessionService;

    private String authenticateSuperAdmin(HttpServletRequest request) {
        String authHeader = request.getHeader(jwtConfig.getHeader());
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedException("Missing or invalid Authorization header.");
        }
        String token = authHeader.substring(7).trim();
        if (tokenBlacklistService != null && tokenBlacklistService.isBlacklisted(token)) {
            throw new UnauthorizedException("Token has been invalidated. Please login again.");
        }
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
            if (singleSessionService != null
                    && !singleSessionService.isActiveSessionValid(SingleSessionService.Scope.SUPERADMIN, admin.getUsername(), token)) {
                throw new UnauthorizedException("Session expired or invalid. Please login again.");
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
        String courierName = body != null ? body.get("courierName") : null;
        String trackingNumber = body != null ? body.get("trackingNumber") : null;
        String trackingUrl = body != null ? body.get("trackingUrl") : null;

        OnlineOrderDetailDto updated = onlineOrderService.updateOrderStatus(
                id, status, remarks, courierName, trackingNumber, trackingUrl, adminUser, request);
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
            @PathVariable String id,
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

    @GetMapping("/online/admin/products")
    public ResponseEntity<Map<String, Object>> getAllProductsForAdmin(HttpServletRequest request) {
        authenticateSuperAdmin(request);
        List<OnlineProduct> products = onlineOrderService.getAllProductsForSuperAdmin();
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("data", products);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/admin/products")
    public ResponseEntity<Map<String, Object>> createOnlineProduct(
            @RequestBody OnlineProduct product,
            HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        OnlineProduct created = onlineOrderService.createOnlineProduct(product, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "CREATED");
        response.put("code", 201);
        response.put("message", "Online product '" + created.getProductName() + "' added successfully.");
        response.put("data", created);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/online/admin/products/{id}")
    public ResponseEntity<Map<String, Object>> updateOnlineProduct(
            @PathVariable Long id,
            @RequestBody OnlineProduct product,
            HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        OnlineProduct updated = onlineOrderService.updateOnlineProduct(id, product, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Online product '" + updated.getProductName() + "' updated successfully.");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/online/admin/products/{id}/status")
    public ResponseEntity<Map<String, Object>> toggleOnlineProductStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body,
            HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        Boolean active = body != null ? body.get("active") : null;
        OnlineProduct updated = onlineOrderService.toggleOnlineProductStatus(id, active, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Product status updated.");
        response.put("data", updated);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/online/admin/products/{id}")
    public ResponseEntity<Map<String, Object>> deleteOnlineProduct(
            @PathVariable Long id,
            HttpServletRequest request) {
        String adminUser = authenticateSuperAdmin(request);
        onlineOrderService.deleteOnlineProduct(id, adminUser, request);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", "Online product deleted successfully.");
        response.put("data", null);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/online/admin/products/upload-photos")
    public ResponseEntity<Map<String, Object>> uploadOnlineProductPhotos(
            @RequestParam("files") MultipartFile[] files,
            HttpServletRequest request) {
        authenticateSuperAdmin(request);
        if (files == null || files.length == 0) {
            throw new TaskTitleException("Please select at least 1 photo to upload.");
        }
        if (files.length > MAX_PRODUCT_PHOTOS) {
            throw new TaskTitleException("Maximum " + MAX_PRODUCT_PHOTOS + " photos can be uploaded at once.");
        }

        Path uploadRoot = resolveProductUploadDir();
        try {
            Files.createDirectories(uploadRoot);
        } catch (IOException e) {
            logger.error("Failed to create product upload directory {}", uploadRoot, e);
            throw new TaskTitleException("Could not prepare upload directory.");
        }

        List<String> uploadedUrls = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                throw new TaskTitleException("Uploaded photo cannot be empty.");
            }
            if (file.getSize() > MAX_PHOTO_BYTES) {
                throw new TaskTitleException("Each photo must be 5 MB or smaller.");
            }
            String contentType = file.getContentType();
            if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
                throw new TaskTitleException("Only image files (JPG, PNG, WEBP, GIF) are allowed.");
            }
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
            int dotIdx = originalName.lastIndexOf('.');
            String ext = dotIdx >= 0 ? originalName.substring(dotIdx + 1).toLowerCase() : "";
            if (!ALLOWED_IMAGE_EXTENSIONS.contains(ext)) {
                ext = inferImageExtension(contentType);
            }
            if (!ALLOWED_IMAGE_EXTENSIONS.contains(ext)) {
                throw new TaskTitleException("Unsupported image format. Allowed: JPG, PNG, WEBP, GIF.");
            }

            String storedName = UUID.randomUUID().toString() + "." + ext;
            Path targetPath = uploadRoot.resolve(storedName).normalize();
            if (!targetPath.startsWith(uploadRoot)) {
                throw new TaskTitleException("Invalid file path.");
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                logger.error("Failed to store product photo {}", storedName, e);
                throw new TaskTitleException("Failed to save uploaded photo.");
            }
            uploadedUrls.add("/online/products/photos/" + storedName);
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("urls", uploadedUrls);
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("code", 200);
        response.put("message", uploadedUrls.size() + " photo(s) uploaded.");
        response.put("data", payload);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/online/products/photos/{filename:.+}")
    public ResponseEntity<Resource> viewOnlineProductPhoto(@PathVariable String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        try {
            Path uploadRoot = resolveProductUploadDir();
            Path filePath = uploadRoot.resolve(filename).normalize();
            if (!filePath.startsWith(uploadRoot)) {
                return ResponseEntity.badRequest().build();
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }
            String lower = filename.toLowerCase();
            MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
            if (lower.endsWith(".png")) mediaType = MediaType.IMAGE_PNG;
            else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) mediaType = MediaType.IMAGE_JPEG;
            else if (lower.endsWith(".gif")) mediaType = MediaType.IMAGE_GIF;
            else if (lower.endsWith(".webp")) mediaType = MediaType.parseMediaType("image/webp");

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(1)))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                    .body(resource);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    private Path resolveProductUploadDir() {
        String dir = (productUploadDir != null && !productUploadDir.isBlank())
                ? productUploadDir
                : "uploads/online-products";
        return Paths.get(dir).toAbsolutePath().normalize();
    }

    private String inferImageExtension(String contentType) {
        String ct = contentType.toLowerCase();
        if (ct.contains("jpeg") || ct.contains("jpg")) return "jpg";
        if (ct.contains("png")) return "png";
        if (ct.contains("webp")) return "webp";
        if (ct.contains("gif")) return "gif";
        return "";
    }
}
