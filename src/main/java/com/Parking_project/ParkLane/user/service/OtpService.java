package com.Parking_project.ParkLane.user.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class OtpService {

    private final StringRedisTemplate redisTemplate;
    private final EmailService emailService;
    private final SmsService smsService;
    private final SecureRandom secureRandom = new SecureRandom();

    // In-memory fallback cache in case Redis connection is ever offline or starting up
    private final Map<String, OtpEntry> memoryOtpStore = new ConcurrentHashMap<>();

    private static final Duration OTP_EXPIRY = Duration.ofMinutes(5);

    public record OtpEntry(String code, long expiresAtMillis) {}

    @Autowired
    public OtpService(@Autowired(required = false) StringRedisTemplate redisTemplate,
                      EmailService emailService,
                      SmsService smsService) {
        this.redisTemplate = redisTemplate;
        this.emailService = emailService;
        this.smsService = smsService;
    }

    public String generate6DigitCode() {
        int code = 100000 + secureRandom.nextInt(900000);
        return String.valueOf(code);
    }

    public String sendEmailOtp(String email) {
        String cleanEmail = email.trim().toLowerCase();
        String code = generate6DigitCode();
        String key = "otp:email:" + cleanEmail;

        try {
            if (redisTemplate != null) {
                redisTemplate.opsForValue().set(key, code, OTP_EXPIRY);
            }
        } catch (Exception e) {
            log.warn("Redis unavailable, using memory store for email OTP: {}", e.getMessage());
        }
        memoryOtpStore.put(key, new OtpEntry(code, System.currentTimeMillis() + OTP_EXPIRY.toMillis()));

        // Dispatch real-time email
        if (emailService != null) {
            emailService.sendOtpEmail(cleanEmail, code);
        }

        log.info("=================================================");
        log.info("[2-STEP VERIFICATION] EMAIL OTP FOR {}: {}", cleanEmail, code);
        log.info("=================================================");
        return code;
    }

    public String sendMobileOtp(String phone) {
        String cleanPhone = phone.trim().replaceAll("[\\s-]", "");
        String code = generate6DigitCode();
        String key = "otp:mobile:" + cleanPhone;

        try {
            if (redisTemplate != null) {
                redisTemplate.opsForValue().set(key, code, OTP_EXPIRY);
            }
        } catch (Exception e) {
            log.warn("Redis unavailable, using memory store for mobile OTP: {}", e.getMessage());
        }
        memoryOtpStore.put(key, new OtpEntry(code, System.currentTimeMillis() + OTP_EXPIRY.toMillis()));

        // Dispatch real-time SMS
        if (smsService != null) {
            smsService.sendOtpSms(cleanPhone, code);
        }

        log.info("=================================================");
        log.info("[2-STEP VERIFICATION] MOBILE OTP FOR {}: {}", cleanPhone, code);
        log.info("=================================================");
        return code;
    }

    public boolean verifyEmailOtp(String email, String inputCode) {
        if (email == null || inputCode == null) return false;
        String cleanEmail = email.trim().toLowerCase();
        String key = "otp:email:" + cleanEmail;
        String trimmedCode = inputCode.trim();

        String storedCode = null;
        try {
            if (redisTemplate != null) {
                storedCode = redisTemplate.opsForValue().get(key);
            }
        } catch (Exception e) {
            log.warn("Error reading email OTP from Redis: {}", e.getMessage());
        }

        if (storedCode == null) {
            OtpEntry entry = memoryOtpStore.get(key);
            if (entry != null && System.currentTimeMillis() <= entry.expiresAtMillis()) {
                storedCode = entry.code();
            }
        }

        if (storedCode != null && storedCode.equals(trimmedCode)) {
            // Delete upon successful consumption
            try {
                if (redisTemplate != null) {
                    redisTemplate.delete(key);
                }
            } catch (Exception ignored) {}
            memoryOtpStore.remove(key);
            return true;
        }

        return false;
    }

    public boolean verifyMobileOtp(String phone, String inputCode) {
        if (phone == null || inputCode == null) return false;
        String cleanPhone = phone.trim().replaceAll("[\\s-]", "");
        String key = "otp:mobile:" + cleanPhone;
        String trimmedCode = inputCode.trim();

        String storedCode = null;
        try {
            if (redisTemplate != null) {
                storedCode = redisTemplate.opsForValue().get(key);
            }
        } catch (Exception e) {
            log.warn("Error reading mobile OTP from Redis: {}", e.getMessage());
        }

        if (storedCode == null) {
            OtpEntry entry = memoryOtpStore.get(key);
            if (entry != null && System.currentTimeMillis() <= entry.expiresAtMillis()) {
                storedCode = entry.code();
            }
        }

        if (storedCode != null && storedCode.equals(trimmedCode)) {
            // Delete upon successful consumption
            try {
                if (redisTemplate != null) {
                    redisTemplate.delete(key);
                }
            } catch (Exception ignored) {}
            memoryOtpStore.remove(key);
            return true;
        }

        return false;
    }
}
