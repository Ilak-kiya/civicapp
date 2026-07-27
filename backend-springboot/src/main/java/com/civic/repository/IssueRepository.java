package com.civic.repository;

import com.civic.model.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface IssueRepository extends JpaRepository<Issue, String> {
    List<Issue> findByCategory(String category);
    List<Issue> findAllByOrderByVotesDesc();
    List<Issue> findByUserId(String userId);
    long countByUserId(String userId);
    long countByUserIdAndStatus(String userId, String status);
}
