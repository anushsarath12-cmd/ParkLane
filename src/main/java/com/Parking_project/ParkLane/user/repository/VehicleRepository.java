package com.Parking_project.ParkLane.user.repository;

import com.Parking_project.ParkLane.user.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {

    List<Vehicle> findByUserId(UUID userId);

    Optional<Vehicle> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserIdAndPlateReference(UUID userId, String plateReference);
}
