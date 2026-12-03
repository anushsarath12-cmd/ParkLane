package com.Parking_project.ParkLane.payment.controller;

import com.Parking_project.ParkLane.payment.entity.Payment;
import com.Parking_project.ParkLane.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<Payment> createOrder(@RequestParam UUID reservationId,
                                               @RequestParam BigDecimal amount,
                                               @RequestParam String currency,
                                               @RequestParam String idempotencyKey) {
        Payment payment = paymentService.createPaymentOrder(reservationId, amount, currency, idempotencyKey);
        return ResponseEntity.ok(payment);
    }

    // Simulate Payment Provider webhook
    @PostMapping("/webhook/success")
    public ResponseEntity<Void> processSuccess(@RequestParam String providerReference, 
                                               @RequestParam UUID ownerId) {
        paymentService.processPaymentSuccessWebhook(providerReference, ownerId);
        return ResponseEntity.ok().build();
    }
}
