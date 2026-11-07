package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.ProjectDtos;
import com.marveltech.staff_backend.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<ProjectDtos.ProjectResponse> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long departmentId) {
        return projectService.list(status, departmentId);
    }

    @GetMapping("/{id}")
    public ProjectDtos.ProjectResponse get(@PathVariable Long id) {
        return projectService.get(id);
    }

    @PostMapping
    public ResponseEntity<ProjectDtos.ProjectResponse> create(
            @Valid @RequestBody ProjectDtos.ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.create(request));
    }

    @PutMapping("/{id}")
    public ProjectDtos.ProjectResponse update(@PathVariable Long id,
                                              @Valid @RequestBody ProjectDtos.ProjectRequest request) {
        return projectService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        projectService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/skills")
    public ResponseEntity<ProjectDtos.SkillResponse> addSkill(
            @PathVariable Long id,
            @Valid @RequestBody ProjectDtos.SkillRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.addSkill(id, request));
    }

    @DeleteMapping("/skills/{projectSkillId}")
    public ResponseEntity<Void> removeSkill(@PathVariable Long projectSkillId) {
        projectService.removeSkill(projectSkillId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/members")
    public ResponseEntity<ProjectDtos.MemberResponse> assign(
            @PathVariable Long id,
            @Valid @RequestBody ProjectDtos.AssignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.assign(id, request));
    }

    @GetMapping("/{id}/members")
    public List<ProjectDtos.MemberResponse> members(@PathVariable Long id) {
        return projectService.members(id);
    }

    @DeleteMapping("/members/{memberId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long memberId) {
        projectService.removeMember(memberId);
        return ResponseEntity.noContent().build();
    }
}
