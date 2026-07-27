package com.civic.dto.response;

import com.civic.enums.ComplaintStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class StatusHistoryResponse {
    private String id;
    private ComplaintStatus fromStatus;
    private ComplaintStatus toStatus;
    private String changedBy;
    private String remarks;
    private LocalDateTime changedAt;
}