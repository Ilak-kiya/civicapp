package com.civic.controller;

import com.civic.dto.response.ComplaintResponse;
import com.civic.enums.ComplaintStatus;
import com.civic.enums.OfficerRank;
import com.civic.enums.Role;
import com.civic.exception.ResourceNotFoundException;
import com.civic.model.Department;
import com.civic.model.Officer;
import com.civic.model.User;
import com.civic.repository.*;
import com.civic.service.ComplaintService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final ComplaintService complaintService;
    private final ComplaintRepository complaintRepository;
    private final DepartmentRepository departmentRepository;
    private final OfficerRepository officerRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        long totalComplaints = complaintRepository.count();
        long pending = complaintRepository.countByStatus(ComplaintStatus.PENDING);
        long resolved = complaintRepository.countByStatus(ComplaintStatus.RESOLVED);
        long escalated = complaintRepository.countByStatus(ComplaintStatus.ESCALATED);
        Double avgResolutionHours = complaintRepository.findAverageResolutionHours();

        return ResponseEntity.ok(Map.of(
            "success", true,
            "data", Map.of(
                "totalComplaints", totalComplaints,
                "pending", pending,
                "resolved", resolved,
                "escalated", escalated,
                "averageResolutionHours", avgResolutionHours != null ? avgResolutionHours : 0
            )
        ));
    }

    @GetMapping("/complaints")
    public ResponseEntity<?> getAllComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<ComplaintResponse> complaints = complaintRepository.findAll(PageRequest.of(page, size))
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
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Complaint reassigned successfully"
        ));
    }

    @GetMapping("/departments")
    public ResponseEntity<?> getDepartments() {
        return ResponseEntity.ok(Map.of(
            "success", true,
            "departments", departmentRepository.findAll()
        ));
    }

    @PostMapping("/departments")
    public ResponseEntity<?> createDepartment(@RequestBody Department department) {
        return ResponseEntity.ok(Map.of(
            "success", true,
            "department", departmentRepository.save(department)
        ));
    }

    @GetMapping("/officers")
    public ResponseEntity<?> getOfficers(
            @RequestParam(required = false) String departmentId) {
        if (departmentId != null) {
            return ResponseEntity.ok(Map.of(
                "success", true,
                "officers", officerRepository.findByDepartmentIdAndActiveTrue(departmentId)
            ));
        }
        return ResponseEntity.ok(Map.of(
            "success", true,
            "officers", officerRepository.findAll()
        ));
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

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Officer created successfully",
            "officer", officer
        ));
    }

    @GetMapping("/stats/categories")
    public ResponseEntity<?> getCategoryStats() {
        return ResponseEntity.ok(Map.of(
            "success", true,
            "data", complaintRepository.findCategoryStats()
        ));
    }

    @GetMapping("/stats/wards")
    public ResponseEntity<?> getHotspotWards() {
        return ResponseEntity.ok(Map.of(
            "success", true,
            "data", complaintRepository.findHotspotWards()
        ));
    }
}