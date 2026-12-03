package com.Parking_project.ParkLane.payment.provider;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

/**
 * Sandbox/Mock implementation of the PaymentProvider.
 */
@Component
public class MockPaymentProvider implements PaymentProvider {

    @Override
    public String createOrder(String idempotencyKey, BigDecimal amount, String currency) {
        // Simulates returning an external provider's order reference
        return "mock_order_" + UUID.randomUUID().toString();
    }

    @Override
    public boolean verifyWebhookSignature(Map<String, String> headers, String payload) {
        // Always returns true in sandbox testing
        return true;
    }
}
