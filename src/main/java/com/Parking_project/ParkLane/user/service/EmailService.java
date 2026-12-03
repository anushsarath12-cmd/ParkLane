package com.Parking_project.ParkLane.user.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Autowired(required = false)
    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean sendOtpEmail(String toEmail, String otpCode) {
        String cleanEmail = toEmail.trim().toLowerCase();

        if (mailSender == null || fromEmail == null || fromEmail.trim().isEmpty()) {
            log.warn("⚠️ [REAL-TIME EMAIL] Mail sender is not configured (missing spring.mail.username or MAIL_USERNAME environment variable).");
            log.info(">> [DISPATCH SIMULATION] Real email would be sent to {} with OTP: {}", cleanEmail, otpCode);
            return false;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setFrom(fromEmail.trim(), "ParkLend Security");
            helper.setTo(cleanEmail);
            helper.setSubject("Your ParkLend Verification Code: " + otpCode);

            String htmlContent = """
                <!DOCTYPE html>
                <html>
                <head>
                  <meta charset="utf-8">
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
                    .card { max-width: 480px; margin: 20px auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
                    .brand { font-size: 24px; font-weight: 800; color: #4f46e5; letter-spacing: -0.5px; margin-bottom: 24px; }
                    .title { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
                    .desc { font-size: 14px; color: #475569; line-height: 1.5; margin-bottom: 24px; }
                    .code-box { background: #f1f5f9; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px; }
                    .code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #1e1b4b; font-family: monospace; }
                    .footer { font-size: 12px; color: #94a3b8; line-height: 1.4; border-top: 1px solid #f1f5f9; padding-top: 16px; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <div class="brand">ParkLend</div>
                    <div class="title">Two-Step Verification Code</div>
                    <div class="desc">Please enter the 6-digit verification code below to verify your email address and activate your account:</div>
                    <div class="code-box">
                      <div class="code">%s</div>
                    </div>
                    <div class="desc">This code will expire in <strong>5 minutes</strong>. If you did not initiate this request, you can safely ignore this email.</div>
                    <div class="footer">
                      Sent securely by ParkLend Parking Management System.<br/>
                      Do not share this code with anyone.
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(otpCode);

            helper.setText(htmlContent, true);
            mailSender.send(mimeMessage);
            log.info("✅ [REAL-TIME EMAIL] Successfully sent OTP email to {}", cleanEmail);
            return true;
        } catch (Exception e) {
            log.error("❌ [REAL-TIME EMAIL] Failed to send email to {}: {}", cleanEmail, e.getMessage());
            return false;
        }
    }
}
