package com.Parking_project.ParkLane.user.controller;

import com.Parking_project.ParkLane.user.dto.AddVehicleRequest;
import com.Parking_project.ParkLane.user.dto.VehicleResponse;
import com.Parking_project.ParkLane.user.entity.VehicleType;
import com.Parking_project.ParkLane.user.exception.AccessDeniedException;
import com.Parking_project.ParkLane.user.exception.DuplicateVehicleException;
import com.Parking_project.ParkLane.user.exception.VehicleNotFoundException;
import com.Parking_project.ParkLane.user.service.VehicleService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VehicleControllerTest {

    @Mock
    private VehicleService vehicleService;

    @Mock
    private Jwt jwt;

    @InjectMocks
    private VehicleController vehicleController;

    private final String authSubject = "keycloak-test-user-sub";

    @BeforeEach
    void setUp() {
        lenient().when(jwt.getSubject()).thenReturn(authSubject);
    }

    @Test
    @DisplayName("addVehicleForCurrentUser - 201 Created with validated request")
    void testAddVehicleForCurrentUser() {
        AddVehicleRequest request = AddVehicleRequest.builder()
                .plateReference("KA01AB1234")
                .type(VehicleType.SEDAN)
                .lengthCm(450)
                .widthCm(180)
                .build();

        UUID vehicleId = UUID.randomUUID();
        VehicleResponse response = VehicleResponse.builder()
                .id(vehicleId)
                .plateReference("KA01AB1234")
                .type(VehicleType.SEDAN)
                .build();

        when(vehicleService.addVehicle(authSubject, request)).thenReturn(response);

        ResponseEntity<VehicleResponse> result = vehicleController.addVehicleForCurrentUser(jwt, request);

        assertThat(result.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(result.getBody()).isNotNull();
        assertThat(result.getBody().getId()).isEqualTo(vehicleId);
        assertThat(result.getBody().getPlateReference()).isEqualTo("KA01AB1234");
    }

    @Test
    @DisplayName("getCurrentUserVehicles - 200 OK returns list of vehicles")
    void testGetCurrentUserVehicles() {
        VehicleResponse v1 = VehicleResponse.builder().plateReference("MH011234").build();
        when(vehicleService.getVehiclesForUser(authSubject)).thenReturn(List.of(v1));

        ResponseEntity<List<VehicleResponse>> result = vehicleController.getCurrentUserVehicles(jwt);

        assertThat(result.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(result.getBody()).hasSize(1);
        assertThat(result.getBody().get(0).getPlateReference()).isEqualTo("MH011234");
    }

    @Test
    @DisplayName("getVehicleById - 200 OK when owned")
    void testGetVehicleById_Success() {
        UUID vehicleId = UUID.randomUUID();
        VehicleResponse v1 = VehicleResponse.builder().id(vehicleId).plateReference("MH011234").build();
        when(vehicleService.getVehicleById(authSubject, vehicleId)).thenReturn(v1);

        ResponseEntity<VehicleResponse> result = vehicleController.getVehicleById(jwt, vehicleId);

        assertThat(result.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(result.getBody().getId()).isEqualTo(vehicleId);
    }

    @Test
    @DisplayName("getVehicleById - Propagates VehicleNotFoundException when not owned or missing")
    void testGetVehicleById_NotFound() {
        UUID vehicleId = UUID.randomUUID();
        when(vehicleService.getVehicleById(authSubject, vehicleId))
                .thenThrow(new VehicleNotFoundException("Vehicle not found or does not belong to you"));

        assertThatThrownBy(() -> vehicleController.getVehicleById(jwt, vehicleId))
                .isInstanceOf(VehicleNotFoundException.class);
    }

    @Test
    @DisplayName("deleteVehicle - 204 No Content when owned")
    void testDeleteVehicle_Success() {
        UUID vehicleId = UUID.randomUUID();

        ResponseEntity<Void> result = vehicleController.deleteVehicle(jwt, vehicleId);

        assertThat(result.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        verify(vehicleService).removeVehicle(authSubject, vehicleId);
    }

    @Test
    @DisplayName("getUserVehiclesLegacy - Propagates AccessDeniedException on cross-user ID access")
    void testGetUserVehiclesLegacy_CrossUserForbidden() {
        UUID otherUserId = UUID.randomUUID();
        when(vehicleService.getVehiclesByUserId(authSubject, otherUserId))
                .thenThrow(new AccessDeniedException("Access denied: You can only view your own vehicles."));

        assertThatThrownBy(() -> vehicleController.getUserVehiclesLegacy(otherUserId, jwt))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @DisplayName("addVehicleLegacy - Handles query param requests with ownership binding")
    void testAddVehicleLegacy_QueryParamForm() {
        UUID userId = UUID.randomUUID();
        VehicleResponse response = VehicleResponse.builder().plateReference("DL01CD9999").build();

        when(vehicleService.addVehicle(eq(authSubject), any(AddVehicleRequest.class))).thenReturn(response);

        ResponseEntity<VehicleResponse> result = vehicleController.addVehicleLegacy(
                userId, jwt, "DL01CD9999", VehicleType.HATCHBACK, 380, 165, null);

        assertThat(result.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(result.getBody().getPlateReference()).isEqualTo("DL01CD9999");
    }
}
