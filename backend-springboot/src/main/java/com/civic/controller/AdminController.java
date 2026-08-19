package com.civic.controller;

import com.civic.dto.response.ComplaintResponse;
import com.civic.enums.ComplaintStatus;
import com.civic.enums.OfficerRank;
import com.civic.enums.Role;
import com.civic.exception.ResourceNotFoundException;
import com.civic.model.Department;
import com.civic.model.Issue;
import com.civic.model.Officer;
import com.civic.model.User;
import com.civic.repository.*;
import com.civic.service.ComplaintService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final ComplaintService complaintService;
    private final ComplaintRepository complaintRepository;
    private final DepartmentRepository departmentRepository;
    private final OfficerRepository officerRepository;
    private final UserRepository userRepository;
    private final IssueRepository issueRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.base-url:}")
    private String baseUrl;

    // ── Dashboard ────────────────────────────────────────────────────────────

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        long totalComplaints = complaintRepository.count();
        long pending = complaintRepository.countByStatus(ComplaintStatus.PENDING);
        long resolved = complaintRepository.countByStatus(ComplaintStatus.RESOLVED);
        long escalated = complaintRepository.countByStatus(ComplaintStatus.ESCALATED);
        Double avgResolutionHours = complaintRepository.findAverageResolutionHours();

        long totalIssues = issueRepository.count();
        long pendingIssues = issueRepository.countByStatus("pending");
        long inProgressIssues = issueRepository.countByStatus("in_progress");
        long resolvedIssues = issueRepository.countByStatus("resolved");

        long totalCitizens = userRepository.findByRole(Role.CITIZEN, PageRequest.of(0, 1)).getTotalElements();
        long totalOfficers = officerRepository.count();

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalComplaints", totalComplaints);
        data.put("pending", pending);
        data.put("resolved", resolved);
        data.put("escalated", escalated);
        data.put("averageResolutionHours", avgResolutionHours != null ? avgResolutionHours : 0);
        data.put("totalIssues", totalIssues);
        data.put("pendingIssues", pendingIssues);
        data.put("inProgressIssues", inProgressIssues);
        data.put("resolvedIssues", resolvedIssues);
        data.put("totalCitizens", totalCitizens);
        data.put("totalOfficers", totalOfficers);
        return ResponseEntity.ok(Map.of("success", true, "data", data));
    }

    // ── Complaints (Complaint entity) ────────────────────────────────────────

    @GetMapping("/complaints")
    public ResponseEntity<?> getAllComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<ComplaintResponse> complaints = complaintRepository
                .findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(complaintService::toResponse);

        return ResponseEntity.ok(Map.of(
            "success", true,
            "complaints", complaints.getContent(),
            "totalPages", complaints.getTotalPages(),
            "totalElements", complaints.getTotalElements()
        ));
    }

    @PostMapping("/complaints/{complaintId}/assign")
    public ResponseEntity<?> assignComplaint(
            @PathVariable String complaintId,
            @RequestBody Map<String, String> body) {

        var complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint", complaintId));

        if (body.containsKey("officerId")) {
            Officer officer = officerRepository.findById(body.get("officerId"))
                    .orElseThrow(() -> new ResourceNotFoundException("Officer", body.get("officerId")));
            complaint.setAssignedOfficer(officer);
        }
        if (body.containsKey("departmentId")) {
            Department dept = departmentRepository.findById(body.get("departmentId"))
                    .orElseThrow(() -> new ResourceNotFoundException("Department", body.get("departmentId")));
            complaint.setDepartment(dept);
        }
        if (body.containsKey("status")) {
            complaint.setStatus(ComplaintStatus.valueOf(body.get("status")));
        }
        complaintRepository.save(complaint);

        return ResponseEntity.ok(Map.of("success", true, "message", "Complaint updated successfully"));
    }

    // ── Issues (Issue entity) ────────────────────────────────────────────────

    @GetMapping("/issues")
    public ResponseEntity<?> getAllIssues(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category) {

        List<Issue> all = issueRepository.findAllByOrderByVotesDesc();

        if (status != null && !status.isEmpty())
            all = all.stream().filter(i -> status.equalsIgnoreCase(i.getStatus())).collect(Collectors.toList());
        if (category != null && !category.isEmpty())
            all = all.stream().filter(i -> category.equalsIgnoreCase(i.getCategory())).collect(Collectors.toList());

        int total = all.size();
        int from = page * size;
        int to = Math.min(from + size, total);
        List<Issue> paged = from >= total ? List.of() : all.subList(from, to);

        List<Map<String, Object>> result = paged.stream().map(i -> issueToMap(i)).collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
            "success", true,
            "issues", result,
            "totalElements", total,
            "totalPages", (int) Math.ceil((double) total / size)
        ));
    }

    @GetMapping("/issues/{id}")
    public ResponseEntity<?> getIssue(@PathVariable String id) {
        return issueRepository.findById(id)
                .map(i -> ResponseEntity.ok(Map.of("success", true, "issue", issueToMap(i))))
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/issues/{id}/status")
    public ResponseEntity<?> updateIssueStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {

        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", id));
        if (body.containsKey("status")) {
            issue.setStatus(body.get("status"));
            issueRepository.save(issue);
        }
        return ResponseEntity.ok(Map.of("success", true, "issue", issueToMap(issue)));
    }

    private Map<String, Object> issueToMap(Issue i) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", i.getId());
        m.put("title", i.getTitle());
        m.put("description", i.getDescription());
        m.put("category", i.getCategory());
        m.put("status", i.getStatus());
        m.put("votes", i.getVotes());
        m.put("address", i.getAddress());
        m.put("locationLat", i.getLocationLat());
        m.put("locationLong", i.getLocationLong());
        m.put("userId", i.getUserId());
        m.put("createdAt", i.getCreatedAt());
        String imageUrl = (i.getImage() != null && !i.getImage().isEmpty())
                ? baseUrl + "/uploads/" + i.getImage() : null;
        m.put("image", imageUrl);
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

    // ── Departments ──────────────────────────────────────────────────────────

    @GetMapping("/departments")
    public ResponseEntity<?> getDepartments() {
        return ResponseEntity.ok(Map.of("success", true, "departments", departmentRepository.findAll()));
    }

    @PostMapping("/departments")
    public ResponseEntity<?> createDepartment(@RequestBody Department department) {
        return ResponseEntity.ok(Map.of("success", true, "department", departmentRepository.save(department)));
    }

    // ── Officers ─────────────────────────────────────────────────────────────

    @GetMapping("/officers")
    public ResponseEntity<?> getOfficers(@RequestParam(required = false) String departmentId) {
        List<Officer> officers = departmentId != null
                ? officerRepository.findByDepartmentIdAndActiveTrue(departmentId)
                : officerRepository.findAll();

        List<Map<String, Object>> result = officers.stream().map(o -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", o.getId());
            m.put("employeeId", o.getEmployeeId());
            m.put("rank", o.getRank());
            m.put("active", o.isActive());
            m.put("createdAt", o.getCreatedAt());
            m.put("name", o.getUser() != null ? o.getUser().getName() : null);
            m.put("email", o.getUser() != null ? o.getUser().getEmail() : null);
            m.put("phone", o.getUser() != null ? o.getUser().getPhone() : null);
            m.put("departmentId", o.getDepartment() != null ? o.getDepartment().getId() : null);
            m.put("departmentName", o.getDepartment() != null ? o.getDepartment().getName() : null);
            m.put("wardName", o.getWard() != null ? o.getWard().getName() : null);
            m.put("zoneName", o.getZone() != null ? o.getZone().getName() : null);
            return m;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(Map.of("success", true, "officers", result));
    }

    @PostMapping("/officers")
    public ResponseEntity<?> createOfficer(@RequestBody Map<String, Object> body) {
        User user = User.builder()
                .name((String) body.get("name"))
                .email((String) body.get("email"))
                .password(passwordEncoder.encode((String) body.get("password")))
                .role(Role.OFFICER)
                .phone((String) body.getOrDefault("phone", ""))
                .active(true)
                .build();
        user = userRepository.save(user);

        Department department = departmentRepository.findById((String) body.get("departmentId"))
                .orElseThrow(() -> new ResourceNotFoundException("Department", (String) body.get("departmentId")));

        Officer officer = Officer.builder()
                .user(user)
                .department(department)
                .rank(OfficerRank.valueOf((String) body.get("rank")))
                .employeeId((String) body.get("employeeId"))
                .active(true)
                .build();
        officer = officerRepository.save(officer);

        return ResponseEntity.ok(Map.of("success", true, "message", "Officer created successfully", "officerId", officer.getId()));
    }

    @PatchMapping("/officers/{id}")
    public ResponseEntity<?> updateOfficer(@PathVariable String id, @RequestBody Map<String, Object> body) {
        Officer officer = officerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Officer", id));

        if (body.containsKey("active")) officer.setActive((Boolean) body.get("active"));
        if (body.containsKey("rank")) officer.setRank(OfficerRank.valueOf((String) body.get("rank")));
        if (body.containsKey("departmentId")) {
            Department dept = departmentRepository.findById((String) body.get("departmentId"))
                    .orElseThrow(() -> new ResourceNotFoundException("Department", (String) body.get("departmentId")));
            officer.setDepartment(dept);
        }
        officerRepository.save(officer);
        return ResponseEntity.ok(Map.of("success", true, "message", "Officer updated"));
    }

    // ── Citizens ─────────────────────────────────────────────────────────────

    @GetMapping("/users")
    public ResponseEntity<?> getCitizens(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<User> users = userRepository.findByRole(Role.CITIZEN, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));

        List<Map<String, Object>> result = users.getContent().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("name", u.getName());
            m.put("email", u.getEmail());
            m.put("phone", u.getPhone());
            m.put("active", u.isActive());
            m.put("createdAt", u.getCreatedAt());
            m.put("issueCount", issueRepository.countByUserId(u.getId()));
            return m;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
            "success", true,
            "users", result,
            "totalElements", users.getTotalElements(),
            "totalPages", users.getTotalPages()
        ));
    }

    @PatchMapping("/users/{id}")
    public ResponseEntity<?> updateUser(@PathVariable String id, @RequestBody Map<String, Object> body) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
        if (body.containsKey("active")) user.setActive((Boolean) body.get("active"));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("success", true, "message", "User updated"));
    }

    // ── Analytics ────────────────────────────────────────────────────────────

    @GetMapping("/stats/categories")
    public ResponseEntity<?> getCategoryStats() {
        return ResponseEntity.ok(Map.of("success", true, "data", complaintRepository.findCategoryStats()));
    }

    @GetMapping("/stats/wards")
    public ResponseEntity<?> getHotspotWards() {
        return ResponseEntity.ok(Map.of("success", true, "data", complaintRepository.findHotspotWards()));
    }

    @GetMapping("/stats/issues")
    public ResponseEntity<?> getIssueStats() {
        List<Object[]> byStatus = issueRepository.countGroupByStatus();
        List<Object[]> byCategory = issueRepository.countGroupByCategory();
        List<Object[]> byDate = issueRepository.countGroupByDate();

        List<Map<String, Object>> statusData = byStatus.stream().map(r ->
                Map.of("status", r[0], "count", r[1])).collect(Collectors.toList());
        List<Map<String, Object>> categoryData = byCategory.stream().map(r ->
                Map.of("category", r[0], "count", r[1])).collect(Collectors.toList());
        List<Map<String, Object>> dateData = byDate.stream().map(r ->
                Map.of("date", r[0] != null ? r[0].toString() : "", "count", r[1])).collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
            "success", true,
            "byStatus", statusData,
            "byCategory", categoryData,
            "byDate", dateData
        ));
    }
}
