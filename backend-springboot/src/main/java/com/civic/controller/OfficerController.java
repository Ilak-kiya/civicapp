package com.civic.controller;

import com.civic.dto.request.StatusUpdateRequest;
import com.civic.dto.response.ComplaintResponse;
import com.civic.enums.ComplaintStatus;
import com.civic.exception.ResourceNotFoundException;
import com.civic.model.Officer;
import com.civic.repository.OfficerRepository;
import com.civic.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/officer")
@RequiredArgsConstructor
public class OfficerController {

    private final ComplaintService complaintService;
    private final OfficerRepository officerRepository;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(@AuthenticationPrincipal UserDetails userDetails) {
        Officer officer = officerRepository.findByUserId(userDetails.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("Officer profile not found"));

        Map<String, Object> stats = complaintService.getOfficerDashboard(officer.getId());
        return ResponseEntity.ok(Map.of("success", true, "data", stats));
    }

    @GetMapping("/complaints")
    public ResponseEntity<?> getAssignedComplaints(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Officer officer = officerRepository.findByUserId(userDetails.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("Officer profile not found"));

        Page<ComplaintResponse> complaints = complaintService.getOfficerComplaints(
                officer.getId(), PageRequest.of(page, size));

        return ResponseEntity.ok(Map.of(
            "success", true,
            "complaints", complaints.getContent(),
            "totalPages", complaints.getTotalPages(),
            "totalElements", complaints.getTotalElements()
        ));
    }

    @PatchMapping("/complaints/{complaintId}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable String complaintId,
            @Valid @RequestBody StatusUpdateRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Officer officer = officerRepository.findByUserId(userDetails.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("Officer profile not found"));

        ComplaintResponse response = complaintService.updateComplaintStatus(
                complaintId, officer.getId(),
                request.getStatus(), request.getRemarks(),
                request.getResolutionNote(), request.getAfterImageBase64());

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Complaint status updated to " + request.getStatus(),
            "complaint", response
        ));
    }
}