package com.Parking_project.ParkLane.user.controller;

import com.Parking_project.ParkLane.user.dto.AddVehicleRequest;
import com.Parking_project.ParkLane.user.dto.UpdateVehicleRequest;
import com.Parking_project.ParkLane.user.dto.VehicleResponse;
import com.Parking_project.ParkLane.user.entity.VehicleType;
import com.Parking_project.ParkLane.user.service.VehicleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    /**
     * Standard modern REST endpoint: Add a vehicle for the authenticated user.
     * Supports JSON request body with full bean validation.
     */
    @PostMapping("/api/v1/vehicles")
    public ResponseEntity<VehicleResponse> addVehicleForCurrentUser(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AddVehicleRequest request) {
        VehicleResponse response = vehicleService.addVehicle(jwt.getSubject(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Standard modern REST endpoint: List all vehicles of the authenticated user.
     */
    @GetMapping("/api/v1/vehicles")
    public ResponseEntity<List<VehicleResponse>> getCurrentUserVehicles(@AuthenticationPrincipal Jwt jwt) {
        List<VehicleResponse> vehicles = vehicleService.getVehiclesForUser(jwt.getSubject());
        return ResponseEntity.ok(vehicles);
    }

    /**
     * Standard modern REST endpoint: Get an owned vehicle by ID.
     */
    @GetMapping("/api/v1/vehicles/{vehicleId}")
    public ResponseEntity<VehicleResponse> getVehicleById(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID vehicleId) {
        VehicleResponse vehicle = vehicleService.getVehicleById(jwt.getSubject(), vehicleId);
        return ResponseEntity.ok(vehicle);
    }

    /**
     * Standard modern REST endpoint: Update an owned vehicle.
     */
    @PutMapping("/api/v1/vehicles/{vehicleId}")
    public ResponseEntity<VehicleResponse> updateVehicle(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID vehicleId,
            @Valid @RequestBody UpdateVehicleRequest request) {
        VehicleResponse vehicle = vehicleService.updateVehicle(jwt.getSubject(), vehicleId, request);
        return ResponseEntity.ok(vehicle);
    }

    /**
     * Standard modern REST endpoint: Delete an owned vehicle.
     */
    @DeleteMapping("/api/v1/vehicles/{vehicleId}")
    public ResponseEntity<Void> deleteVehicle(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID vehicleId) {
        vehicleService.removeVehicle(jwt.getSubject(), vehicleId);
        return ResponseEntity.noContent().build();
    }

    // =========================================================================
    // Backward-compatible endpoints for /api/v1/users/{userId}/vehicles
    // =========================================================================

    /**
     * Legacy endpoint supporting form-data/query params with ownership verification.
     */
    @PostMapping("/api/v1/users/{userId}/vehicles")
    public ResponseEntity<VehicleResponse> addVehicleLegacy(
            @PathVariable UUID userId,
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String plateReference,
            @RequestParam(required = false) VehicleType type,
            @RequestParam(required = false) Integer lengthCm,
            @RequestParam(required = false) Integer widthCm,
            @Valid @RequestBody(required = false) AddVehicleRequest jsonRequest) {

        AddVehicleRequest request;
        if (jsonRequest != null) {
            request = jsonRequest;
        } else {
            request = AddVehicleRequest.builder()
                    .plateReference(plateReference)
                    .type(type)
                    .lengthCm(lengthCm)
                    .widthCm(widthCm)
                    .build();
        }

        // Validate via service with authenticated principal
        VehicleResponse vehicle = vehicleService.addVehicle(jwt.getSubject(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(vehicle);
    }

    /**
     * Legacy endpoint to get vehicles by userId with ownership check.
     */
    @GetMapping("/api/v1/users/{userId}/vehicles")
    public ResponseEntity<List<VehicleResponse>> getUserVehiclesLegacy(
            @PathVariable UUID userId,
            @AuthenticationPrincipal Jwt jwt) {
        List<VehicleResponse> vehicles = vehicleService.getVehiclesByUserId(jwt.getSubject(), userId);
        return ResponseEntity.ok(vehicles);
    }

    /**
     * Legacy endpoint to delete vehicle under user path with ownership check.
     */
    @DeleteMapping("/api/v1/users/{userId}/vehicles/{vehicleId}")
    public ResponseEntity<Void> removeVehicleLegacy(
            @PathVariable UUID userId,
            @PathVariable UUID vehicleId,
            @AuthenticationPrincipal Jwt jwt) {
        vehicleService.removeVehicle(jwt.getSubject(), vehicleId);
        return ResponseEntity.noContent().build();
    }
}
