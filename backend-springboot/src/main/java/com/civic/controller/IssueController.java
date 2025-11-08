package com.civic.controller;

import com.civic.model.Issue;
import com.civic.service.IssueService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/issues")
@CrossOrigin(origins = "*")
public class IssueController {

    @Autowired
    private IssueService issueService;

    @GetMapping
    public ResponseEntity<List<Issue>> getAllIssues() {
        try {
            List<Issue> issues = issueService.getAllIssues();
            return ResponseEntity.ok(issues);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/trending")
    public ResponseEntity<List<Issue>> getTrendingIssues() {
        try {
            List<Issue> issues = issueService.getTrendingIssues();
            return ResponseEntity.ok(issues);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/nearby")
    public ResponseEntity<List<Issue>> getNearbyIssues(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5") double radius) {
        try {
            List<Issue> issues = issueService.getNearbyIssues(lat, lng, radius);
            return ResponseEntity.ok(issues);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{id}/vote")
    public ResponseEntity<Map<String, Object>> voteIssue(
            @PathVariable String id,
            @RequestBody Map<String, String> request) {
        try {
            String userId = request.get("user_id");
            issueService.voteIssue(id, userId);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<Issue> createIssue(@RequestBody Issue issue) {
        try {
            Issue createdIssue = issueService.createIssue(issue);
            return ResponseEntity.ok(createdIssue);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}