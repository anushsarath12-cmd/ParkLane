package com.Parking_project.ParkLane.user.service;

import com.Parking_project.ParkLane.user.entity.User;
import com.Parking_project.ParkLane.user.entity.Role;
import com.Parking_project.ParkLane.user.entity.Status;
import com.Parking_project.ParkLane.user.entity.VerificationStatus;
import com.Parking_project.ParkLane.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public User registerUser(String identitySubject, String email, Role role) {
        return registerUser(identitySubject, email, null, role);
    }

    @Transactional
    public User registerUser(String identitySubject, String email, String phone, Role role) {
        // 1. Check if user already exists by identitySubject
        Optional<User> existingUser = userRepository.findByIdentitySubject(identitySubject);
        if (existingUser.isPresent()) {
            User user = existingUser.get();
            if (phone != null && (user.getContactPhone() == null || user.getContactPhone().isEmpty())) {
                user.setContactPhone(phone);
            }
            if (role != null) {
                user.setRole(role);
            }
            return userRepository.save(user);
        }

        // 2. Check by contactEmail to prevent creating a second profile for the same user
        if (email != null && !email.isBlank()) {
            Optional<User> byEmail = userRepository.findByContactEmail(email);
            if (byEmail.isPresent()) {
                User user = byEmail.get();
                user.setIdentitySubject(identitySubject);
                if (phone != null && (user.getContactPhone() == null || user.getContactPhone().isEmpty())) {
                    user.setContactPhone(phone);
                }
                if (role != null) {
                    user.setRole(role);
                }
                return userRepository.save(user);
            }
        }

        // 3. Create fresh single user profile
        User newUser = User.builder()
                .identitySubject(identitySubject)
                .contactEmail(email)
                .contactPhone(phone)
                .role(role != null ? role : Role.RENTER)
                .status(Status.ACTIVE)
                .verificationStatus(VerificationStatus.UNVERIFIED)
                .build();

        return userRepository.save(newUser);
    }

    @Transactional
    public User ensureUserExists(String identitySubject, String email, Role role) {
        // Find by identitySubject first
        Optional<User> existing = userRepository.findByIdentitySubject(identitySubject);
        if (existing.isPresent()) {
            User user = existing.get();
            // Preserve existing role unless user has no role
            if (role != null && user.getRole() == null) {
                user.setRole(role);
                return userRepository.save(user);
            }
            return user;
        }

        // Check if user was previously saved under email
        if (email != null && !email.isBlank()) {
            Optional<User> byEmail = userRepository.findByContactEmail(email);
            if (byEmail.isPresent()) {
                User user = byEmail.get();
                user.setIdentitySubject(identitySubject);
                if (role != null && user.getRole() == null) {
                    user.setRole(role);
                }
                return userRepository.save(user);
            }
        }

        // Create new single profile
        User newUser = User.builder()
                .identitySubject(identitySubject)
                .contactEmail(email)
                .role(role != null ? role : Role.RENTER)
                .status(Status.ACTIVE)
                .verificationStatus(VerificationStatus.UNVERIFIED)
                .build();

        return userRepository.save(newUser);
    }

    @Transactional(readOnly = true)
    public Optional<User> getUserById(UUID id) {
        return userRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public Optional<User> getUserByIdentitySubject(String identitySubject) {
        return userRepository.findByIdentitySubject(identitySubject);
    }

    @Transactional
    public User updateContactPhone(String identitySubject, String phone) {
        User user = userRepository.findByIdentitySubject(identitySubject)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setContactPhone(phone);
        return userRepository.save(user);
    }

    @Transactional
    public void suspendUser(UUID id) {
        userRepository.findById(id).ifPresent(user -> {
            user.setStatus(Status.SUSPENDED);
            userRepository.save(user);
        });
    }
}
