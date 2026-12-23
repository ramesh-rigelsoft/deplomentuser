package com.rigel.user.serviceimpl;

import java.util.*;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

@Service
public class PageService {

    private final List<Map<Integer, String>> pagesIds = List.of(
            Map.of(1, "Dashboard"),
            Map.of(2, "Inventory"),
            Map.of(3, "Entry"),
            Map.of(4, "Sales"),
            Map.of(5, "Party"),
            Map.of(6, "Expense"),
            Map.of(7, "Summary"),
            Map.of(8, "Transaction"),
            Map.of(9, "Add Device"),
            Map.of(10, "Device List"),
            Map.of(11, "Garbage Device"),
            Map.of(12, "Reports"),
            Map.of(13, "Catalog"),
            Map.of(14, "Employee List"),
            Map.of(15, "Approve Leave"),
            Map.of(16, "Salary Management"),
            Map.of(17, "Attendance"),
            Map.of(18, "Settings")
    );

    public List<Map<Integer, String>> getAllPages() {
        return pagesIds;
    }

    public List<Map<Integer, String>> getPagesByIds(Integer... ids) {
        if (ids == null || ids.length == 0) {
            return Collections.emptyList();
        }

        Set<Integer> idSet = new HashSet<>(Arrays.asList(ids));

        return pagesIds.stream()
                .filter(page -> page.keySet().stream()
                        .anyMatch(idSet::contains))
                .collect(Collectors.toList());
    }
}