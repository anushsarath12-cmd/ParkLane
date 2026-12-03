package com.Parking_project.ParkLane.reservation.service;

import com.Parking_project.ParkLane.parking.repository.AvailabilityRuleRepository;
import com.Parking_project.ParkLane.parking.repository.ParkingSpaceRepository;
import com.Parking_project.ParkLane.parking.entity.AvailabilityRule;
import com.Parking_project.ParkLane.parking.entity.ParkingSpace;
import com.Parking_project.ParkLane.reservation.entity.Reservation;
import com.Parking_project.ParkLane.reservation.entity.ReservationStatus;
import com.Parking_project.ParkLane.reservation.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.kafka.core.KafkaTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final ParkingSpaceRepository parkingSpaceRepository;
    private final AvailabilityRuleRepository availabilityRuleRepository;
    
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());

    @Transactional
    public Reservation createHold(UUID parkingSpaceId, UUID renterId, LocalDateTime start, LocalDateTime end, BigDecimal amount, String idempotencyKey) {
        return createHold(parkingSpaceId, renterId, null, start, end, amount, idempotencyKey);
    }

    @Transactional
    public Reservation createHold(UUID parkingSpaceId, UUID renterId, UUID vehicleId, LocalDateTime start, LocalDateTime end, BigDecimal amount, String idempotencyKey) {
        // 0. Check if the space exists and is PUBLISHED
        ParkingSpace space = parkingSpaceRepository.findById(parkingSpaceId)
                .orElseThrow(() -> new IllegalArgumentException("Parking space not found"));
                
        if (!"PUBLISHED".equals(space.getStatus().name())) {
            throw new IllegalStateException("Parking space is not available for booking.");
        }

        // 1. Verify availability rules (does the space allow bookings on this day/time?)
        List<AvailabilityRule> rules = availabilityRuleRepository.findByParkingSpaceId(parkingSpaceId);
        
        if (!rules.isEmpty()) {
            DayOfWeek requestedDay = start.getDayOfWeek();
            boolean isWithinRule = rules.stream().anyMatch(rule -> 
                    rule.getDayOfWeek() == requestedDay &&
                    !start.toLocalTime().isBefore(rule.getStartTime()) &&
                    !end.toLocalTime().isAfter(rule.getEndTime())
            );

            if (!isWithinRule) {
                throw new IllegalStateException("Requested time is outside the space's availability window.");
            }
        }

        // 2. Detect overlaps using pessimistic write lock

        List<ReservationStatus> blockingStatuses = List.of(
                ReservationStatus.HOLD, 
                ReservationStatus.PENDING_PAYMENT, 
                ReservationStatus.CONFIRMED, 
                ReservationStatus.ACTIVE
        );

        List<Reservation> overlaps = reservationRepository.findOverlappingReservationsWithLock(
                parkingSpaceId, start, end, blockingStatuses);

        if (!overlaps.isEmpty()) {
            throw new IllegalStateException("Parking space is already reserved for the requested time window.");
        }

        // 2. Create HOLD
        Reservation hold = Reservation.builder()
                .parkingSpaceId(parkingSpaceId)
                .renterId(renterId)
                .vehicleId(vehicleId)
                .startTime(start)
                .endTime(end)
                .amount(amount)
                .status(ReservationStatus.HOLD)
                .idempotencyKey(idempotencyKey)
                .build();

        return reservationRepository.save(hold);
    }

    @Transactional
    public Reservation confirmReservation(UUID reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found"));

        if (reservation.getStatus() != ReservationStatus.PENDING_PAYMENT && reservation.getStatus() != ReservationStatus.HOLD) {
            throw new IllegalStateException("Reservation cannot be confirmed from its current state.");
        }

        reservation.setStatus(ReservationStatus.CONFIRMED);
        Reservation saved = reservationRepository.save(reservation);
        
        try {
            ParkingSpace space = parkingSpaceRepository.findById(saved.getParkingSpaceId()).orElse(null);
            ObjectNode event = objectMapper.createObjectNode();
            event.put("eventType", "RESERVATION_CONFIRMED");
            event.put("reservationId", saved.getId().toString());
            event.put("renterId", saved.getRenterId().toString());
            event.put("parkingSpaceId", saved.getParkingSpaceId().toString());
            if (saved.getVehicleId() != null) {
                event.put("vehicleId", saved.getVehicleId().toString());
            }
            if (space != null) {
                event.put("ownerId", space.getOwnerId().toString());
            } else {
                event.put("ownerId", "00000000-0000-0000-0000-000000000000");
            }
            kafkaTemplate.send("parklane.reservations.events", saved.getId().toString(), objectMapper.writeValueAsString(event));
        } catch (Exception e) {
            System.err.println("Failed to send Kafka event: " + e.getMessage());
        }
        
        return saved;
    }

    @Transactional
    public Reservation checkIn(UUID reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found"));

        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException("Can only check-in to a CONFIRMED reservation.");
        }

        reservation.setStatus(ReservationStatus.ACTIVE);
        return reservationRepository.save(reservation);
    }

    @Transactional
    public Reservation checkOut(UUID reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found"));

        if (reservation.getStatus() != ReservationStatus.ACTIVE) {
            throw new IllegalStateException("Can only check-out from an ACTIVE reservation.");
        }

        reservation.setStatus(ReservationStatus.COMPLETED);
        return reservationRepository.save(reservation);
    }

    @Transactional(readOnly = true)
    public List<Reservation> getReservationsByRenter(UUID renterId) {
        return reservationRepository.findByRenterId(renterId);
    }

    @Transactional(readOnly = true)
    public List<Reservation> getReservationsByOwner(UUID ownerId) {
        List<UUID> spaceIds = parkingSpaceRepository.findByOwnerId(ownerId)
                .stream().map(ParkingSpace::getId).toList();
        
        if (spaceIds.isEmpty()) return List.of();
        return reservationRepository.findByParkingSpaceIdIn(spaceIds);
    }

    @Transactional(readOnly = true)
    public List<Reservation> getReservationsBySpace(UUID spaceId) {
        return reservationRepository.findByParkingSpaceIdIn(List.of(spaceId));
    }
}
