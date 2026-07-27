package com.civic.service;

import com.civic.enums.ComplaintStatus;
import com.civic.dto.OfficerWorkload;
import com.civic.enums.NotificationType;
import com.civic.enums.OfficerRank;
import com.civic.model.*;
import com.civic.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EscalationService {

    private final ComplaintRepository complaintRepository;
    private final OfficerRepository officerRepository;
    private final EscalationHistoryRepository escalationHistoryRepository;
    private final ComplaintStatusHistoryRepository statusHistoryRepository;
    private final NotificationService notificationService;

    private static final OfficerRank[] ESCALATION_LADDER = {
        OfficerRank.JUNIOR_ENGINEER,
        OfficerRank.ASSISTANT_ENGINEER,
        OfficerRank.ASSISTANT_COMMISSIONER,
        OfficerRank.COMMISSIONER
    };

    /**
     * Checks all active complaints for SLA breaches and escalates them.
     * Called by the scheduled task.
     */
    @Transactional
    public void checkAndEscalateOverdueComplaints() {
        List<ComplaintStatus> resolvedStatuses = List.of(
                ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED, ComplaintStatus.REJECTED);

        List<Complaint> overdueComplaints = complaintRepository.findOverdueComplaints(
                resolvedStatuses, LocalDateTime.now());

        log.info("Found {} overdue complaints for escalation", overdueComplaints.size());

        for (Complaint complaint : overdueComplaints) {
            try {
                escalateComplaint(complaint);
            } catch (Exception e) {
                log.error("Failed to escalate complaint {}: {}", complaint.getId(), e.getMessage());
            }
        }
    }

    @Transactional
    public void escalateComplaint(Complaint complaint) {
        int currentLevel = complaint.getEscalationLevel();
        int nextLevel = currentLevel + 1;

        if (nextLevel >= ESCALATION_LADDER.length) {
            log.info("Complaint {} already at max escalation level (Commissioner)", complaint.getId());
            return;
        }

        OfficerRank currentRank = ESCALATION_LADDER[currentLevel];
        OfficerRank nextRank = ESCALATION_LADDER[nextLevel];

        // Find the current assigned officer (if any)
        Officer fromOfficer = complaint.getAssignedOfficer();

        // Find an officer at the next rank in the same department
        Department department = complaint.getDepartment();
        String departmentId = (department != null) ? department.getId() : null;

        // Find officers at the next rank with the lowest workload in a single query
        List<OfficerWorkload> potentialOfficers = officerRepository.findOfficerWorkload(nextRank, departmentId);

        if (potentialOfficers.isEmpty()) {
            log.warn("No officer found at rank {} for escalation of complaint {}",
                    nextRank, complaint.getId());
            return;
        }

        // The query already sorts by workload, so the first one is the best choice.
        Officer toOfficer = potentialOfficers.get(0).getOfficer();

        // Update complaint
        complaint.setAssignedOfficer(toOfficer);
        complaint.setEscalationLevel(nextLevel);
        complaint.setEscalatedAt(LocalDateTime.now());
        complaint.setStatus(ComplaintStatus.ESCALATED);
        complaintRepository.save(complaint);

        // Save escalation history
        EscalationHistory history = EscalationHistory.builder()
                .complaint(complaint)
                .fromOfficer(fromOfficer)
                .toOfficer(toOfficer)
                .fromRank(currentRank)
                .toRank(nextRank)
                .escalationLevel(nextLevel)
                .reason("SLA breach - auto escalated from " + currentRank + " to " + nextRank)
                .build();
        escalationHistoryRepository.save(history);

        // Save status history
        ComplaintStatusHistory statusHistory = ComplaintStatusHistory.builder()
                .complaint(complaint)
                .fromStatus(ComplaintStatus.IN_PROGRESS)
                .toStatus(ComplaintStatus.ESCALATED)
                .remarks("Auto-escalated from " + currentRank + " to " + nextRank + " (SLA breach)")
                .changedBy("SYSTEM")
                .build();
        statusHistoryRepository.save(statusHistory);

        // Notify the new officer
        notificationService.sendPushNotification(toOfficer.getUser(),
                "Complaint Escalated to You",
                "Complaint \"" + complaint.getTitle() + "\" has been escalated to your level (" + nextRank + ").",
                NotificationType.COMPLAINT_ESCALATED,
                complaint);

        // Notify the citizen
        notificationService.sendPushNotification(complaint.getCitizen(),
                "Complaint Escalated",
                "Your complaint \"" + complaint.getTitle() + "\" has been escalated to " + nextRank + " for faster resolution.",
                NotificationType.COMPLAINT_ESCALATED,
                complaint);

        log.info("Escalated complaint {} from {} to {} (level {})",
                complaint.getId(), currentRank, nextRank, nextLevel);
    }
}