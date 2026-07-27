package com.civic.dto.response;

import com.civic.enums.ComplaintStatus;
import com.civic.enums.Priority;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ComplaintResponse {
    private String id;
    private String title;
    private String description;
    private String citizenId;
    private String citizenName;
    private Double locationLat;
    private Double locationLng;
    private String address;
    private String wardName;
    private String aiCategory;
    private Double aiConfidence;
    private String finalCategory;
    private String departmentName;
    private String assignedOfficerId;
    private String assignedOfficerName;
    private String assignedOfficerRank;
    private ComplaintStatus status;
    private Priority priority;
    private int escalationLevel;
    private LocalDateTime escalatedAt;
    private LocalDateTime resolutionDeadline;
    private LocalDateTime resolvedAt;
    private String rejectionReason;
    private String resolutionNote;
    private List<String> imageUrls;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<StatusHistoryResponse> statusHistory;
    private List<EscalationResponse> escalationHistory;
}