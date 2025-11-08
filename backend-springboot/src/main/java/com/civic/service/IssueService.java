package com.civic.service;

import com.civic.model.Issue;
import com.civic.repository.IssueRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class IssueService {

    @Autowired
    private IssueRepository issueRepository;

    public List<Issue> getAllIssues() {
        return issueRepository.findAll();
    }

    public List<Issue> getTrendingIssues() {
        return issueRepository.findTop10ByOrderByVoteCountDesc();
    }

    public List<Issue> getNearbyIssues(double lat, double lng, double radius) {
        return issueRepository.findAll().stream()
                .filter(issue -> {
                    double distance = calculateDistance(lat, lng, 
                        issue.getLocationLat(), issue.getLocationLong());
                    return distance <= radius;
                })
                .toList();
    }

    public Issue createIssue(Issue issue) {
        issue.setCreatedAt(LocalDateTime.now());
        issue.setVoteCount(0);
        if (issue.getStatus() == null) {
            issue.setStatus("pending");
        }
        return issueRepository.save(issue);
    }

    public void voteIssue(String issueId, String userId) {
        Optional<Issue> optionalIssue = issueRepository.findById(Long.parseLong(issueId));
        if (optionalIssue.isPresent()) {
            Issue issue = optionalIssue.get();
            issue.setVoteCount(issue.getVoteCount() + 1);
            issueRepository.save(issue);
        }
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}