package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.JobTitle;
import com.marveltech.staff_backend.dto.OrgDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.JobTitleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class JobTitleService {

    private final JobTitleRepository jobTitleRepository;

    public JobTitleService(JobTitleRepository jobTitleRepository) {
        this.jobTitleRepository = jobTitleRepository;
    }

    @Transactional(readOnly = true)
    public List<OrgDtos.JobTitleResponse> list() {
        return jobTitleRepository.findAllByOrderByTitleAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    public OrgDtos.JobTitleResponse create(OrgDtos.JobTitleRequest request) {
        if (jobTitleRepository.existsByTitleIgnoreCase(request.title())) {
            throw new BusinessRuleException("A job title with this name already exists");
        }
        JobTitle jobTitle = new JobTitle();
        jobTitle.setTitle(request.title().trim());
        jobTitle.setDescription(request.description());
        return toResponse(jobTitleRepository.save(jobTitle));
    }

    public OrgDtos.JobTitleResponse update(Long id, OrgDtos.JobTitleRequest request) {
        JobTitle jobTitle = find(id);
        jobTitle.setTitle(request.title().trim());
        jobTitle.setDescription(request.description());
        return toResponse(jobTitleRepository.save(jobTitle));
    }

    public void delete(Long id) {
        jobTitleRepository.delete(find(id));
    }

    private JobTitle find(Long id) {
        return jobTitleRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", id));
    }

    private OrgDtos.JobTitleResponse toResponse(JobTitle jobTitle) {
        return new OrgDtos.JobTitleResponse(jobTitle.getId(), jobTitle.getTitle(), jobTitle.getDescription());
    }
}
