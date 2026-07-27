package com.civic.dto.request;

import com.civic.enums.ComplaintStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StatusUpdateRequest {
    @NotNull
    private ComplaintStatus status;

    private String remarks;

    private String resolutionNote;

    private String afterImageBase64;
}