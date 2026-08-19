package com.civic.controller;

import com.civic.model.Comment;
import com.civic.model.Issue;
import com.civic.model.User;
import com.civic.model.Vote;
import com.civic.repository.CommentRepository;
import com.civic.repository.IssueRepository;
import com.civic.repository.UserRepository;
import com.civic.repository.VoteRepository;
import com.civic.service.AIService;
import com.civic.service.FileUploadService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/issues")
@CrossOrigin(origins = "*")
@Slf4j
public class IssueController {

    private final IssueRepository issueRepo;
    private final VoteRepository voteRepo;
    private final CommentRepository commentRepo;
    private final UserRepository userRepo;
    private final FileUploadService fileUploadService;
    private final AIService aiService;

    @Value("${app.base-url:}")
    private String baseUrl;

    public IssueController(IssueRepository issueRepo, VoteRepository voteRepo,
                           CommentRepository commentRepo, UserRepository userRepo,
                           FileUploadService fileUploadService, AIService aiService) {
        this.issueRepo = issueRepo;
        this.voteRepo = voteRepo;
        this.commentRepo = commentRepo;
        this.userRepo = userRepo;
        this.fileUploadService = fileUploadService;
        this.aiService = aiService;
    }

    /** Resolves the authenticated user's UUID from their email (JWT subject). */
    private String resolveUserId(UserDetails userDetails) {
        return userRepo.findByEmail(userDetails.getUsername())
                .map(User::getId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
    }

    private Map<String, Object> toMap(Issue i, String userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", i.getId());
        m.put("title", i.getTitle());
        m.put("description", i.getDescription());
        m.put("category", i.getCategory());
        m.put("status", i.getStatus());
        m.put("votes", i.getVotes());
        String imageUrl = null;
        if (i.getImage() != null && !i.getImage().isEmpty()) {
            imageUrl = baseUrl + "/uploads/" + i.getImage();
        }
        m.put("image", imageUrl);
        m.put("locationLat", i.getLocationLat());
        m.put("locationLong", i.getLocationLong());
        m.put("address", i.getAddress());
        m.put("created_at", i.getCreatedAt());
        m.put("userVoted", userId != null && voteRepo.existsByIssueIdAndUserId(i.getId(), userId));
        m.put("aiCategory", i.getAiCategory());
        m.put("aiConfidence", i.getAiConfidence());
        m.put("imageHash", i.getImageHash());
        m.put("authenticityStatus", i.getAuthenticityStatus());
        m.put("authenticityRisk", i.getAuthenticityRisk());
        m.put("reuseDetected", i.getReuseDetected());
        m.put("aiProcessed", i.getAiProcessed());
        m.put("imageAuthenticity", i.getImageAuthenticity());
        m.put("authenticityConfidence", i.getAuthenticityConfidence());
        m.put("detectionSource", i.getDetectionSource());
        return m;
    }

    /**
     * Lightweight pre-analysis endpoint: runs image AI + authenticity check
     * without saving anything. Used by mobile app to show instant feedback.
     */
    @PostMapping(value = "/analyze-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> analyzeImage(@RequestParam("image") MultipartFile image) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("category", "UNKNOWN");
        result.put("confidence", 0.0);
        result.put("aiCategory", "Unknown");
        result.put("aiConfidence", 0.0);
        result.put("department", "GENERAL");
        result.put("isCivicIssue", false);
        result.put("aiSource", "FALLBACK");
        result.put("detectionSource", "FALLBACK");
        result.put("imageAuthenticity", "UNKNOWN");
        result.put("authenticityConfidence", 0.0);
        result.put("authenticityStatus", "UNKNOWN");
        result.put("authenticityRisk", 0.0);
        result.put("reuseDetected", false);

        if (image == null || image.isEmpty()) {
            return ResponseEntity.ok(result);
        }

        byte[] imageBytes;
        try {
            imageBytes = image.getBytes();
            String imageBase64 = Base64.getEncoder().encodeToString(imageBytes);
            Map<String, Object> imgAi = aiService.classifyIssueImage(imageBase64);
            result.put("category", imgAi.getOrDefault("category", "UNKNOWN"));
            result.put("confidence", imgAi.getOrDefault("confidence", 0.0));
            result.put("aiCategory", imgAi.getOrDefault("category", "Unknown"));
            result.put("aiConfidence", imgAi.getOrDefault("confidence", 0.0));
            result.put("department", imgAi.getOrDefault("department", "GENERAL"));
            result.put("isCivicIssue", imgAi.getOrDefault("isCivicIssue", false));
            result.put("aiSource", imgAi.getOrDefault("aiSource", "FALLBACK"));
            result.put("detectionSource", imgAi.getOrDefault("aiSource", "FALLBACK"));
        } catch (Exception e) {
            log.warn("analyze-image: AI failed: {}", e.getMessage());
            imageBytes = new byte[0];
        }

        try {
            String hash = imageBytes.length > 0 ? fileUploadService.computeSha256(imageBytes) : null;
            if (hash != null) {
                boolean isDuplicate = issueRepo.findByImageHash(hash).isPresent();
                if (isDuplicate) {
                    result.put("reuseDetected", true);
                    result.put("authenticityStatus", "POSSIBLE_REUSED_IMAGE");
                    result.put("authenticityRisk", 0.85);
                    result.put("imageAuthenticity", "SUSPICIOUS");
                    result.put("authenticityConfidence", 0.85);
                } else {
                    result.put("authenticityStatus", "UNKNOWN");
                    result.put("authenticityRisk", 0.0);
                }
            }
        } catch (Exception e) {
            log.warn("analyze-image: authenticity check failed: {}", e.getMessage());
        }

        return ResponseEntity.ok(result);
    }

    @GetMapping
    public List<Map<String, Object>> getAll(
            @RequestParam(required = false) String category_id,
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) Integer limit) {

        List<Issue> issues = issueRepo.findAllByOrderByVotesDesc();

        if (category_id != null)
            issues = issues.stream().filter(i -> i.getCategory() != null && i.getCategory().equalsIgnoreCase(category_id)).collect(Collectors.toList());

        if (userId != null)
            issues = issues.stream().filter(i -> userId.equals(i.getUserId())).collect(Collectors.toList());

        if (limit != null && issues.size() > limit)
            issues = issues.subList(0, limit);

        final String resolvedUid = userId;
        return issues.stream().map(i -> toMap(i, resolvedUid)).collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable String id, @RequestParam(required = false) String userId) {
        return issueRepo.findById(id)
            .map(i -> ResponseEntity.ok(toMap(i, userId)))
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Issue issue = new Issue();
        issue.setTitle((String) body.get("title"));
        issue.setDescription((String) body.get("description"));
        issue.setCategory((String) body.get("categoryId"));
        issue.setAddress((String) body.get("address"));
        issue.setUserId(resolveUserId(userDetails));
        if (body.get("locationLat") != null)
            issue.setLocationLat(((Number) body.get("locationLat")).doubleValue());
        if (body.get("locationLong") != null)
            issue.setLocationLong(((Number) body.get("locationLong")).doubleValue());

        // ── Step 1: Save image and compute hash ──────────────────────────────
        String imageBase64 = (String) body.get("imageBase64");
        byte[] imageBytes = null;
        if (imageBase64 != null && !imageBase64.isBlank()) {
            try {
                String filename = fileUploadService.saveBase64Image(imageBase64);
                issue.setImage(filename);
                // Decode bytes for hash + authenticity (strip prefix)
                String raw = imageBase64.contains(",") ? imageBase64.substring(imageBase64.indexOf(",") + 1) : imageBase64;
                imageBytes = java.util.Base64.getDecoder().decode(raw);
            } catch (Exception e) {
                log.warn("Image save failed: {}", e.getMessage());
            }
        }

        Issue saved = issueRepo.save(issue);

        // ── Step 2: Image hash + duplicate detection ─────────────────────────
        try {
            if (imageBytes != null) {
                String hash = fileUploadService.computeSha256(imageBytes);
                if (hash != null) {
                    saved.setImageHash(hash);
                    final String savedId = saved.getId();
                    boolean isDuplicate = issueRepo.findByImageHash(hash)
                            .filter(existing -> !existing.getId().equals(savedId))
                            .isPresent();
                    if (isDuplicate) {
                        saved.setReuseDetected(true);
                        saved.setAuthenticityStatus("POSSIBLE_REUSED_IMAGE");
                        saved.setAuthenticityRisk(0.85);
                        saved.setImageAuthenticity("SUSPICIOUS");
                        saved.setAuthenticityConfidence(0.85);
                    } else {
                        saved.setAuthenticityStatus("UNKNOWN");
                        saved.setAuthenticityRisk(0.0);
                        saved.setImageAuthenticity("UNKNOWN");
                        saved.setAuthenticityConfidence(0.0);
                        saved.setReuseDetected(false);
                    }
                }
            } else {
                saved.setAuthenticityStatus("UNKNOWN");
                saved.setAuthenticityRisk(0.0);
                saved.setImageAuthenticity("UNKNOWN");
                saved.setAuthenticityConfidence(0.0);
                saved.setReuseDetected(false);
            }
        } catch (Exception e) {
            log.warn("Image hash/authenticity failed for issue {}: {}", saved.getId(), e.getMessage());
            saved.setAuthenticityStatus("UNKNOWN");
            saved.setAuthenticityRisk(0.0);
        }

        // ── Step 4: Image AI classification ─────────────────────────────────
        try {
            if (imageBase64 != null && !imageBase64.isBlank()) {
                Map<String, Object> imgAi = aiService.classifyIssueImage(imageBase64);
                saved.setDetectionSource((String) imgAi.getOrDefault("aiSource", "FALLBACK"));
                String imgCategory = (String) imgAi.get("category");
                Double imgConfidence = imgAi.get("confidence") instanceof Number
                        ? ((Number) imgAi.get("confidence")).doubleValue() : 0.0;
                if (imgCategory != null && !imgCategory.equals("UNKNOWN") && imgConfidence > 0.3) {
                    saved.setAiCategory(imgCategory);
                    saved.setAiConfidence(imgConfidence);
                    if (saved.getCategory() == null || saved.getCategory().isBlank()) {
                        saved.setCategory(imgCategory);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Image AI classification failed for issue {}: {}", saved.getId(), e.getMessage());
            saved.setDetectionSource("FALLBACK");
        }

        if (saved.getDetectionSource() == null) saved.setDetectionSource("FALLBACK");

        // ── Step 5: Text AI classification (existing, unchanged) ─────────────
        try {
            Map<String, Object> aiResult = aiService.classifyIssue(saved.getTitle(), saved.getDescription());
            String aiLabel = (String) aiResult.get("aiLabel");
            Double confidence = (Double) aiResult.get("confidence");
            // Only override image AI if text AI has higher confidence or image AI gave nothing
            if (aiLabel != null && (saved.getAiCategory() == null || confidence > (saved.getAiConfidence() != null ? saved.getAiConfidence() : 0.0))) {
                saved.setAiCategory(aiLabel);
                saved.setAiConfidence(confidence);
                if (saved.getCategory() == null || saved.getCategory().isBlank()) {
                    String categoryName = (String) aiResult.get("categoryName");
                    if (categoryName != null) saved.setCategory(categoryName);
                }
            }
        } catch (Exception e) {
            log.warn("Text AI classification failed for issue {}: {}", saved.getId(), e.getMessage());
        }

        saved.setAiProcessed(saved.getAiCategory() != null && saved.getAiConfidence() != null
            && saved.getAiConfidence() > 0.0);
        saved = issueRepo.save(saved);

        return ResponseEntity.ok(Map.of("success", true, "message", "Issue reported", "issue", toMap(saved, null)));
    }

    @PostMapping("/{id}/vote")
    @Transactional
    public ResponseEntity<?> vote(@PathVariable String id,
                                  @RequestBody Map<String, String> body,
                                  @AuthenticationPrincipal UserDetails userDetails) {
        String userId = resolveUserId(userDetails);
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
    public ResponseEntity<?> addComment(@PathVariable String id,
                                        @RequestBody Map<String, String> body,
                                        @AuthenticationPrincipal UserDetails userDetails) {
        String message = body.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Message is required"));
        }

        Comment comment = new Comment();
        comment.setIssueId(id);
        comment.setUserId(resolveUserId(userDetails));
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
