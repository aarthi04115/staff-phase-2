package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.JobTitle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobTitleRepository extends JpaRepository<JobTitle, Long> {

    List<JobTitle> findAllByOrderByTitleAsc();

    boolean existsByTitleIgnoreCase(String title);
}
