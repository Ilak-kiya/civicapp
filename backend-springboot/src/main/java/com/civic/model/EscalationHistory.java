package com.civic.model;

import com.civic.enums.OfficerRank;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "escalation_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EscalationHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complaint_id", nullable = false)
    private Complaint complaint;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "from_officer_id")
    private Officer fromOfficer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "to_officer_id")
    private Officer toOfficer;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_rank")
    private OfficerRank fromRank;

    @Enumerated(EnumType.STRING)
    @Column(name = "to_rank")
    private OfficerRank toRank;

    @Column(name = "escalation_level")
    private Integer escalationLevel;

    @Column(name = "reason", length = 500)
    @Builder.Default
    private String reason = "SLA breach - auto escalated";

    @CreationTimestamp
    @Column(name = "escalated_at", updatable = false)
    private LocalDateTime escalatedAt;
}
