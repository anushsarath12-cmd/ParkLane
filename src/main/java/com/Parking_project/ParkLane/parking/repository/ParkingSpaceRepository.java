package com.Parking_project.ParkLane.parking.repository;

import com.Parking_project.ParkLane.parking.entity.ParkingSpace;
import com.Parking_project.ParkLane.parking.entity.ParkingSpaceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ParkingSpaceRepository extends JpaRepository<ParkingSpace, UUID> {
    List<ParkingSpace> findByOwnerId(UUID ownerId);
    List<ParkingSpace> findByStatus(ParkingSpaceStatus status);
}
