package com.marveltech.staff_backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "capacity_snapshots")
public class CapacitySnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "snapshot_date", nullable = false)
    private LocalDate snapshotDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_title_id")
    private JobTitle jobTitle;

    @Column(nullable = false)
    private Integer headcount = 0;

    @Column(name = "available_hours", nullable = false, precision = 10, scale = 2)
    private BigDecimal availableHours = BigDecimal.ZERO;

    @Column(name = "allocated_hours", nullable = false, precision = 10, scale = 2)
    private BigDecimal allocatedHours = BigDecimal.ZERO;

    @Column(name = "utilization_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal utilizationPercent = BigDecimal.ZERO;
}
