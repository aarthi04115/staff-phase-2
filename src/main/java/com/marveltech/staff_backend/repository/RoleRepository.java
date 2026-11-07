package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Role;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, Long> {
}
