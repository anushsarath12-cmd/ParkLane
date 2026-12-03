package com.Parking_project.ParkLane.user.service;

import com.Parking_project.ParkLane.user.dto.AddVehicleRequest;
import com.Parking_project.ParkLane.user.dto.UpdateVehicleRequest;
import com.Parking_project.ParkLane.user.dto.VehicleResponse;
import com.Parking_project.ParkLane.user.entity.Role;
import com.Parking_project.ParkLane.user.entity.Status;
import com.Parking_project.ParkLane.user.entity.User;
import com.Parking_project.ParkLane.user.entity.Vehicle;
import com.Parking_project.ParkLane.user.entity.VehicleType;
import com.Parking_project.ParkLane.user.exception.AccessDeniedException;
import com.Parking_project.ParkLane.user.exception.DuplicateVehicleException;
import com.Parking_project.ParkLane.user.exception.UserNotFoundException;
import com.Parking_project.ParkLane.user.exception.VehicleNotFoundException;
import com.Parking_project.ParkLane.user.repository.UserRepository;
import com.Parking_project.ParkLane.user.repository.VehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VehicleServiceTest {

    @Mock
    private VehicleRepository vehicleRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private VehicleService vehicleService;

    private User testUser;
    private User otherUser;
    private final String authSubject = "keycloak-sub-12345";
    private final String otherSubject = "keycloak-sub-99999";
    private UUID userId;
    private UUID otherUserId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        otherUserId = UUID.randomUUID();

        testUser = User.builder()
                .id(userId)
                .identitySubject(authSubject)
                .contactEmail("test@parklend.com")
                .role(Role.RENTER)
                .status(Status.ACTIVE)
                .build();

        otherUser = User.builder()
                .id(otherUserId)
                .identitySubject(otherSubject)
                .contactEmail("other@parklend.com")
                .role(Role.RENTER)
                .status(Status.ACTIVE)
                .build();
    }

    @Test
    @DisplayName("Should successfully add a vehicle for authenticated user with normalized plate")
    void testAddVehicle_Success() {
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.existsByUserIdAndPlateReference(userId, "KA01AB1234")).thenReturn(false);

        Vehicle saved = Vehicle.builder()
                .id(UUID.randomUUID())
                .user(testUser)
                .plateReference("KA01AB1234")
                .type(VehicleType.SEDAN)
                .lengthCm(450)
                .widthCm(180)
                .build();

        when(vehicleRepository.save(any(Vehicle.class))).thenReturn(saved);

        AddVehicleRequest request = AddVehicleRequest.builder()
                .plateReference("  ka01ab1234  ")
                .type(VehicleType.SEDAN)
                .lengthCm(450)
                .widthCm(180)
                .build();

        VehicleResponse response = vehicleService.addVehicle(authSubject, request);

        assertThat(response).isNotNull();
        assertThat(response.getPlateReference()).isEqualTo("KA01AB1234");
        assertThat(response.getUserId()).isEqualTo(userId);
        verify(vehicleRepository).save(argThat(v -> v.getPlateReference().equals("KA01AB1234")));
    }

    @Test
    @DisplayName("Should throw DuplicateVehicleException when plate already exists in user's garage")
    void testAddVehicle_DuplicatePlate() {
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.existsByUserIdAndPlateReference(userId, "KA01AB1234")).thenReturn(true);

        AddVehicleRequest request = AddVehicleRequest.builder()
                .plateReference("KA01AB1234")
                .type(VehicleType.SEDAN)
                .build();

        assertThatThrownBy(() -> vehicleService.addVehicle(authSubject, request))
                .isInstanceOf(DuplicateVehicleException.class)
                .hasMessageContaining("already exists");

        verify(vehicleRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should catch DataIntegrityViolationException and translate to DuplicateVehicleException")
    void testAddVehicle_ConcurrentDuplicate() {
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.existsByUserIdAndPlateReference(userId, "KA01AB1234")).thenReturn(false);
        when(vehicleRepository.save(any())).thenThrow(new DataIntegrityViolationException("Unique constraint violation"));

        AddVehicleRequest request = AddVehicleRequest.builder()
                .plateReference("KA01AB1234")
                .type(VehicleType.SEDAN)
                .build();

        assertThatThrownBy(() -> vehicleService.addVehicle(authSubject, request))
                .isInstanceOf(DuplicateVehicleException.class);
    }

    @Test
    @DisplayName("Should list only vehicles belonging to authenticated user")
    void testGetVehiclesForUser() {
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        Vehicle v1 = Vehicle.builder().id(UUID.randomUUID()).user(testUser).plateReference("KA01A1").type(VehicleType.SUV).build();
        when(vehicleRepository.findByUserId(userId)).thenReturn(List.of(v1));

        List<VehicleResponse> vehicles = vehicleService.getVehiclesForUser(authSubject);

        assertThat(vehicles).hasSize(1);
        assertThat(vehicles.get(0).getPlateReference()).isEqualTo("KA01A1");
    }

    @Test
    @DisplayName("Should forbid access when querying by target user ID of another user")
    void testGetVehiclesByUserId_Forbidden() {
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));

        assertThatThrownBy(() -> vehicleService.getVehiclesByUserId(authSubject, otherUserId))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("Access denied");
    }

    @Test
    @DisplayName("Should retrieve owned vehicle by ID")
    void testGetVehicleById_Success() {
        UUID vehicleId = UUID.randomUUID();
        Vehicle vehicle = Vehicle.builder().id(vehicleId).user(testUser).plateReference("KA01A1").type(VehicleType.SEDAN).build();

        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.findByIdAndUserId(vehicleId, userId)).thenReturn(Optional.of(vehicle));

        VehicleResponse response = vehicleService.getVehicleById(authSubject, vehicleId);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(vehicleId);
    }

    @Test
    @DisplayName("Should throw VehicleNotFoundException when retrieving vehicle not owned by user")
    void testGetVehicleById_NotFoundOrNotOwned() {
        UUID vehicleId = UUID.randomUUID();
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.findByIdAndUserId(vehicleId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vehicleService.getVehicleById(authSubject, vehicleId))
                .isInstanceOf(VehicleNotFoundException.class)
                .hasMessageContaining("does not belong to you");
    }

    @Test
    @DisplayName("Should update vehicle details successfully")
    void testUpdateVehicle_Success() {
        UUID vehicleId = UUID.randomUUID();
        Vehicle vehicle = Vehicle.builder()
                .id(vehicleId)
                .user(testUser)
                .plateReference("OLD_PLATE")
                .type(VehicleType.SEDAN)
                .build();

        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.findByIdAndUserId(vehicleId, userId)).thenReturn(Optional.of(vehicle));
        when(vehicleRepository.existsByUserIdAndPlateReference(userId, "NEW_PLATE")).thenReturn(false);
        when(vehicleRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateVehicleRequest request = UpdateVehicleRequest.builder()
                .plateReference("  new_plate  ")
                .type(VehicleType.SUV)
                .lengthCm(500)
                .build();

        VehicleResponse response = vehicleService.updateVehicle(authSubject, vehicleId, request);

        assertThat(response.getPlateReference()).isEqualTo("NEW_PLATE");
        assertThat(response.getType()).isEqualTo(VehicleType.SUV);
        assertThat(response.getLengthCm()).isEqualTo(500);
    }

    @Test
    @DisplayName("Should remove vehicle when owned by user")
    void testRemoveVehicle_Success() {
        UUID vehicleId = UUID.randomUUID();
        Vehicle vehicle = Vehicle.builder().id(vehicleId).user(testUser).build();

        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.findByIdAndUserId(vehicleId, userId)).thenReturn(Optional.of(vehicle));

        vehicleService.removeVehicle(authSubject, vehicleId);

        verify(vehicleRepository).delete(vehicle);
    }

    @Test
    @DisplayName("Should throw VehicleNotFoundException when deleting vehicle owned by someone else")
    void testRemoveVehicle_NotOwned() {
        UUID vehicleId = UUID.randomUUID();
        when(userRepository.findByIdentitySubject(authSubject)).thenReturn(Optional.of(testUser));
        when(vehicleRepository.findByIdAndUserId(vehicleId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vehicleService.removeVehicle(authSubject, vehicleId))
                .isInstanceOf(VehicleNotFoundException.class);

        verify(vehicleRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Should throw UserNotFoundException when authenticated user record is missing in database")
    void testGetAuthenticatedUser_UserNotFound() {
        when(userRepository.findByIdentitySubject("unknown-sub")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vehicleService.getVehiclesForUser("unknown-sub"))
                .isInstanceOf(UserNotFoundException.class);
    }
}
