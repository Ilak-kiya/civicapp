package com.civic.controller;

import com.civic.model.Comment;
import com.civic.model.Issue;
import com.civic.model.Vote;
import com.civic.repository.CommentRepository;
import com.civic.repository.IssueRepository;
import com.civic.repository.VoteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/issues")
@CrossOrigin(origins = "*")
public class IssueController {

    private final IssueRepository issueRepo;
    private final VoteRepository voteRepo;
    private final CommentRepository commentRepo;

    public IssueController(IssueRepository issueRepo, VoteRepository voteRepo, CommentRepository commentRepo) {
        this.issueRepo = issueRepo;
        this.voteRepo = voteRepo;
        this.commentRepo = commentRepo;
    }

    private Map<String, Object> toMap(Issue i, String userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", i.getId());
        m.put("title", i.getTitle());
        m.put("description", i.getDescription());
        m.put("category", i.getCategory());
        m.put("status", i.getStatus());
        m.put("votes", i.getVotes());
        m.put("image", i.getImage());
        m.put("locationLat", i.getLocationLat());
        m.put("locationLong", i.getLocationLong());
        m.put("address", i.getAddress());
        m.put("created_at", i.getCreatedAt());
        m.put("userVoted", userId != null && voteRepo.existsByIssueIdAndUserId(i.getId(), userId));
        return m;
    }

    @GetMapping
    public List<Map<String, Object>> getAll(
            @RequestParam(required = false) String category_id,
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) Integer limit) {

        List<Issue> issues = issueRepo.findAllByOrderByVotesDesc();

        if (category_id != null)
            issues = issues.stream().filter(i -> i.getCategory().equalsIgnoreCase(category_id)).collect(Collectors.toList());

        if (userId != null)
            issues = issues.stream().filter(i -> userId.equals(i.getUserId())).collect(Collectors.toList());

        if (limit != null && issues.size() > limit)
            issues = issues.subList(0, limit);

        final String uid = userId;
        return issues.stream().map(i -> toMap(i, uid)).collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable String id, @RequestParam(required = false) String userId) {
        return issueRepo.findById(id)
            .map(i -> ResponseEntity.ok(toMap(i, userId)))
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        Issue issue = new Issue();
        issue.setTitle((String) body.get("title"));
        issue.setDescription((String) body.get("description"));
        issue.setCategory((String) body.get("categoryId"));
        issue.setAddress((String) body.get("address"));
        issue.setUserId((String) body.get("userId"));
        if (body.get("locationLat") != null)
            issue.setLocationLat(((Number) body.get("locationLat")).doubleValue());
        if (body.get("locationLong") != null)
            issue.setLocationLong(((Number) body.get("locationLong")).doubleValue());
        if (body.get("imageBase64") != null)
            issue.setImage((String) body.get("imageBase64"));

        Issue saved = issueRepo.save(issue);
        return ResponseEntity.ok(Map.of("success", true, "message", "Issue reported", "issue", toMap(saved, null)));
    }

    @PostMapping("/{id}/vote")
    @Transactional
    public ResponseEntity<?> vote(@PathVariable String id, @RequestBody Map<String, String> body) {
        String userId = body.get("userId");
        Optional<Issue> opt = issueRepo.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Issue issue = opt.get();
        boolean alreadyVoted = voteRepo.existsByIssueIdAndUserId(id, userId);

        if (alreadyVoted) {
            voteRepo.deleteByIssueIdAndUserId(id, userId);
            issue.setVotes(issue.getVotes() - 1);
        } else {
            Vote vote = Vote.builder().issueId(id).userId(userId).build();
            voteRepo.save(vote);
            issue.setVotes(issue.getVotes() + 1);
        }
        issueRepo.save(issue);

        return ResponseEntity.ok(Map.of("success", true, "voted", !alreadyVoted, "message", alreadyVoted ? "Vote removed" : "Voted"));
    }

    @GetMapping("/{id}/comments")
    public List<Map<String, Object>> getComments(@PathVariable String id) {
        return commentRepo.findByIssueId(id).stream().map(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("issueId", c.getIssueId());
            m.put("message", c.getMessage());
            m.put("userId", c.getUserId());
            m.put("created_at", c.getCreatedAt() != null ? c.getCreatedAt().toString() : null);
            return m;
        }).collect(Collectors.toList());
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<?> addComment(@PathVariable String id, @RequestBody Map<String, String> body) {
        String userId = body.get("userId");
        String message = body.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Message is required"));
        }

        Comment comment = new Comment();
        comment.setIssueId(id);
        comment.setUserId(userId);
        comment.setMessage(message.trim());
        Comment saved = commentRepo.save(comment);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", saved.getId());
        m.put("issueId", saved.getIssueId());
        m.put("message", saved.getMessage());
        m.put("userId", saved.getUserId());
        m.put("created_at", saved.getCreatedAt() != null ? saved.getCreatedAt().toString() : null);

        return ResponseEntity.ok(Map.of("success", true, "message", "Comment added", "comment", m));
    }
}
