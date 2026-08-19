package com.civic.repository;

import com.civic.model.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface IssueRepository extends JpaRepository<Issue, String> {
    Optional<Issue> findByImageHash(String imageHash);
    List<Issue> findByCategory(String category);
    List<Issue> findAllByOrderByVotesDesc();
    List<Issue> findByUserId(String userId);
    long countByUserId(String userId);
    long countByUserIdAndStatus(String userId, String status);
    long countByStatus(String status);

    @Query("SELECT i.status, COUNT(i) FROM Issue i GROUP BY i.status")
    List<Object[]> countGroupByStatus();

    @Query("SELECT i.category, COUNT(i) FROM Issue i GROUP BY i.category")
    List<Object[]> countGroupByCategory();

    @Query("SELECT FUNCTION('DATE', i.createdAt), COUNT(i) FROM Issue i GROUP BY FUNCTION('DATE', i.createdAt) ORDER BY FUNCTION('DATE', i.createdAt) DESC")
    List<Object[]> countGroupByDate();
}
