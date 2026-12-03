package com.Parking_project.ParkLane.user.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
@Slf4j
public class SmsService {

    @Value("${app.sms.provider:twilio}")
    private String smsProvider;

    @Value("${app.sms.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${app.sms.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${app.sms.twilio.from-number:}")
    private String twilioFromNumber;

    @Value("${app.sms.fast2sms.api-key:}")
    private String fast2smsApiKey;

    private final RestClient restClient = RestClient.create();

    public boolean sendOtpSms(String toPhone, String otpCode) {
        String cleanPhone = toPhone.trim().replaceAll("[\\s-]", "");
        String messageBody = "Your ParkLend verification code is: " + otpCode + ". Valid for 5 minutes. Do not share this code.";

        if ("fast2sms".equalsIgnoreCase(smsProvider) && fast2smsApiKey != null && !fast2smsApiKey.isBlank()) {
            return sendViaFast2Sms(cleanPhone, otpCode);
        }

        if (twilioAccountSid != null && !twilioAccountSid.isBlank()
                && twilioAuthToken != null && !twilioAuthToken.isBlank()
                && twilioFromNumber != null && !twilioFromNumber.isBlank()) {
            return sendViaTwilio(cleanPhone, messageBody);
        }

        log.warn("⚠️ [REAL-TIME SMS] SMS Gateway is not configured (missing TWILIO_ACCOUNT_SID or FAST2SMS_API_KEY in application.properties).");
        log.info(">> [DISPATCH SIMULATION] Real SMS would be sent to {} with OTP: {}", cleanPhone, otpCode);
        return false;
    }

    private boolean sendViaTwilio(String toPhone, String body) {
        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid.trim() + "/Messages.json";
            String credentials = twilioAccountSid.trim() + ":" + twilioAuthToken.trim();
            String basicAuth = "Basic " + Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8));

            // Format phone number with leading + if needed
            String formattedPhone = toPhone.startsWith("+") ? toPhone : "+" + toPhone;

            String formBody = "To=" + URLEncoder.encode(formattedPhone, StandardCharsets.UTF_8)
                    + "&From=" + URLEncoder.encode(twilioFromNumber.trim(), StandardCharsets.UTF_8)
                    + "&Body=" + URLEncoder.encode(body, StandardCharsets.UTF_8);

            String response = restClient.post()
                    .uri(url)
                    .header(HttpHeaders.AUTHORIZATION, basicAuth)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                    .body(formBody)
                    .retrieve()
                    .body(String.class);

            log.info("✅ [REAL-TIME SMS] Successfully sent SMS via Twilio to {}. Response: {}", formattedPhone, response);
            return true;
        } catch (Exception e) {
            log.error("❌ [REAL-TIME SMS] Twilio dispatch failed for {}: {}", toPhone, e.getMessage());
            return false;
        }
    }

    private boolean sendViaFast2Sms(String toPhone, String otpCode) {
        try {
            // Fast2SMS accepts 10-digit Indian numbers
            String digitsOnly = toPhone.replaceAll("[^0-9]", "");
            if (digitsOnly.length() > 10) {
                digitsOnly = digitsOnly.substring(digitsOnly.length() - 10);
            }

            String url = "https://www.fast2sms.com/dev/bulkV2";
            Map<String, Object> payload = Map.of(
                    "route", "otp",
                    "variables_values", otpCode,
                    "numbers", digitsOnly
            );

            String response = restClient.post()
                    .uri(url)
                    .header("authorization", fast2smsApiKey.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(String.class);

            log.info("✅ [REAL-TIME SMS] Successfully sent SMS via Fast2SMS to {}. Response: {}", digitsOnly, response);
            return true;
        } catch (Exception e) {
            log.error("❌ [REAL-TIME SMS] Fast2SMS dispatch failed for {}: {}", toPhone, e.getMessage());
            return false;
        }
    }
}
