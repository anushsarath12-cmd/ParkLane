package com.Parking_project.ParkLane.parking.controller;

import com.Parking_project.ParkLane.parking.entity.AvailabilityRule;
import com.Parking_project.ParkLane.parking.entity.ParkingSpace;
import com.Parking_project.ParkLane.parking.service.ParkingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/parking-spaces")
@RequiredArgsConstructor
public class ParkingController {

    private final ParkingService parkingService;

    @PostMapping
    public ResponseEntity<ParkingSpace> createSpace(@RequestParam UUID ownerId,
                                                    @RequestParam String title,
                                                    @RequestParam com.Parking_project.ParkLane.parking.entity.ParkingSpaceType type,
                                                    @RequestParam String address,
                                                    @RequestParam Double lat,
                                                    @RequestParam Double lng,
                                                    @RequestParam BigDecimal pricePerHour,
                                                    @RequestParam(required = false) String features) {
        ParkingSpace space = parkingService.createParkingSpace(ownerId, title, type, address, lat, lng, pricePerHour, features);
        return ResponseEntity.ok(space);
    }

    @PostMapping("/{id}/publish")
    public ResponseEntity<ParkingSpace> publishSpace(@PathVariable UUID id) {
        return ResponseEntity.ok(parkingService.publishParkingSpace(id));
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<List<ParkingSpace>> getSpacesByOwner(@PathVariable UUID ownerId) {
        return ResponseEntity.ok(parkingService.getParkingSpacesByOwner(ownerId));
    }

    @PostMapping("/{id}/rules")
    public ResponseEntity<AvailabilityRule> addAvailabilityRule(@PathVariable UUID id,
                                                                @RequestParam DayOfWeek dayOfWeek,
                                                                @RequestParam String startTime,
                                                                @RequestParam String endTime) {
        AvailabilityRule rule = parkingService.addAvailabilityRule(
                id, dayOfWeek, LocalTime.parse(startTime), LocalTime.parse(endTime));
        return ResponseEntity.ok(rule);
    }

    @GetMapping("/{id}/rules")
    public ResponseEntity<List<AvailabilityRule>> getRules(@PathVariable UUID id) {
        return ResponseEntity.ok(parkingService.getRulesForSpace(id));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<ParkingSpace> getSpaceById(@PathVariable UUID id) {
        return ResponseEntity.ok(parkingService.getParkingSpace(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ParkingSpace> updateSpace(@PathVariable UUID id,
                                                    @RequestParam(required = false) String title,
                                                    @RequestParam(required = false) BigDecimal pricePerHour,
                                                    @RequestParam(required = false) com.Parking_project.ParkLane.parking.entity.ParkingSpaceStatus status,
                                                    @RequestParam(required = false) String features) {
        // Direct repo update for simplicity in this increment
        return ResponseEntity.ok(parkingService.updateSpaceQuick(id, title, pricePerHour, status, features));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSpace(@PathVariable UUID id) {
        parkingService.deleteSpaceQuick(id);
        return ResponseEntity.ok().build();
    }
}
