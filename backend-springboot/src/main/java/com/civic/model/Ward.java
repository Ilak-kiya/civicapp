package com.civic.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "wards")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ward {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(name = "ward_number")
    private Integer wardNumber;

    @Column(name = "corporation_name")
    private String corporationName;

    // Bounding box for GPS-based ward identification
    @Column(name = "lat_min")
    private Double latMin;

    @Column(name = "lat_max")
    private Double latMax;

    @Column(name = "lng_min")
    private Double lngMin;

    @Column(name = "lng_max")
    private Double lngMax;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zone_id", nullable = false)
    private Zone zone;
}
