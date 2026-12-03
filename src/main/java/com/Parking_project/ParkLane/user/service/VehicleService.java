package com.Parking_project.ParkLane.user.service;

import com.Parking_project.ParkLane.user.dto.AddVehicleRequest;
import com.Parking_project.ParkLane.user.dto.UpdateVehicleRequest;
import com.Parking_project.ParkLane.user.dto.VehicleResponse;
import com.Parking_project.ParkLane.user.entity.User;
import com.Parking_project.ParkLane.user.entity.Vehicle;
import com.Parking_project.ParkLane.user.entity.VehicleType;
import com.Parking_project.ParkLane.user.exception.AccessDeniedException;
import com.Parking_project.ParkLane.user.exception.DuplicateVehicleException;
import com.Parking_project.ParkLane.user.exception.UserNotFoundException;
import com.Parking_project.ParkLane.user.exception.VehicleNotFoundException;
import com.Parking_project.ParkLane.user.repository.UserRepository;
import com.Parking_project.ParkLane.user.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;

    /**
     * Normalizes plate references: trims surrounding whitespace and converts to uppercase.
     */
    public String normalizePlateReference(String plateReference) {
        if (plateReference == null) {
            return null;
        }
        return plateReference.trim().toUpperCase(Locale.ROOT);
    }

    /**
     * Resolves the authenticated User from the JWT identity subject.
     */
    @Transactional(readOnly = true)
    public User getAuthenticatedUser(String identitySubject) {
        if (identitySubject == null || identitySubject.isBlank()) {
            throw new AccessDeniedException("User is not authenticated");
        }
        return userRepository.findByIdentitySubject(identitySubject)
                .orElseThrow(() -> new UserNotFoundException("User not found for identity: " + identitySubject));
    }

    /**
     * Adds a vehicle for the authenticated user with normalization and duplicate detection.
     */
    @Transactional
    public VehicleResponse addVehicle(String identitySubject, AddVehicleRequest request) {
        User user = getAuthenticatedUser(identitySubject);
        String normalizedPlate = normalizePlateReference(request.getPlateReference());

        if (vehicleRepository.existsByUserIdAndPlateReference(user.getId(), normalizedPlate)) {
            throw new DuplicateVehicleException("Vehicle with plate reference '" + normalizedPlate + "' already exists in your garage.");
        }

        Vehicle vehicle = Vehicle.builder()
                .user(user)
                .plateReference(normalizedPlate)
                .type(request.getType())
                .brandName(request.getBrandName())
                .modelName(request.getModelName())
                .ownerName(request.getOwnerName())
                .ownerPhone(request.getOwnerPhone())
                .ownerEmail(request.getOwnerEmail())
                .ownershipType(request.getOwnershipType())
                .lengthCm(request.getLengthCm())
                .widthCm(request.getWidthCm())
                .build();

        try {
            Vehicle saved = vehicleRepository.save(vehicle);
            return VehicleResponse.fromEntity(saved);
        } catch (DataIntegrityViolationException ex) {
            log.warn("Concurrent duplicate vehicle creation prevented for user {}: {}", user.getId(), normalizedPlate);
            throw new DuplicateVehicleException("Vehicle with plate reference '" + normalizedPlate + "' already exists in your garage.");
        }
    }

    /**
     * Backward-compatible overload for existing programmatic/internal callers.
     */
    @Transactional
    public Vehicle addVehicle(UUID userId, String plateReference, VehicleType type, Integer lengthCm, Integer widthCm) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found with ID: " + userId));

        String normalizedPlate = normalizePlateReference(plateReference);
        if (vehicleRepository.existsByUserIdAndPlateReference(userId, normalizedPlate)) {
            throw new DuplicateVehicleException("Vehicle with plate reference '" + normalizedPlate + "' already exists in your garage.");
        }

        Vehicle vehicle = Vehicle.builder()
                .user(user)
                .plateReference(normalizedPlate)
                .type(type)
                .lengthCm(lengthCm)
                .widthCm(widthCm)
                .build();

        try {
            return vehicleRepository.save(vehicle);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateVehicleException("Vehicle with plate reference '" + normalizedPlate + "' already exists in your garage.");
        }
    }

    /**
     * Lists vehicles for the authenticated user.
     */
    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehiclesForUser(String identitySubject) {
        User user = getAuthenticatedUser(identitySubject);
        return vehicleRepository.findByUserId(user.getId())
                .stream()
                .map(VehicleResponse::fromEntity)
                .toList();
    }

    /**
     * Retrieves vehicles by userId with ownership enforcement.
     */
    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehiclesByUserId(String identitySubject, UUID targetUserId) {
        User user = getAuthenticatedUser(identitySubject);
        if (!user.getId().equals(targetUserId)) {
            throw new AccessDeniedException("Access denied: You can only view your own vehicles.");
        }
        return vehicleRepository.findByUserId(targetUserId)
                .stream()
                .map(VehicleResponse::fromEntity)
                .toList();
    }

    /**
     * Retrieves an owned vehicle by ID.
     */
    @Transactional(readOnly = true)
    public VehicleResponse getVehicleById(String identitySubject, UUID vehicleId) {
        User user = getAuthenticatedUser(identitySubject);
        Vehicle vehicle = vehicleRepository.findByIdAndUserId(vehicleId, user.getId())
                .orElseThrow(() -> new VehicleNotFoundException("Vehicle not found or does not belong to you with ID: " + vehicleId));
        return VehicleResponse.fromEntity(vehicle);
    }

    /**
     * Updates an owned vehicle's details.
     */
    @Transactional
    public VehicleResponse updateVehicle(String identitySubject, UUID vehicleId, UpdateVehicleRequest request) {
        User user = getAuthenticatedUser(identitySubject);
        Vehicle vehicle = vehicleRepository.findByIdAndUserId(vehicleId, user.getId())
                .orElseThrow(() -> new VehicleNotFoundException("Vehicle not found or does not belong to you with ID: " + vehicleId));

        if (request.getPlateReference() != null && !request.getPlateReference().isBlank()) {
            String normalizedPlate = normalizePlateReference(request.getPlateReference());
            if (!normalizedPlate.equals(vehicle.getPlateReference()) &&
                    vehicleRepository.existsByUserIdAndPlateReference(user.getId(), normalizedPlate)) {
                throw new DuplicateVehicleException("Vehicle with plate reference '" + normalizedPlate + "' already exists in your garage.");
            }
            vehicle.setPlateReference(normalizedPlate);
        }

        if (request.getType() != null) {
            vehicle.setType(request.getType());
        }
        if (request.getBrandName() != null) {
            vehicle.setBrandName(request.getBrandName());
        }
        if (request.getModelName() != null) {
            vehicle.setModelName(request.getModelName());
        }
        if (request.getOwnerName() != null) {
            vehicle.setOwnerName(request.getOwnerName());
        }
        if (request.getOwnerPhone() != null) {
            vehicle.setOwnerPhone(request.getOwnerPhone());
        }
        if (request.getOwnerEmail() != null) {
            vehicle.setOwnerEmail(request.getOwnerEmail());
        }
        if (request.getOwnershipType() != null) {
            vehicle.setOwnershipType(request.getOwnershipType());
        }
        if (request.getLengthCm() != null) {
            vehicle.setLengthCm(request.getLengthCm());
        }
        if (request.getWidthCm() != null) {
            vehicle.setWidthCm(request.getWidthCm());
        }

        try {
            Vehicle updated = vehicleRepository.save(vehicle);
            return VehicleResponse.fromEntity(updated);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateVehicleException("Vehicle update conflicts with an existing vehicle.");
        }
    }

    /**
     * Removes a vehicle only if it belongs to the authenticated user.
     */
    @Transactional
    public void removeVehicle(String identitySubject, UUID vehicleId) {
        User user = getAuthenticatedUser(identitySubject);
        Vehicle vehicle = vehicleRepository.findByIdAndUserId(vehicleId, user.getId())
                .orElseThrow(() -> new VehicleNotFoundException("Vehicle not found or does not belong to you with ID: " + vehicleId));

        vehicleRepository.delete(vehicle);
    }

    /**
     * Legacy internal method for removing a vehicle by vehicleId.
     */
    @Transactional
    public void removeVehicle(UUID vehicleId) {
        if (!vehicleRepository.existsById(vehicleId)) {
            throw new VehicleNotFoundException("Vehicle not found with ID: " + vehicleId);
        }
        vehicleRepository.deleteById(vehicleId);
    }
}
