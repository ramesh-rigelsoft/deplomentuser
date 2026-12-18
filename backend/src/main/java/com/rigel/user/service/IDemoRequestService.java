package com.rigel.user.service;

import java.util.Map;

import com.rigel.user.model.DemoRequest;
import com.rigel.user.model.dto.DemoRequestDto;

import jakarta.servlet.http.HttpServletRequest;

public interface IDemoRequestService {

    Map<String, Object> submitDemoRequest(DemoRequestDto dto);

    Map<String, Object> getDemoRequests(String search, String status, String dateFilter,
                                        String startDate, String endDate, int page, int size);

    DemoRequest updateDemoStatus(String id, String status, String remarks,
                                 String adminUsername, HttpServletRequest request);

    DemoRequest updateDemoStatus(String id, String status, String remarks, String preferredDate,
                                 String preferredTime, String adminUsername, HttpServletRequest request);
}
