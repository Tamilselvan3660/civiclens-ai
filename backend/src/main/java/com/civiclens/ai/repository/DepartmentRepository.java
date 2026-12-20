package com.civiclens.ai.repository;

import com.civiclens.ai.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    Optional<Department> findByCode(String code);
    List<Department> findByActiveTrueOrderByNameAsc();
}

