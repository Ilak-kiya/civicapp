package com.civic.repository;

import com.civic.model.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IssueRepository extends JpaRepository<Issue, Long> {
    List<Issue> findTop10ByOrderByVoteCountDesc();
    List<Issue> findByUserId(Long userId);
}