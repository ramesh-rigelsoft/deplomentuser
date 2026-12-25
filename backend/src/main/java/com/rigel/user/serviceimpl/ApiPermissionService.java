package com.rigel.user.serviceimpl;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.rigel.user.util.PagePermission;

@Service
public class ApiPermissionService {

    /** PagePermission ki saari constants (nayi add karne par apne aap aa jayengi). */
    public Set<String> getAllPermissions() {
        return Arrays.stream(PagePermission.class.getDeclaredFields())
                .filter(f -> Modifier.isPublic(f.getModifiers())
                        && Modifier.isStatic(f.getModifiers())
                        && f.getType() == String.class)
                .map(this::readValue)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    /** Comma separated string, .permissions(...) me use karne ke liye. */
    public String getAllPermissionsAsString() {
        return String.join(",", getAllPermissions());
    }
    
    /** Di gayi permissions ko skip karke baaki sab return karta hai. */
    public Set<String> getAllPermissionsExcept(Collection<String> skip) {
        validate(skip); // spelling galat hui to error aayega
        Set<String> result = getAllPermissions();
        result.removeAll(skip);
        return result;
    }

    /** .permissions(...) me use karne ke liye comma separated string. */
    public String getAllPermissionsAsStringExcept(String... skip) {
        return String.join(",", getAllPermissionsExcept(Arrays.asList(skip)));
    }

    /** Check karta hai ki user ke paas permission hai ya nahi. */
    public boolean hasPermission(String userPermissions, String permission) {
        return toSet(userPermissions).contains(permission);
    }

    /** Existing permissions me nayi add karta hai (duplicate nahi hoga). */
    public String addPermissions(String userPermissions, Collection<String> newPermissions) {
        validate(newPermissions);
        Set<String> result = toSet(userPermissions);
        result.addAll(newPermissions);
        return String.join(",", result);
    }

    /** Di gayi permissions hata deta hai. */
    public String removePermissions(String userPermissions, Collection<String> toRemove) {
        Set<String> result = toSet(userPermissions);
        result.removeAll(toRemove);
        return String.join(",", result);
    }

    private Set<String> toSet(String permissions) {
        if (permissions == null || permissions.isBlank()) {
            return new LinkedHashSet<>();
        }
        return Arrays.stream(permissions.split(","))
                .map(String::trim)
                .filter(p -> !p.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private void validate(Collection<String> permissions) {
        Set<String> all = getAllPermissions();
        for (String p : permissions) {
            if (!all.contains(p)) {
                throw new IllegalArgumentException("Invalid permission: " + p);
            }
        }
    }

    private String readValue(Field field) {
        try {
            return (String) field.get(null);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException("Permission read nahi hui: " + field.getName(), e);
        }
    }
}
