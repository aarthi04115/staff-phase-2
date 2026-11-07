package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.DemandForecast;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DemandForecastRepository extends JpaRepository<DemandForecast, Long> {
}
