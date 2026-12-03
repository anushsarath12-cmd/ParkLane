package com.Parking_project.ParkLane.payment.provider;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Interface abstracting the Payment Gateway (e.g., Cashfree, Razorpay).
 * This protects our core domain from vendor lock-in as per the blueprint.
 */
public interface PaymentProvider {
    
    String createOrder(String idempotencyKey, BigDecimal amount, String currency);
    
    boolean verifyWebhookSignature(Map<String, String> headers, String payload);
}
