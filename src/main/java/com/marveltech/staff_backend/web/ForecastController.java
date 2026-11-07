package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.ForecastDtos;
import com.marveltech.staff_backend.service.ForecastService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class ForecastController {

    private final ForecastService forecastService;

    public ForecastController(ForecastService forecastService) {
        this.forecastService = forecastService;
    }

    @GetMapping("/forecasts")
    public List<ForecastDtos.ForecastResponse> list() {
        return forecastService.list();
    }

    @GetMapping("/forecasts/{id}")
    public ForecastDtos.ForecastResponse get(@PathVariable Long id) {
        return forecastService.get(id);
    }

    @PostMapping("/forecasts")
    public ResponseEntity<ForecastDtos.ForecastResponse> create(
            @Valid @RequestBody ForecastDtos.CreateForecastRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(forecastService.create(request));
    }

    @PatchMapping("/forecasts/{id}/status")
    public ForecastDtos.ForecastResponse updateStatus(@PathVariable Long id, @RequestParam String status) {
        return forecastService.updateStatus(id, status);
    }

    @GetMapping("/capacity-snapshots")
    public List<ForecastDtos.CapacityResponse> capacity(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return forecastService.capacity(date);
    }

    @PostMapping("/capacity-snapshots/generate")
    public List<ForecastDtos.CapacityResponse> generateCapacity(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return forecastService.generateCapacity(date == null ? LocalDate.now() : date);
    }

    @GetMapping("/allocations")
    public List<ForecastDtos.AllocationResponse> allocations(@RequestParam(required = false) Long employeeId) {
        return forecastService.allocations(employeeId);
    }

    @PostMapping("/allocations")
    public ResponseEntity<ForecastDtos.AllocationResponse> createAllocation(
            @Valid @RequestBody ForecastDtos.CreateAllocationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(forecastService.createAllocation(request));
    }
}
