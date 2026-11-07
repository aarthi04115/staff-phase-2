package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Assessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {

    List<Assessment> findAllByOrderByCreatedAtDesc();
}
