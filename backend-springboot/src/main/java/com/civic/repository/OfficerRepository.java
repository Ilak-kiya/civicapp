package com.civic.repository;

import com.civic.dto.OfficerWorkload;
import com.civic.enums.OfficerRank;
import com.civic.model.Officer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OfficerRepository extends JpaRepository<Officer, String> {
    Optional<Officer> findByUserId(String userId);

    List<Officer> findByDepartmentIdAndActiveTrue(String departmentId);

    List<Officer> findByDepartmentIdAndRankAndActiveTrue(String departmentId, OfficerRank rank);

    List<Officer> findByRankAndActiveTrue(OfficerRank rank);

    @Query("SELECT o as officer, COUNT(c.id) as activeComplaints FROM Officer o " +
           "LEFT JOIN Complaint c ON c.assignedOfficer = o AND c.status IN ('ASSIGNED', 'IN_PROGRESS') " +
           "WHERE o.rank = :rank AND o.active = true AND (:departmentId IS NULL OR o.department.id = :departmentId) " +
           "GROUP BY o.id ORDER BY activeComplaints ASC")
    List<OfficerWorkload> findOfficerWorkload(@Param("rank") OfficerRank rank, @Param("departmentId") String departmentId);
}