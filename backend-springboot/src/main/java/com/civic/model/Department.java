package com.civic.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "departments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "description")
    private String description;

    // Comma-separated AI category labels this dept handles
    // e.g. "POTHOLE,ROAD_CRACK" for Roads Department
    @Column(name = "category_labels", length = 500)
    private String categoryLabels;

    // SLA in hours before auto-escalation triggers
    @Column(name = "escalation_hours")
    @Builder.Default
    private Integer escalationHours = 48;

    @Column(name = "is_active")
    @Builder.Default
    private boolean active = true;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Officer> officers = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
