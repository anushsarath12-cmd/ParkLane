package com.Parking_project.ParkLane.parking.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "parking_spaces")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParkingSpace {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    // Notice we use ownerId instead of a @ManyToOne User mapping.
    // This maintains a loose coupling between the user domain and parking domain,
    // paving the way for future microservices splits.
    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ParkingSpaceType type;

    private String description;

    @Column(nullable = false)
    private String address;

    // Used for mapping and fast nearby searches later
    private Double latitude;
    private Double longitude;

    @Column(name = "price_per_hour", nullable = false)
    private BigDecimal pricePerHour;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ParkingSpaceStatus status;
    
    // Additional features can be serialized as JSON or mapped to a separate table
    @Column(name = "features")
    private String features; 
}
