package com.Parking_project.ParkLane.user.dto;

import com.Parking_project.ParkLane.user.entity.VehicleType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AddVehicleRequest {

    @NotBlank(message = "Plate reference cannot be blank")
    @Size(min = 2, max = 32, message = "Plate reference must be between 2 and 32 characters")
    private String plateReference;

    @NotNull(message = "Vehicle type is required")
    private VehicleType type;

    @Size(max = 64, message = "Brand name must not exceed 64 characters")
    private String brandName;

    @Size(max = 64, message = "Model name must not exceed 64 characters")
    private String modelName;

    @Size(max = 128, message = "Owner name must not exceed 128 characters")
    private String ownerName;

    @Size(max = 32, message = "Owner phone must not exceed 32 characters")
    private String ownerPhone;

    @Email(message = "Owner email must be a valid email address")
    @Size(max = 128, message = "Owner email must not exceed 128 characters")
    private String ownerEmail;

    @Size(max = 32, message = "Ownership type must not exceed 32 characters")
    private String ownershipType;

    @Positive(message = "Length must be greater than 0")
    private Integer lengthCm;

    @Positive(message = "Width must be greater than 0")
    private Integer widthCm;
}
