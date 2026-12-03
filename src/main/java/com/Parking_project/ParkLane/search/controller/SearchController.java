package com.Parking_project.ParkLane.search.controller;

import com.Parking_project.ParkLane.search.service.SearchService;
import com.Parking_project.ParkLane.parking.entity.ParkingSpace;
import com.Parking_project.ParkLane.parking.repository.ParkingSpaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;
    private final ParkingSpaceRepository parkingSpaceRepository;

    @PostMapping("/index")
    public ResponseEntity<Void> indexSpace(@RequestParam UUID spaceId,
                                           @RequestParam double lat,
                                           @RequestParam double lng) {
        searchService.indexParkingSpace(spaceId, lat, lng);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/nearby")
    public ResponseEntity<List<ParkingSpace>> searchNearby(@RequestParam double lat,
                                                           @RequestParam double lng,
                                                           @RequestParam(defaultValue = "5.0") double radiusKm) {
        List<String> nearbySpaceIds = searchService.findNearbySpaces(lat, lng, radiusKm);
        
        List<ParkingSpace> spaces = nearbySpaceIds.stream()
                .map(id -> parkingSpaceRepository.findById(UUID.fromString(id)).orElse(null))
                .filter(space -> space != null)
                .collect(Collectors.toList());
                
        return ResponseEntity.ok(spaces);
    }
}
