package com.Parking_project.ParkLane.user.controller;

import com.Parking_project.ParkLane.user.entity.Role;
import com.Parking_project.ParkLane.user.entity.User;
import com.Parking_project.ParkLane.user.service.UserService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final UserService userService;
    private final com.Parking_project.ParkLane.user.service.OtpService otpService;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${keycloak.token-uri:http://localhost:8180/realms/parklend/protocol/openid-connect/token}")
    private String keycloakTokenUri;

    @Value("${keycloak.client-id:parklend-frontend}")
    private String clientId;

    @Value("${keycloak.server-url:http://localhost:8180}")
    private String keycloakServerUrl;

    @Value("${keycloak.realm:parklend}")
    private String realm;

    @Value("${keycloak.admin.username:admin}")
    private String adminUsername;

    @Value("${keycloak.admin.password:admin}")
    private String adminPassword;

    @Data
    public static class LoginRequest {
        private String username;
        private String password;
        private String portal; // "renter" or "owner"
    }

    @Data
    public static class RegisterRequest {
        private String username;
        private String email;
        private String password;
        private String fullName;
        private String portal; // "renter" or "owner"
        private String phoneNumber;
        private String emailOtp;
        private String mobileOtp;
    }

    @Data
    public static class SendOtpRequest {
        private String email;
        private String phoneNumber;
    }

    @Data
    public static class VerifyOtpRequest {
        private String email;
        private String phoneNumber;
        private String emailOtp;
        private String mobileOtp;
    }

    private String getAdminAccessToken() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "password");
        body.add("client_id", "admin-cli");
        body.add("username", adminUsername);
        body.add("password", adminPassword);

        String masterTokenUri = keycloakServerUrl + "/realms/master/protocol/openid-connect/token";
        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

        ResponseEntity<Map> response = restTemplate.postForEntity(masterTokenUri, request, Map.class);
        Map<String, Object> respBody = response.getBody();
        if (respBody != null && respBody.containsKey("access_token")) {
            return (String) respBody.get("access_token");
        }
        throw new IllegalStateException("Failed to obtain Keycloak admin token");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        if (loginRequest.getUsername() == null || loginRequest.getUsername().trim().isEmpty() ||
            loginRequest.getPassword() == null || loginRequest.getPassword().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username and password are required"));
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("grant_type", "password");
            body.add("client_id", clientId);
            body.add("username", loginRequest.getUsername().trim());
            body.add("password", loginRequest.getPassword().trim());

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(keycloakTokenUri, entity, Map.class);
            Map<String, Object> tokenData = response.getBody();

            if (tokenData != null && tokenData.containsKey("access_token")) {
                String token = (String) tokenData.get("access_token");
                String identitySubject = null;
                String email = null;
                Role role = null;

                try {
                    String[] parts = token.split("\\.");
                    if (parts.length > 1) {
                        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]));
                        com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                        Map<String, Object> claims = mapper.readValue(payloadJson, Map.class);

                        identitySubject = (String) claims.get("sub");
                        email = (String) claims.get("email");

                        Map<String, Object> realmAccess = (Map<String, Object>) claims.get("realm_access");
                        if (realmAccess != null && realmAccess.get("roles") instanceof List<?> roles) {
                            if (roles.contains("ROLE_OWNER")) {
                                role = Role.OWNER;
                            } else if (roles.contains("ROLE_RENTER")) {
                                role = Role.RENTER;
                            }
                        }
                    }
                } catch (Exception parseEx) {
                    log.warn("Could not parse claims from access token: {}", parseEx.getMessage());
                }

                if (identitySubject == null) {
                    identitySubject = loginRequest.getUsername().trim();
                }
                if (email == null) {
                    email = identitySubject.contains("@") ? identitySubject : identitySubject + "@parklend.com";
                }
                if (role == null) {
                    role = "owner".equalsIgnoreCase(loginRequest.getPortal()) ? Role.OWNER : Role.RENTER;
                }

                // Ensure single profile in local database without duplicating
                userService.ensureUserExists(identitySubject, email, role);

                return ResponseEntity.ok(tokenData);
            }

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Username or password is wrong. Please check your credentials and try again."));

        } catch (HttpClientErrorException.Unauthorized | HttpClientErrorException.BadRequest e) {
            log.warn("Authentication failed for user {}: {}", loginRequest.getUsername(), e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Username or password is wrong. Please check your credentials and try again."));
        } catch (Exception e) {
            log.error("Error connecting to identity provider: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Identity authentication service is temporarily unavailable."));
        }
    }

    @GetMapping("/check-username")
    public ResponseEntity<?> checkUsername(@RequestParam("username") String rawUsername) {
        if (rawUsername == null || rawUsername.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("available", false, "error", "Username cannot be empty"));
        }
        String username = rawUsername.trim().toLowerCase();
        try {
            String adminToken = getAdminAccessToken();
            HttpHeaders adminHeaders = new HttpHeaders();
            adminHeaders.setBearerAuth(adminToken);

            String searchUrl = keycloakServerUrl + "/admin/realms/" + realm + "/users?username=" + username + "&exact=true";
            ResponseEntity<List> resp = restTemplate.exchange(searchUrl, HttpMethod.GET, new HttpEntity<>(adminHeaders), List.class);
            boolean exists = resp.getBody() != null && !resp.getBody().isEmpty();

            return ResponseEntity.ok(Map.of(
                    "username", username,
                    "available", !exists
            ));
        } catch (Exception e) {
            log.warn("Error checking username availability: {}", e.getMessage());
            return ResponseEntity.ok(Map.of("username", username, "available", true));
        }
    }

    @PostMapping("/otp/send")
    public ResponseEntity<?> sendOtp(@RequestBody SendOtpRequest request) {
        if (request.getEmail() == null || request.getEmail().trim().isEmpty() ||
            request.getPhoneNumber() == null || request.getPhoneNumber().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and phone number are required to send verification codes."));
        }

        String email = request.getEmail().trim().toLowerCase();
        String phone = request.getPhoneNumber().trim();

        String emailCode = otpService.sendEmailOtp(email);
        String mobileCode = otpService.sendMobileOtp(phone);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Two-step verification codes sent successfully.",
                "expiresInSeconds", 300,
                "email", email,
                "phoneNumber", phone,
                "demoEmailOtp", emailCode,
                "demoMobileOtp", mobileCode
        ));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<?> verifyOtp(@RequestBody VerifyOtpRequest request) {
        if (request.getEmail() == null || request.getEmail().trim().isEmpty() ||
            request.getPhoneNumber() == null || request.getPhoneNumber().trim().isEmpty() ||
            request.getEmailOtp() == null || request.getEmailOtp().trim().isEmpty() ||
            request.getMobileOtp() == null || request.getMobileOtp().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email, phone number, and both OTP codes are required."));
        }

        boolean emailValid = otpService.verifyEmailOtp(request.getEmail(), request.getEmailOtp());
        if (!emailValid) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid or expired Email verification code."));
        }

        boolean mobileValid = otpService.verifyMobileOtp(request.getPhoneNumber(), request.getMobileOtp());
        if (!mobileValid) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid or expired Mobile verification code."));
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "verified", true,
                "message", "Both Email and Mobile have been successfully verified."
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        if (request.getUsername() == null || request.getUsername().trim().isEmpty() ||
            request.getEmail() == null || request.getEmail().trim().isEmpty() ||
            request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username, email, and password are required."));
        }

        if (request.getPhoneNumber() == null || request.getPhoneNumber().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Phone number is mandatory. Please provide a valid contact number."));
        }

        String password = request.getPassword().trim();
        if (password.length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 8 characters long."));
        }

        boolean hasUpper = password.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = password.chars().anyMatch(Character::isLowerCase);
        boolean hasSymbol = password.chars().anyMatch(ch -> !Character.isLetterOrDigit(ch));
        if (!hasUpper || !hasLower || !hasSymbol) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must contain at least one uppercase letter, one lowercase letter, and at least one symbol."));
        }

        String username = request.getUsername().trim().toLowerCase();
        String email = request.getEmail().trim().toLowerCase();
        boolean isOwner = "owner".equalsIgnoreCase(request.getPortal());
        Role role = isOwner ? Role.OWNER : Role.RENTER;
        String roleName = isOwner ? "ROLE_OWNER" : "ROLE_RENTER";

        // Parse first and last names
        String firstName = username;
        String lastName = isOwner ? "Owner" : "Renter";
        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            String[] parts = request.getFullName().trim().split("\\s+", 2);
            firstName = parts[0];
            if (parts.length > 1) {
                lastName = parts[1];
            }
        }

        String keycloakUserId = null;

        try {
            String adminToken = getAdminAccessToken();

            // 1. Prepare Keycloak create user payload
            HttpHeaders adminHeaders = new HttpHeaders();
            adminHeaders.setContentType(MediaType.APPLICATION_JSON);
            adminHeaders.setBearerAuth(adminToken);

            String usersEndpoint = keycloakServerUrl + "/admin/realms/" + realm + "/users";

            // Verify username uniqueness explicitly in Keycloak
            try {
                String checkUserUrl = usersEndpoint + "?username=" + username + "&exact=true";
                ResponseEntity<List> existingUsersResp = restTemplate.exchange(checkUserUrl, HttpMethod.GET, new HttpEntity<>(adminHeaders), List.class);
                if (existingUsersResp.getBody() != null && !existingUsersResp.getBody().isEmpty()) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(Map.of("error", "The username '" + username + "' is already taken. Please choose another username."));
                }
            } catch (Exception checkEx) {
                log.warn("Username pre-check error: {}", checkEx.getMessage());
            }

            // Verify email uniqueness explicitly in Keycloak
            try {
                String checkEmailUrl = usersEndpoint + "?email=" + email + "&exact=true";
                ResponseEntity<List> existingEmailResp = restTemplate.exchange(checkEmailUrl, HttpMethod.GET, new HttpEntity<>(adminHeaders), List.class);
                if (existingEmailResp.getBody() != null && !existingEmailResp.getBody().isEmpty()) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(Map.of("error", "An account with email '" + email + "' already exists. Please sign in or use another email."));
                }
            } catch (Exception checkEmailEx) {
                log.warn("Email pre-check error: {}", checkEmailEx.getMessage());
            }

            Map<String, Object> userPayload = new HashMap<>();
            userPayload.put("username", username);
            userPayload.put("email", email);
            userPayload.put("firstName", firstName);
            userPayload.put("lastName", lastName);
            userPayload.put("enabled", true);
            userPayload.put("emailVerified", true);
            userPayload.put("credentials", List.of(Map.of(
                    "type", "password",
                    "value", password,
                    "temporary", false
            )));

            HttpEntity<Map<String, Object>> createRequest = new HttpEntity<>(userPayload, adminHeaders);

            try {
                ResponseEntity<Void> createResponse = restTemplate.postForEntity(usersEndpoint, createRequest, Void.class);
                if (createResponse.getHeaders().getLocation() != null) {
                    String path = createResponse.getHeaders().getLocation().getPath();
                    keycloakUserId = path.substring(path.lastIndexOf('/') + 1);
                }
            } catch (HttpClientErrorException.Conflict conflictEx) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "The username '" + username + "' or email is already taken. Please choose another."));
            }

            // If userId was not in Location header, query Keycloak for it
            if (keycloakUserId == null) {
                String searchUrl = usersEndpoint + "?username=" + username;
                ResponseEntity<List> searchResp = restTemplate.exchange(searchUrl, HttpMethod.GET, new HttpEntity<>(adminHeaders), List.class);
                if (searchResp.getBody() != null && !searchResp.getBody().isEmpty()) {
                    Map<String, Object> firstUser = (Map<String, Object>) searchResp.getBody().get(0);
                    keycloakUserId = (String) firstUser.get("id");
                }
            }

            // 2. Assign realm role to the new user in Keycloak
            if (keycloakUserId != null) {
                try {
                    String roleUrl = keycloakServerUrl + "/admin/realms/" + realm + "/roles/" + roleName;
                    ResponseEntity<Map> roleResp = restTemplate.exchange(roleUrl, HttpMethod.GET, new HttpEntity<>(adminHeaders), Map.class);
                    Map<String, Object> roleObj = roleResp.getBody();
                    if (roleObj != null) {
                        String roleMappingUrl = keycloakServerUrl + "/admin/realms/" + realm + "/users/" + keycloakUserId + "/role-mappings/realm";
                        HttpEntity<List<Map<String, Object>>> roleMappingRequest = new HttpEntity<>(List.of(roleObj), adminHeaders);
                        restTemplate.postForEntity(roleMappingUrl, roleMappingRequest, Void.class);
                    }
                } catch (Exception roleEx) {
                    log.warn("Could not map role {} for user {}: {}", roleName, username, roleEx.getMessage());
                }
            }

        } catch (HttpClientErrorException.Conflict e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Username or email is already taken."));
        } catch (Exception e) {
            log.error("Error creating Keycloak user: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Could not complete account creation: " + e.getMessage()));
        }

        // 3. Register user in local database
        String identitySubject = keycloakUserId != null ? keycloakUserId : username;
        userService.registerUser(identitySubject, email, request.getPhoneNumber(), role);

        // 4. Immediately log the newly created user in to get their JWT tokens
        try {
            HttpHeaders tokenHeaders = new HttpHeaders();
            tokenHeaders.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> tokenBody = new LinkedMultiValueMap<>();
            tokenBody.add("grant_type", "password");
            tokenBody.add("client_id", clientId);
            tokenBody.add("username", username);
            tokenBody.add("password", password);

            HttpEntity<MultiValueMap<String, String>> tokenRequest = new HttpEntity<>(tokenBody, tokenHeaders);
            ResponseEntity<Map> tokenResponse = restTemplate.postForEntity(keycloakTokenUri, tokenRequest, Map.class);
            Map<String, Object> tokenData = tokenResponse.getBody();

            if (tokenData != null && tokenData.containsKey("access_token")) {
                return ResponseEntity.status(HttpStatus.CREATED).body(tokenData);
            }
        } catch (Exception tokenEx) {
            log.warn("Could not immediately auto-login newly created user {}: {}", username, tokenEx.getMessage());
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "User created successfully. Please sign in with your credentials."));
    }
}
