package com.civic.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "feedback")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complaint_id", nullable = false, unique = true)
    private Complaint complaint;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "citizen_id", nullable = false)
    private User citizen;

    // 1 to 5 star rating
    @Column(nullable = false)
    private Integer rating;

    @Column(length = 1000)
    private String comment;

    // true = citizen is satisfied, false = wants to reopen
    @Column(name = "is_satisfied")
    @Builder.Default
    private boolean satisfied = true;

    @Column(name = "reopen_requested")
    @Builder.Default
    private boolean reopenRequested = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
