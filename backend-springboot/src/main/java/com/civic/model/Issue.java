package com.civic.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "issues")
public class Issue {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    private String title;

    @Column(length = 1000)
    private String description;

    private String category;
    private String status = "pending";
    private int votes = 0;

    @Column(name = "ai_category")
    private String aiCategory;

    @Column(name = "ai_confidence")
    private Double aiConfidence;

    @Column(name = "image_hash", length = 64)
    private String imageHash;

    @Column(name = "authenticity_status", length = 50)
    private String authenticityStatus;

    @Column(name = "authenticity_risk")
    private Double authenticityRisk;

    @Column(name = "reuse_detected")
    private Boolean reuseDetected = false;

    @Column(name = "ai_processed")
    private Boolean aiProcessed = false;

    @Column(name = "image_authenticity", length = 30)
    private String imageAuthenticity;

    @Column(name = "authenticity_confidence")
    private Double authenticityConfidence;

    @Column(name = "detection_source", length = 20)
    private String detectionSource;

    @Column(length = 500)
    private String image;

    private Double locationLat;
    private Double locationLong;
    private String address;
    private String userId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public Issue() {}

    public String getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getVotes() { return votes; }
    public void setVotes(int votes) { this.votes = votes; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public Double getLocationLat() { return locationLat; }
    public void setLocationLat(Double locationLat) { this.locationLat = locationLat; }
    public Double getLocationLong() { return locationLong; }
    public void setLocationLong(Double locationLong) { this.locationLong = locationLong; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public String getAiCategory() { return aiCategory; }
    public void setAiCategory(String aiCategory) { this.aiCategory = aiCategory; }
    public Double getAiConfidence() { return aiConfidence; }
    public void setAiConfidence(Double aiConfidence) { this.aiConfidence = aiConfidence; }
    public String getImageHash() { return imageHash; }
    public void setImageHash(String imageHash) { this.imageHash = imageHash; }
    public String getAuthenticityStatus() { return authenticityStatus; }
    public void setAuthenticityStatus(String authenticityStatus) { this.authenticityStatus = authenticityStatus; }
    public Double getAuthenticityRisk() { return authenticityRisk; }
    public void setAuthenticityRisk(Double authenticityRisk) { this.authenticityRisk = authenticityRisk; }
    public Boolean getReuseDetected() { return reuseDetected; }
    public void setReuseDetected(Boolean reuseDetected) { this.reuseDetected = reuseDetected; }
    public Boolean getAiProcessed() { return aiProcessed; }
    public void setAiProcessed(Boolean aiProcessed) { this.aiProcessed = aiProcessed; }
    public String getImageAuthenticity() { return imageAuthenticity; }
    public void setImageAuthenticity(String imageAuthenticity) { this.imageAuthenticity = imageAuthenticity; }
    public Double getAuthenticityConfidence() { return authenticityConfidence; }
    public void setAuthenticityConfidence(Double authenticityConfidence) { this.authenticityConfidence = authenticityConfidence; }
    public String getDetectionSource() { return detectionSource; }
    public void setDetectionSource(String detectionSource) { this.detectionSource = detectionSource; }
}
