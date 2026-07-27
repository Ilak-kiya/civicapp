package com.civic.repository;

import com.civic.model.ComplaintImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintImageRepository extends JpaRepository<ComplaintImage, String> {
    List<ComplaintImage> findByComplaintId(String complaintId);
}