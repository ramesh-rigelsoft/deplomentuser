package com.rigel.user.security;

import java.util.Collection;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.rigel.user.exception.UnauthorizedException;

/**
 * Centralized authorization helper enforcing authentication, role checks,
 * and tenant (ownerId) ownership to prevent IDOR and privilege escalation.
 */
@Component
public class AuthSecurityHelper {

    public Authentication requireAuthentication() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getDetails() instanceof JwtUser)) {
            throw new UnauthorizedException("Authentication required. Please login again.");
        }
        return auth;
    }

    public JwtUser requireAuthenticatedUser() {
        Authentication auth = requireAuthentication();
        return (JwtUser) auth.getDetails();
    }

    public boolean isSuperAdmin(Authentication auth) {
        if (auth == null) {
            return false;
        }
        return hasAnyAuthority(auth.getAuthorities(), "ROLE_SUPERADMIN", "SUPERADMIN");
    }

    public boolean isAdminOrSuperAdmin(Authentication auth) {
        if (auth == null) {
            return false;
        }
        return hasAnyAuthority(auth.getAuthorities(), "ROLE_ADMIN", "ADMIN", "ROLE_SUPERADMIN", "SUPERADMIN");
    }

    private Long extractOwnerId(JwtUser jwtUser) {
        if (jwtUser == null || jwtUser.getUserPayload() == null) {
            return null;
        }
        return jwtUser.getUserPayload().getOwnerId();
    }

    public void requireOwnerAccess(Long requestedOwnerId) {
        Authentication auth = requireAuthentication();
        if (isSuperAdmin(auth)) {
            return;
        }
        JwtUser jwtUser = (JwtUser) auth.getDetails();
        Long authOwnerId = extractOwnerId(jwtUser);
        if (requestedOwnerId == null || authOwnerId == null || !requestedOwnerId.equals(authOwnerId)) {
            throw new AccessDeniedException("Access denied: you are not authorized to access another account's data.");
        }
    }

    public void requireAdminOwnerAccess(Long requestedOwnerId) {
        Authentication auth = requireAuthentication();
        if (!isAdminOrSuperAdmin(auth)) {
            throw new AccessDeniedException("Access denied: Admin privileges required.");
        }
        if (isSuperAdmin(auth)) {
            return;
        }
        JwtUser jwtUser = (JwtUser) auth.getDetails();
        Long authOwnerId = extractOwnerId(jwtUser);
        if (requestedOwnerId == null || authOwnerId == null || !requestedOwnerId.equals(authOwnerId)) {
            throw new AccessDeniedException("Access denied: you can only manage your own account.");
        }
    }

    public void requireAdminOrSuperAdmin() {
        Authentication auth = requireAuthentication();
        if (!isAdminOrSuperAdmin(auth)) {
            throw new AccessDeniedException("Access denied: Admin privileges required.");
        }
    }

    private boolean hasAnyAuthority(Collection<? extends GrantedAuthority> authorities, String... targets) {
        if (authorities == null || authorities.isEmpty()) {
            return false;
        }
        for (GrantedAuthority ga : authorities) {
            if (ga == null || ga.getAuthority() == null) {
                continue;
            }
            String actual = ga.getAuthority().trim();
            for (String target : targets) {
                if (actual.equalsIgnoreCase(target)) {
                    return true;
                }
            }
        }
        return false;
    }
}
