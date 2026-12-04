package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.dto.TaxonomyDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class TaxonomyService {

    private final SkillCategoryRepository categoryRepository;
    private final SkillRepository skillRepository;
    private final SkillLevelRepository levelRepository;
    private final JobTitleRepository jobTitleRepository;
    private final JobRequirementRepository requirementRepository;

    public TaxonomyService(SkillCategoryRepository categoryRepository,
                           SkillRepository skillRepository,
                           SkillLevelRepository levelRepository,
                           JobTitleRepository jobTitleRepository,
                           JobRequirementRepository requirementRepository) {
        this.categoryRepository = categoryRepository;
        this.skillRepository = skillRepository;
        this.levelRepository = levelRepository;
        this.jobTitleRepository = jobTitleRepository;
        this.requirementRepository = requirementRepository;
    }

    @Transactional(readOnly = true)
    public List<TaxonomyDtos.CategoryResponse> categories() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(this::toCategory)
                .toList();
    }

    public TaxonomyDtos.CategoryResponse createCategory(TaxonomyDtos.CategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.name())) {
            throw new BusinessRuleException("A skill category with this name already exists");
        }
        SkillCategory category = new SkillCategory();
        category.setName(request.name().trim());
        category.setDescription(request.description());
        applyHierarchy(category, request.categoryLevel(), request.parentCategoryId());
        return toCategory(categoryRepository.save(category));
    }

    public TaxonomyDtos.CategoryResponse updateCategory(Long id, TaxonomyDtos.CategoryRequest request) {
        SkillCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillCategory", id));
        category.setName(request.name().trim());
        category.setDescription(request.description());
        applyHierarchy(category, request.categoryLevel(), request.parentCategoryId());
        return toCategory(categoryRepository.save(category));
    }

    private void applyHierarchy(SkillCategory category, String rawLevel, Long parentId) {
        String level = (rawLevel == null || rawLevel.isBlank()) ? "DOMAIN" : rawLevel.trim().toUpperCase();
        if (!"DOMAIN".equals(level) && !"TECHNOLOGY".equals(level)) {
            throw new BusinessRuleException("categoryLevel must be DOMAIN or TECHNOLOGY");
        }
        if ("DOMAIN".equals(level)) {
            if (parentId != null) {
                throw new BusinessRuleException("DOMAIN categories cannot have a parent category");
            }
            category.setCategoryLevel("DOMAIN");
            category.setParentCategory(null);
            return;
        }
        if (parentId == null) {
            throw new BusinessRuleException("TECHNOLOGY categories must specify a DOMAIN parentCategoryId");
        }
        if (category.getId() != null && category.getId().equals(parentId)) {
            throw new BusinessRuleException("A category cannot be its own parent");
        }
        SkillCategory parent = categoryRepository.findById(parentId)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillCategory", parentId));
        if (!"DOMAIN".equalsIgnoreCase(parent.getCategoryLevel())) {
            throw new BusinessRuleException("Parent category for a TECHNOLOGY must be a DOMAIN");
        }
        category.setCategoryLevel("TECHNOLOGY");
        category.setParentCategory(parent);
    }

    public void deleteCategory(Long id) {
        SkillCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillCategory", id));
        if (skillRepository.countByCategoryId(id) > 0) {
            throw new BusinessRuleException("Cannot delete a category that still contains skills");
        }
        categoryRepository.delete(category);
    }

    @Transactional(readOnly = true)
    public List<TaxonomyDtos.SkillResponse> skills(Long categoryId, boolean activeOnly) {
        List<Skill> skills;
        if (categoryId != null) {
            skills = skillRepository.findByCategoryIdOrderByNameAsc(categoryId);
        } else if (activeOnly) {
            skills = skillRepository.findByActiveTrueOrderByNameAsc();
        } else {
            skills = skillRepository.findAllByOrderByNameAsc();
        }
        return skills.stream().map(this::toSkill).toList();
    }

    public TaxonomyDtos.SkillResponse createSkill(TaxonomyDtos.SkillRequest request) {
        SkillCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> ResourceNotFoundException.of("SkillCategory", request.categoryId()));
        if (skillRepository.existsByCategoryIdAndNameIgnoreCase(request.categoryId(), request.name())) {
            throw new BusinessRuleException("This skill already exists in the selected category");
        }
        Skill skill = new Skill();
        skill.setCategory(category);
        skill.setName(request.name().trim());
        skill.setDescription(request.description());
        skill.setActive(request.active() == null || request.active());
        return toSkill(skillRepository.save(skill));
    }

    public TaxonomyDtos.SkillResponse updateSkill(Long id, TaxonomyDtos.SkillRequest request) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Skill", id));
        SkillCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> ResourceNotFoundException.of("SkillCategory", request.categoryId()));
        skill.setCategory(category);
        skill.setName(request.name().trim());
        skill.setDescription(request.description());
        if (request.active() != null) {
            skill.setActive(request.active());
        }
        return toSkill(skillRepository.save(skill));
    }

    public void deleteSkill(Long id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Skill", id));
        skillRepository.delete(skill);
    }

    @Transactional(readOnly = true)
    public List<TaxonomyDtos.LevelResponse> levels() {
        return levelRepository.findAllByOrderByScoreValueAsc().stream()
                .map(level -> new TaxonomyDtos.LevelResponse(
                        level.getId(), level.getName(), level.getScoreValue(), level.getDescription()))
                .toList();
    }

    public TaxonomyDtos.LevelResponse createLevel(TaxonomyDtos.LevelRequest request) {
        if (levelRepository.existsByNameIgnoreCase(request.name())) {
            throw new BusinessRuleException("A skill level with this name already exists");
        }
        if (levelRepository.existsByScoreValue(request.scoreValue())) {
            throw new BusinessRuleException("A skill level with this score already exists");
        }
        SkillLevel level = new SkillLevel();
        level.setName(request.name().trim());
        level.setScoreValue(request.scoreValue());
        level.setDescription(request.description());
        return toLevel(levelRepository.save(level));
    }

    public TaxonomyDtos.LevelResponse updateLevel(Long id, TaxonomyDtos.LevelRequest request) {
        SkillLevel level = levelRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", id));
        level.setName(request.name().trim());
        level.setScoreValue(request.scoreValue());
        level.setDescription(request.description());
        return toLevel(levelRepository.save(level));
    }

    public void deleteLevel(Long id) {
        SkillLevel level = levelRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", id));
        levelRepository.delete(level);
    }

    @Transactional(readOnly = true)
    public List<TaxonomyDtos.RequirementResponse> requirements(Long jobTitleId) {
        List<JobRequirement> requirements = jobTitleId == null
                ? requirementRepository.findAll()
                : requirementRepository.findByJobTitleId(jobTitleId);
        return requirements.stream().map(this::toRequirement).toList();
    }

    public TaxonomyDtos.RequirementResponse addRequirement(TaxonomyDtos.RequirementRequest request) {
        if (requirementRepository.existsByJobTitleIdAndSkillId(request.jobTitleId(), request.skillId())) {
            throw new BusinessRuleException("This skill requirement already exists for the job title");
        }
        JobTitle jobTitle = jobTitleRepository.findById(request.jobTitleId())
                .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", request.jobTitleId()));
        Skill skill = skillRepository.findById(request.skillId())
                .orElseThrow(() -> ResourceNotFoundException.of("Skill", request.skillId()));
        SkillLevel level = levelRepository.findById(request.requiredLevelId())
                .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", request.requiredLevelId()));

        JobRequirement requirement = new JobRequirement();
        requirement.setJobTitle(jobTitle);
        requirement.setSkill(skill);
        requirement.setRequiredLevel(level);
        return toRequirement(requirementRepository.save(requirement));
    }

    public void deleteRequirement(Long id) {
        JobRequirement requirement = requirementRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("JobRequirement", id));
        requirementRepository.delete(requirement);
    }

    private TaxonomyDtos.CategoryResponse toCategory(SkillCategory category) {
        SkillCategory parent = category.getParentCategory();
        return new TaxonomyDtos.CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getCategoryLevel(),
                parent != null ? parent.getId() : null,
                parent != null ? parent.getName() : null
        );
    }

    private TaxonomyDtos.SkillResponse toSkill(Skill skill) {
        return new TaxonomyDtos.SkillResponse(
                skill.getId(),
                skill.getName(),
                skill.getDescription(),
                skill.getCategory().getId(),
                skill.getCategory().getName(),
                skill.getActive()
        );
    }

    private TaxonomyDtos.LevelResponse toLevel(SkillLevel level) {
        return new TaxonomyDtos.LevelResponse(
                level.getId(), level.getName(), level.getScoreValue(), level.getDescription());
    }

    private TaxonomyDtos.RequirementResponse toRequirement(JobRequirement requirement) {
        return new TaxonomyDtos.RequirementResponse(
                requirement.getId(),
                requirement.getJobTitle().getId(),
                requirement.getJobTitle().getTitle(),
                requirement.getSkill().getId(),
                requirement.getSkill().getName(),
                requirement.getRequiredLevel().getId(),
                requirement.getRequiredLevel().getName(),
                requirement.getRequiredLevel().getScoreValue()
        );
    }
}
