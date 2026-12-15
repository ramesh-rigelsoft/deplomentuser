package com.rigel.user.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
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
@Table(name = "invoice_sequence")
public class InvoiceSequence implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @Column(name = "financial_year", length = 10)
    private String financialYear;

    @Column(name = "last_seq", nullable = false)
    private long lastSeq;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
