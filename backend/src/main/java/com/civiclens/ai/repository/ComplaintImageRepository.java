package com.civiclens.ai.repository;

import com.civiclens.ai.entity.ComplaintImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintImageRepository extends JpaRepository<ComplaintImage, Long> {
    List<ComplaintImage> findByComplaint_IdOrderByCreatedAtAsc(Long complaintId);
}

