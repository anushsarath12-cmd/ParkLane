package com.Parking_project.ParkLane.parking.service;

import com.Parking_project.ParkLane.parking.entity.AvailabilityRule;
import com.Parking_project.ParkLane.parking.entity.ParkingSpace;
import com.Parking_project.ParkLane.parking.entity.ParkingSpaceStatus;
import com.Parking_project.ParkLane.parking.entity.ParkingSpaceType;
import com.Parking_project.ParkLane.parking.repository.AvailabilityRuleRepository;
import com.Parking_project.ParkLane.parking.repository.ParkingSpaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ParkingService {

    private final ParkingSpaceRepository parkingSpaceRepository;
    private final AvailabilityRuleRepository availabilityRuleRepository;

    @Transactional
    public ParkingSpace createParkingSpace(UUID ownerId, String title, ParkingSpaceType type, String address, Double lat, Double lng, BigDecimal pricePerHour, String features) {
        ParkingSpace parkingSpace = ParkingSpace.builder()
                .ownerId(ownerId)
                .title(title)
                .type(type)
                .address(address)
                .latitude(lat)
                .longitude(lng)
                .pricePerHour(pricePerHour)
                .status(ParkingSpaceStatus.DRAFT)
                .features(features)
                .build();
        return parkingSpaceRepository.save(parkingSpace);
    }

    @Transactional
    public ParkingSpace publishParkingSpace(UUID parkingSpaceId) {
        ParkingSpace space = parkingSpaceRepository.findById(parkingSpaceId)
                .orElseThrow(() -> new IllegalArgumentException("Parking space not found"));
        
        // In a real app, we'd validate photos, rules, etc. exist before publishing
        space.setStatus(ParkingSpaceStatus.PUBLISHED);
        return parkingSpaceRepository.save(space);
    }

    @Transactional
    public AvailabilityRule addAvailabilityRule(UUID parkingSpaceId, DayOfWeek day, LocalTime start, LocalTime end) {
        ParkingSpace space = parkingSpaceRepository.findById(parkingSpaceId)
                .orElseThrow(() -> new IllegalArgumentException("Parking space not found"));

        AvailabilityRule rule = AvailabilityRule.builder()
                .parkingSpace(space)
                .dayOfWeek(day)
                .startTime(start)
                .endTime(end)
                .build();
        
        return availabilityRuleRepository.save(rule);
    }

    @Transactional(readOnly = true)
    public List<ParkingSpace> getParkingSpacesByOwner(UUID ownerId) {
        return parkingSpaceRepository.findByOwnerId(ownerId);
    }
    
    @Transactional(readOnly = true)
    public List<AvailabilityRule> getRulesForSpace(UUID parkingSpaceId) {
        return availabilityRuleRepository.findByParkingSpaceId(parkingSpaceId);
    }
    
    @Transactional
    public ParkingSpace updateSpaceQuick(UUID id, String title, BigDecimal pricePerHour, ParkingSpaceStatus status, String features) {
        ParkingSpace space = parkingSpaceRepository.findById(id).orElseThrow();
        if (title != null) space.setTitle(title);
        if (pricePerHour != null) space.setPricePerHour(pricePerHour);
        if (status != null) space.setStatus(status);
        if (features != null) space.setFeatures(features);
        return parkingSpaceRepository.save(space);
    }
    
    @Transactional
    public void deleteSpaceQuick(UUID id) {
        availabilityRuleRepository.deleteByParkingSpaceId(id);
        parkingSpaceRepository.deleteById(id);
    }
    
    @Transactional(readOnly = true)
    public ParkingSpace getParkingSpace(UUID id) {
        return parkingSpaceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Parking space not found"));
    }
}
