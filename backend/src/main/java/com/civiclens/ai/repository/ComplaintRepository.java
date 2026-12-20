package com.civiclens.ai.repository;

import com.civiclens.ai.entity.Complaint;
import com.civiclens.ai.entity.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long>, JpaSpecificationExecutor<Complaint> {
    Optional<Complaint> findByTrackingIdIgnoreCase(String trackingId);

    List<Complaint> findByCitizen_IdOrderByCreatedAtDesc(Long citizenId);

    List<Complaint> findByAssignedOfficer_IdOrderByCreatedAtDesc(Long officerId);

    List<Complaint> findByCategory_IdAndIdNotOrderByCreatedAtDesc(Long categoryId, Long excludeId);

    long countByCitizen_Id(Long citizenId);
    long countByCitizen_IdAndStatusIn(Long citizenId, List<ComplaintStatus> statuses);
    long countByAssignedOfficer_Id(Long officerId);
    long countByAssignedOfficer_IdAndStatusIn(Long officerId, List<ComplaintStatus> statuses);
    long countByStatus(ComplaintStatus status);
    long countByStatusIn(List<ComplaintStatus> statuses);

    @Query("SELECT c.category.name, COUNT(c) FROM Complaint c GROUP BY c.category.name ORDER BY COUNT(c) DESC")
    List<Object[]> countGroupedByCategory();

    @Query("SELECT c.status, COUNT(c) FROM Complaint c GROUP BY c.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.trackingId LIKE CONCAT(:prefix, '%')")
    long countByTrackingPrefix(@Param("prefix") String prefix);
}

