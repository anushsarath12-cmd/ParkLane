package com.Parking_project.ParkLane.parking.repository;

import com.Parking_project.ParkLane.parking.entity.AvailabilityRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AvailabilityRuleRepository extends JpaRepository<AvailabilityRule, UUID> {
    List<AvailabilityRule> findByParkingSpaceId(UUID parkingSpaceId);
    void deleteByParkingSpaceId(UUID parkingSpaceId);
}
