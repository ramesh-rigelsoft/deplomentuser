package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "super_admin_audit_log", indexes = {
    @Index(name = "idx_audit_log_created_at", columnList = "created_at"),
    @Index(name = "idx_audit_log_admin_username", columnList = "admin_username"),
    @Index(name = "idx_audit_log_entity_type", columnList = "entity_type")
})
public class SuperAdminAuditLog implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    private String adminUsername;

    private String action; // LOGIN, LOGOUT, CREATE_PLAN, UPDATE_PLAN, ACTIVATE_PLAN, DEACTIVATE_PLAN

    private String entityType; // SUBSCRIPTION_PLAN, OWNER, AUTH, PAYMENT

    private String entityId;

    @Column(length = 2000)
    private String details;

    private String ipAddress;

    private LocalDateTime createdAt;
}
