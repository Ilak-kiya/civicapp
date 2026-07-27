package com.civic.repository;

import com.civic.enums.ComplaintStatus;

import com.civic.model.Complaint;
import com.civic.model.Department;

import com.civic.model.Ward;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, String> {

    Page<Complaint> findByCitizenId(String citizenId, Pageable pageable);

    Page<Complaint> findByAssignedOfficerId(String officerId, Pageable pageable);

    Page<Complaint> findByStatus(ComplaintStatus status, Pageable pageable);

    Page<Complaint> findByDepartmentAndStatus(Department department, ComplaintStatus status, Pageable pageable);

    List<Complaint> findByAssignedOfficerIdAndStatus(String officerId, ComplaintStatus status);

    List<Complaint> findByStatusAndResolutionDeadlineBefore(ComplaintStatus status, LocalDateTime deadline);

    long countByCitizenId(String citizenId);

    long countByCitizenIdAndStatus(String citizenId, ComplaintStatus status);

    long countByAssignedOfficerIdAndStatus(String officerId, ComplaintStatus status);

    long countByStatus(ComplaintStatus status);

    long countByDepartment(Department department);

    @Query("SELECT c FROM Complaint c WHERE c.status NOT IN :resolvedStatuses " +
           "AND c.resolutionDeadline < :now AND c.escalationLevel < 3")
    List<Complaint> findOverdueComplaints(
            @Param("resolvedStatuses") List<ComplaintStatus> resolvedStatuses,
            @Param("now") LocalDateTime now);

    @Query("SELECT c FROM Complaint c WHERE c.ward = :ward " +
           "AND c.createdAt >= :since ORDER BY c.createdAt DESC")
    List<Complaint> findByWardSince(@Param("ward") Ward ward, @Param("since") LocalDateTime since);

    @Query("SELECT c.finalCategory, COUNT(c) FROM Complaint c GROUP BY c.finalCategory ORDER BY COUNT(c) DESC")
    List<Object[]> findCategoryStats();

    @Query("SELECT c.ward.name, COUNT(c) FROM Complaint c GROUP BY c.ward.name ORDER BY COUNT(c) DESC")
    List<Object[]> findHotspotWards();

    @Query(value = "SELECT AVG(TIMESTAMPDIFF(HOUR, c.created_at, c.resolved_at)) FROM complaints c " +
           "WHERE c.status = 'RESOLVED' AND c.resolved_at IS NOT NULL", nativeQuery = true)
    Double findAverageResolutionHours();

    @Query(value = "SELECT * FROM complaints c WHERE c.assigned_officer_id = :officerId " +
           "AND CAST(c.created_at AS DATE) = CURRENT_DATE ORDER BY c.created_at DESC", nativeQuery = true)
    List<Complaint> findTodaysComplaintsByOfficer(@Param("officerId") String officerId);
}
