package com.civic.repository;

import com.civic.model.Vote;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VoteRepository extends JpaRepository<Vote, String> {
    boolean existsByIssueIdAndUserId(String issueId, String userId);
    void deleteByIssueIdAndUserId(String issueId, String userId);
}
