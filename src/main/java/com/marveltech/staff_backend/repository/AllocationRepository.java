package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Allocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AllocationRepository extends JpaRepository<Allocation, Long> {

    List<Allocation> findByEmployeeIdOrderByStartDateDesc(Long employeeId);

    List<Allocation> findAllByOrderByStartDateDesc();
}
