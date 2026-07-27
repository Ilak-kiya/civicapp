package com.civic.dto;

import com.civic.model.Officer;

public interface OfficerWorkload {
    Officer getOfficer();
    Long getActiveComplaints();
}