package com.Parking_project.ParkLane.payment.service;

import com.Parking_project.ParkLane.payment.entity.Payment;
import com.Parking_project.ParkLane.payment.entity.PaymentStatus;
import com.Parking_project.ParkLane.payment.entity.Payout;
import com.Parking_project.ParkLane.payment.entity.PayoutStatus;
import com.Parking_project.ParkLane.payment.provider.PaymentProvider;
import com.Parking_project.ParkLane.payment.repository.PaymentRepository;
import com.Parking_project.ParkLane.payment.repository.PayoutRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PayoutRepository payoutRepository;
    private final PaymentProvider paymentProvider;

    // Platform commission rate (e.g., 20%)
    private static final BigDecimal COMMISSION_RATE = new BigDecimal("0.20");

    @Transactional
    public Payment createPaymentOrder(UUID reservationId, BigDecimal amount, String currency, String idempotencyKey) {
        // 1. Call provider to generate an order
        String providerReference = paymentProvider.createOrder(idempotencyKey, amount, currency);

        // 2. Save PENDING payment state
        Payment payment = Payment.builder()
                .reservationId(reservationId)
                .amount(amount)
                .currency(currency)
                .idempotencyKey(idempotencyKey)
                .providerReference(providerReference)
                .status(PaymentStatus.PENDING)
                .build();

        return paymentRepository.save(payment);
    }

    @Transactional
    public void processPaymentSuccessWebhook(String providerReference, UUID ownerId) {
        Payment payment = paymentRepository.findByProviderReference(providerReference)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found"));

        // Idempotency check: if already success, do nothing
        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            return;
        }

        payment.setStatus(PaymentStatus.SUCCESS);
        paymentRepository.save(payment);

        // Calculate commissions and generate a payout record for the owner
        BigDecimal platformFee = payment.getAmount().multiply(COMMISSION_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal ownerShare = payment.getAmount().subtract(platformFee);

        Payout payout = Payout.builder()
                .paymentId(payment.getId())
                .ownerId(ownerId)
                .platformFee(platformFee)
                .ownerShare(ownerShare)
                .status(PayoutStatus.PENDING)
                .build();
        
        payoutRepository.save(payout);
        
        // At this point, we would also emit a Kafka Event (PaymentSucceeded) 
        // which the Reservation engine consumes to convert HOLD -> CONFIRMED.
    }
}
