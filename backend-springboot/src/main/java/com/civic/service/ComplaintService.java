package com.civic.service;

import com.civic.dto.request.ComplaintRequest;
import com.civic.dto.response.ComplaintResponse;
import com.civic.dto.response.EscalationResponse;
import com.civic.dto.response.StatusHistoryResponse;
import com.civic.enums.ComplaintStatus;
import com.civic.enums.NotificationType;
import com.civic.enums.Priority;
import com.civic.exception.ResourceNotFoundException;
import com.civic.model.*;
import com.civic.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;
    private final CategoryRepository categoryRepository;
    private final DepartmentRepository departmentRepository;
    private final ComplaintImageRepository complaintImageRepository;
    private final ComplaintStatusHistoryRepository statusHistoryRepository;
    private final EscalationHistoryRepository escalationHistoryRepository;
    private final AIService aiService;
    private final FileUploadService fileUploadService;
    private final NotificationService notificationService;

    @Transactional
    public ComplaintResponse submitComplaint(String citizenId, ComplaintRequest request) {
        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new ResourceNotFoundException("User", citizenId));

        // AI Classification
        Map<String, Object> aiResult = aiService.classifyIssue(request.getTitle(), request.getDescription());
        String aiCategory = (String) aiResult.get("aiLabel");
        Double aiConfidence = (Double) aiResult.get("confidence");
        Category category = (Category) aiResult.get("category");
        Department department = (Department) aiResult.get("department");

        // Calculate resolution deadline based on department SLA
        LocalDateTime deadline = LocalDateTime.now().plusHours(
                department != null ? department.getEscalationHours() : 48);

        // Build Complaint
        Complaint complaint = Complaint.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .citizen(citizen)
                .locationLat(request.getLocationLat())
                .locationLng(request.getLocationLng())
                .address(request.getAddress())
                .aiCategory(aiCategory)
                .aiConfidence(aiConfidence)
                .finalCategory(category != null ? category.getName() : "Other")
                .department(department)
                .status(ComplaintStatus.PENDING)
                .priority(Priority.MEDIUM)
                .escalationLevel(0)
                .resolutionDeadline(deadline)
                .build();

        complaint = complaintRepository.save(complaint);

        // Save image if provided
        if (request.getImageBase64() != null && !request.getImageBase64().isEmpty()) {
            String imageUrl = fileUploadService.saveBase64Image(request.getImageBase64());
            ComplaintImage image = ComplaintImage.builder()
                    .complaint(complaint)
                    .imageUrl(imageUrl)
                    .imageType("BEFORE")
                    .uploadedBy(citizenId)
                    .build();
            complaintImageRepository.save(image);
        }

        // Save status history
        saveStatusHistory(complaint, null, ComplaintStatus.PENDING, "Complaint submitted");

        // Auto-assign to department officer if department exists
        if (department != null) {
            autoAssignToOfficer(complaint, department);
        }

        // Notify citizen
        notificationService.sendPushNotification(citizen,
                "Complaint Submitted",
                "Your complaint \"" + complaint.getTitle() + "\" has been submitted successfully.",
                NotificationType.COMPLAINT_SUBMITTED,
                complaint);

        return toResponse(complaint);
    }

    private void autoAssignToOfficer(Complaint complaint, Department department) {
        // Find an available officer in this department
        List<Officer> officers = officerRepository.findByDepartmentIdAndActiveTrue(department.getId());
        if (!officers.isEmpty()) {
            // Simple round-robin: assign to officer with fewest active complaints
            Officer selectedOfficer = officers.stream()
                    .min((o1, o2) -> {
                        long c1 = complaintRepository.countByAssignedOfficerIdAndStatus(o1.getId(), ComplaintStatus.ASSIGNED)
                                + complaintRepository.countByAssignedOfficerIdAndStatus(o1.getId(), ComplaintStatus.IN_PROGRESS);
                        long c2 = complaintRepository.countByAssignedOfficerIdAndStatus(o2.getId(), ComplaintStatus.ASSIGNED)
                                + complaintRepository.countByAssignedOfficerIdAndStatus(o2.getId(), ComplaintStatus.IN_PROGRESS);
                        return Long.compare(c1, c2);
                    })
                    .orElse(officers.get(0));

            complaint.setAssignedOfficer(selectedOfficer);
            complaint.setStatus(ComplaintStatus.ASSIGNED);
            complaintRepository.save(complaint);

            saveStatusHistory(complaint, ComplaintStatus.PENDING, ComplaintStatus.ASSIGNED,
                    "Auto-assigned to " + selectedOfficer.getUser().getName());

            // Notify officer
            notificationService.sendPushNotification(selectedOfficer.getUser(),
                    "New Complaint Assigned",
                    "Complaint \"" + complaint.getTitle() + "\" has been assigned to you.",
                    NotificationType.NEW_COMPLAINT_FOR_OFFICER,
                    complaint);
        }
    }

    public Page<ComplaintResponse> getCitizenComplaints(String citizenId, Pageable pageable) {
        return complaintRepository.findByCitizenId(citizenId, pageable)
                .map(this::toResponse);
    }

    public ComplaintResponse getComplaintById(String complaintId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint", complaintId));
        return toResponse(complaint);
    }

    public Page<ComplaintResponse> getOfficerComplaints(String officerId, Pageable pageable) {
        return complaintRepository.findByAssignedOfficerId(officerId, pageable)
                .map(this::toResponse);
    }

    @Transactional
    public ComplaintResponse updateComplaintStatus(String complaintId, String officerId,
                                                    ComplaintStatus newStatus, String remarks,
                                                    String resolutionNote, String afterImageBase64) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint", complaintId));

        Officer officer = officerRepository.findById(officerId)
                .orElseThrow(() -> new ResourceNotFoundException("Officer", officerId));

        ComplaintStatus oldStatus = complaint.getStatus();

        // Validate status transition
        validateStatusTransition(oldStatus, newStatus);

        complaint.setStatus(newStatus);

        if (newStatus == ComplaintStatus.RESOLVED) {
            complaint.setResolvedAt(LocalDateTime.now());
            if (resolutionNote != null) complaint.setResolutionNote(resolutionNote);

            // Save after-image if provided
            if (afterImageBase64 != null && !afterImageBase64.isEmpty()) {
                String imageUrl = fileUploadService.saveBase64Image(afterImageBase64);
                ComplaintImage image = ComplaintImage.builder()
                        .complaint(complaint)
                        .imageUrl(imageUrl)
                        .imageType("AFTER")
                        .uploadedBy(officerId)
                        .build();
                complaintImageRepository.save(image);
            }

            // Notify citizen
            notificationService.sendPushNotification(complaint.getCitizen(),
                    "Complaint Resolved",
                    "Your complaint \"" + complaint.getTitle() + "\" has been marked as resolved.",
                    NotificationType.COMPLAINT_RESOLVED,
                    complaint);
        }

        if (newStatus == ComplaintStatus.REJECTED) {
            if (remarks != null) complaint.setRejectionReason(remarks);
        }

        complaint = complaintRepository.save(complaint);
        saveStatusHistory(complaint, oldStatus, newStatus, remarks);

        return toResponse(complaint);
    }

    public Map<String, Object> getOfficerDashboard(String officerId) {
        long assigned = complaintRepository.countByAssignedOfficerIdAndStatus(officerId, ComplaintStatus.ASSIGNED);
        long inProgress = complaintRepository.countByAssignedOfficerIdAndStatus(officerId, ComplaintStatus.IN_PROGRESS);
        long resolved = complaintRepository.countByAssignedOfficerIdAndStatus(officerId, ComplaintStatus.RESOLVED);
        long total = assigned + inProgress + resolved;

        List<Complaint> todayComplaints = complaintRepository.findTodaysComplaintsByOfficer(officerId);

        return Map.of(
            "totalAssigned", assigned,
            "inProgress", inProgress,
            "resolved", resolved,
            "total", total,
            "todayCount", todayComplaints.size()
        );
    }

    private void validateStatusTransition(ComplaintStatus from, ComplaintStatus to) {
        // PENDING -> ASSIGNED, REJECTED
        // ASSIGNED -> IN_PROGRESS, REJECTED
        // IN_PROGRESS -> RESOLVED, ESCALATED
        // ESCALATED -> IN_PROGRESS (if picked up by higher officer)
        if (from == ComplaintStatus.RESOLVED || from == ComplaintStatus.CLOSED) {
            throw new IllegalArgumentException("Cannot change status of a resolved/closed complaint");
        }
    }

    private void saveStatusHistory(Complaint complaint, ComplaintStatus from, ComplaintStatus to, String remarks) {
        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaint(complaint)
                .fromStatus(from)
                .toStatus(to)
                .remarks(remarks)
                .changedBy("SYSTEM")
                .build();
        statusHistoryRepository.save(history);
    }

    public ComplaintResponse toResponse(Complaint complaint) {
        List<String> imageUrls = complaint.getImages().stream()
                .map(ComplaintImage::getImageUrl)
                .collect(Collectors.toList());

        List<StatusHistoryResponse> statusHistory = complaint.getStatusHistory().stream()
                .map(h -> StatusHistoryResponse.builder()
                        .id(h.getId())
                        .fromStatus(h.getFromStatus())
                        .toStatus(h.getToStatus())
                        .changedBy(h.getChangedBy())
                        .remarks(h.getRemarks())
                        .changedAt(h.getChangedAt())
                        .build())
                .collect(Collectors.toList());

        List<EscalationResponse> escalationHistory = complaint.getEscalationHistory().stream()
                .map(e -> EscalationResponse.builder()
                        .id(e.getId())
                        .fromOfficerName(e.getFromOfficer() != null ? e.getFromOfficer().getUser().getName() : null)
                        .toOfficerName(e.getToOfficer() != null ? e.getToOfficer().getUser().getName() : null)
                        .fromRank(e.getFromRank())
                        .toRank(e.getToRank())
                        .escalationLevel(e.getEscalationLevel())
                        .reason(e.getReason())
                        .escalatedAt(e.getEscalatedAt())
                        .build())
                .collect(Collectors.toList());

        return ComplaintResponse.builder()
                .id(complaint.getId())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .citizenId(complaint.getCitizen().getId())
                .citizenName(complaint.getCitizen().getName())
                .locationLat(complaint.getLocationLat())
                .locationLng(complaint.getLocationLng())
                .address(complaint.getAddress())
                .aiCategory(complaint.getAiCategory())
                .aiConfidence(complaint.getAiConfidence())
                .finalCategory(complaint.getFinalCategory())
                .departmentName(complaint.getDepartment() != null ? complaint.getDepartment().getName() : null)
                .assignedOfficerId(complaint.getAssignedOfficer() != null ? complaint.getAssignedOfficer().getId() : null)
                .assignedOfficerName(complaint.getAssignedOfficer() != null ? complaint.getAssignedOfficer().getUser().getName() : null)
                .assignedOfficerRank(complaint.getAssignedOfficer() != null ? complaint.getAssignedOfficer().getRank().name() : null)
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .escalationLevel(complaint.getEscalationLevel())
                .escalatedAt(complaint.getEscalatedAt())
                .resolutionDeadline(complaint.getResolutionDeadline())
                .resolvedAt(complaint.getResolvedAt())
                .rejectionReason(complaint.getRejectionReason())
                .resolutionNote(complaint.getResolutionNote())
                .imageUrls(imageUrls)
                .createdAt(complaint.getCreatedAt())
                .updatedAt(complaint.getUpdatedAt())
                .statusHistory(statusHistory)
                .escalationHistory(escalationHistory)
                .build();
    }
}