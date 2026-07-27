package com.civic.repository;

import com.civic.model.EscalationHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EscalationHistoryRepository extends JpaRepository<EscalationHistory, String> {
    List<EscalationHistory> findByComplaintIdOrderByEscalatedAtAsc(String complaintId);
}