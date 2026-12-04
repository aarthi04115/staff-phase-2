package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.service.DashboardReportService;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardReportController {

    private final DashboardReportService reportService;

    public DashboardReportController(DashboardReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping(value = "/report.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadWorkforceReport() {
        try {
            byte[] report = reportService.createWorkforceReport();
            String filename = "staff-workforce-report-" + LocalDate.now() + ".pdf";
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment().filename(filename).build().toString())
                    .cacheControl(CacheControl.noStore())
                    .body(report);
        } catch (Exception ex) {
            org.slf4j.LoggerFactory.getLogger(DashboardReportController.class)
                    .error("Failed to generate PDF report", ex);
            throw ex;
        }
    }
}
