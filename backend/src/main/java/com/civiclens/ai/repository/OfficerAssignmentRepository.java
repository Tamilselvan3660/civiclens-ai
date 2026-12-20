package com.civiclens.ai.repository;

import com.civiclens.ai.entity.OfficerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OfficerAssignmentRepository extends JpaRepository<OfficerAssignment, Long> {
    List<OfficerAssignment> findByComplaint_IdOrderByAssignedAtDesc(Long complaintId);
    Optional<OfficerAssignment> findByComplaint_IdAndActiveTrue(Long complaintId);
}

