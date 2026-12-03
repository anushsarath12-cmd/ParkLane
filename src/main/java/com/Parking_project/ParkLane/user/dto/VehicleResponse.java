package com.Parking_project.ParkLane.user.dto;

import com.Parking_project.ParkLane.user.entity.Vehicle;
import com.Parking_project.ParkLane.user.entity.VehicleType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleResponse {

    private UUID id;
    private UUID userId;
    private String plateReference;
    private VehicleType type;
    private String brandName;
    private String modelName;
    private String ownerName;
    private String ownerPhone;
    private String ownerEmail;
    private String ownershipType;
    private Integer lengthCm;
    private Integer widthCm;

    public static VehicleResponse fromEntity(Vehicle vehicle) {
        if (vehicle == null) {
            return null;
        }
        return VehicleResponse.builder()
                .id(vehicle.getId())
                .userId(vehicle.getUser() != null ? vehicle.getUser().getId() : null)
                .plateReference(vehicle.getPlateReference())
                .type(vehicle.getType())
                .brandName(vehicle.getBrandName())
                .modelName(vehicle.getModelName())
                .ownerName(vehicle.getOwnerName())
                .ownerPhone(vehicle.getOwnerPhone())
                .ownerEmail(vehicle.getOwnerEmail())
                .ownershipType(vehicle.getOwnershipType())
                .lengthCm(vehicle.getLengthCm())
                .widthCm(vehicle.getWidthCm())
                .build();
    }
}
