package com.Parking_project.ParkLane.payment.repository;

import com.Parking_project.ParkLane.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    Optional<Payment> findByProviderReference(String providerReference);
    Optional<Payment> findByReservationId(UUID reservationId);
}
