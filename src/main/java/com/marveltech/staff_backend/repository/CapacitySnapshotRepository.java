package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.CapacitySnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface CapacitySnapshotRepository extends JpaRepository<CapacitySnapshot, Long> {

    List<CapacitySnapshot> findBySnapshotDateOrderByDepartmentNameAsc(LocalDate snapshotDate);

    List<CapacitySnapshot> findBySnapshotDate(LocalDate snapshotDate);
}
