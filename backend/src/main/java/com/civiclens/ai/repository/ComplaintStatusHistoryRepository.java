package com.civiclens.ai.repository;

import com.civiclens.ai.entity.ComplaintStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintStatusHistoryRepository extends JpaRepository<ComplaintStatusHistory, Long> {
    List<ComplaintStatusHistory> findByComplaint_IdOrderByCreatedAtAsc(Long complaintId);
}

