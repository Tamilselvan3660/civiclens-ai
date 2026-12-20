package com.civiclens.ai.repository;

import com.civiclens.ai.entity.Role;
import com.civiclens.ai.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(RoleName name);
}

