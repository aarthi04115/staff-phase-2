package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.ForecastLine;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ForecastLineRepository extends JpaRepository<ForecastLine, Long> {

    List<ForecastLine> findByForecastIdOrderByPeriodStartAsc(Long forecastId);
}
