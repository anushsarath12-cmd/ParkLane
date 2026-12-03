package com.Parking_project.ParkLane.user.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(
    name = "vehicles",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_vehicles_user_plate", columnNames = {"user_id", "plate_reference"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "plate_reference", nullable = false, length = 32)
    private String plateReference;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private VehicleType type;

    @Column(name = "brand_name", length = 64)
    private String brandName;

    @Column(name = "model_name", length = 64)
    private String modelName;

    @Column(name = "owner_name", length = 128)
    private String ownerName;

    @Column(name = "owner_phone", length = 32)
    private String ownerPhone;

    @Column(name = "owner_email", length = 128)
    private String ownerEmail;

    @Column(name = "ownership_type", length = 32)
    private String ownershipType;

    // Dimensions in centimeters for matching parking space compatibility
    @Column(name = "length_cm")
    private Integer lengthCm;

    @Column(name = "width_cm")
    private Integer widthCm;
}
