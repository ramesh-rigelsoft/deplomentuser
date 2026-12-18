package com.rigel.user.dao;

import java.time.LocalDateTime;
import java.util.Map;

import com.rigel.user.model.DemoRequest;

public interface IDemoRequestDao {

    DemoRequest save(DemoRequest demoRequest);

    DemoRequest findById(String id);

    DemoRequest findByRequestNumber(String requestNumber);

    DemoRequest findByIdempotencyKey(String idempotencyKey);

    DemoRequest findRecentDuplicate(String mobile, String productInterest, LocalDateTime since);

    Map<String, Object> searchDemoRequests(String search, String status,
                                           LocalDateTime start, LocalDateTime end,
                                           int page, int size);

    Map<String, Long> getDemoStats();
}
