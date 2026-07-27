package com.civic.dto.response;

import com.civic.enums.OfficerRank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class EscalationResponse {
    private String id;
    private String fromOfficerName;
    private String toOfficerName;
    private OfficerRank fromRank;
    private OfficerRank toRank;
    private int escalationLevel;
    private String reason;
    private LocalDateTime escalatedAt;
}