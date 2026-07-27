package com.civic.controller;

import com.civic.dto.request.ComplaintRequest;
import com.civic.dto.response.ComplaintResponse;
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
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    @PostMapping
    public ResponseEntity<?> submitComplaint(
            @Valid @RequestBody ComplaintRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        ComplaintResponse response = complaintService.submitComplaint(userDetails.getUsername(), request);
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Complaint submitted successfully",
            "complaint", response
        ));
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyComplaints(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<ComplaintResponse> complaints = complaintService.getCitizenComplaints(
                userDetails.getUsername(), PageRequest.of(page, size));

        return ResponseEntity.ok(Map.of(
            "success", true,
            "complaints", complaints.getContent(),
            "totalPages", complaints.getTotalPages(),
            "totalElements", complaints.getTotalElements(),
            "currentPage", complaints.getNumber()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getComplaint(@PathVariable String id) {
        ComplaintResponse response = complaintService.getComplaintById(id);
        return ResponseEntity.ok(Map.of(
            "success", true,
            "complaint", response
        ));
    }
}