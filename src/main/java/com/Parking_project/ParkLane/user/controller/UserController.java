package com.Parking_project.ParkLane.user.controller;

import com.Parking_project.ParkLane.user.entity.Role;
import com.Parking_project.ParkLane.user.entity.User;
import com.Parking_project.ParkLane.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity<User> registerUser(@RequestParam String identitySubject,
                                             @RequestParam String email,
                                             @RequestParam Role role) {
        User user = userService.registerUser(identitySubject, email, role);
        return ResponseEntity.ok(user);
    }

    @GetMapping("/me")
    public ResponseEntity<User> getCurrentUser(@org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt) {
        String identitySubject = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        
        // Determine role from realm_access roles in Keycloak JWT
        Role role = Role.RENTER;
        java.util.Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        if (realmAccess != null && realmAccess.get("roles") instanceof java.util.List<?> roles) {
            if (roles.contains("ROLE_OWNER")) {
                role = Role.OWNER;
            } else if (roles.contains("ROLE_RENTER")) {
                role = Role.RENTER;
            }
        }
        
        User user = userService.ensureUserExists(
                identitySubject, 
                email != null ? email : identitySubject + "@parklend.com", 
                role
        );
        return ResponseEntity.ok(user);
    }

    @PutMapping("/me")
    public ResponseEntity<User> updateCurrentUser(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt,
            @RequestParam(required = false) String contactPhone) {
        String identitySubject = jwt.getSubject();
        User updated = userService.updateContactPhone(identitySubject, contactPhone);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable UUID id) {
        return userService.getUserById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}/suspend")
    public ResponseEntity<Void> suspendUser(@PathVariable UUID id) {
        userService.suspendUser(id);
        return ResponseEntity.noContent().build();
    }
}
