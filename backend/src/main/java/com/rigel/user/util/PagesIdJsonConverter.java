package com.rigel.user.util;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class PagesIdJsonConverter implements AttributeConverter<List<Map<Integer, String>>, String> {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final TypeReference<List<Map<Integer, String>>> TYPE_REF =
            new TypeReference<List<Map<Integer, String>>>() {};

    @Override
    public String convertToDatabaseColumn(List<Map<Integer, String>> attribute) {
        if (attribute == null) {
            return null;
        }
        try {
            return OBJECT_MAPPER.writeValueAsString(attribute);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to serialize pagesId to JSON", e);
        }
    }

    @Override
    public List<Map<Integer, String>> convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return OBJECT_MAPPER.readValue(dbData, TYPE_REF);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to deserialize pagesId from JSON: " + dbData, e);
        }
    }
}
