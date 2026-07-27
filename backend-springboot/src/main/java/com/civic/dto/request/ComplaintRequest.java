package com.civic.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ComplaintRequest {
    @NotBlank
    private String title;

    @NotBlank
    private String description;

    private String imageBase64;

    @NotNull
    private Double locationLat;

    @NotNull
    private Double locationLng;

    private String address;
}